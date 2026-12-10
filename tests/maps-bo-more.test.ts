/**
 * Additional Black Ops 1 maps: WMD, Grid, Array, Cracked, Havana, Radiation, Crisis.
 * Checks registry, client texture recipes and photos, spawns, objectives, movement flood-fill
 * reachability (including upper levels and Radiation's underground tunnel), closed outlines,
 * bot NavGrid pathing, and live bot-filled matches across modes.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import botsFeature from '../src/server/features/bots/index';
import { NavGrid } from '../src/server/features/bots/nav';
import modesFeature, { registerModeRules } from '../src/server/features/modes/index';
import { Lobby } from '../src/server/lobby';
import { Store } from '../src/server/store';
import { MOVE, TICK_DT } from '../src/shared/constants';
import { getMapData, MAP_BY_ID } from '../src/shared/defs/maps';
import { MODES } from '../src/shared/defs/modes';
import { Buttons } from '../src/shared/input';
import type { Vec3 } from '../src/shared/math';
import { createMoveState, stepMove } from '../src/shared/movement';
import { ARRAY_OUTLINE, insideOutline as insideArray } from '../src/shared/maps/array';
import { CRACKED_OUTLINE, insideOutline as insideCracked } from '../src/shared/maps/cracked';
import { CRISIS_OUTLINE, insideOutline as insideCrisis } from '../src/shared/maps/crisis';
import { GRID_OUTLINE, insideOutline as insideGrid } from '../src/shared/maps/grid';
import { HAVANA_OUTLINE, insideOutline as insideHavana } from '../src/shared/maps/havana';
import { RADIATION_OUTLINE, insideOutline as insideRadiation } from '../src/shared/maps/radiation';
import { buildCollisionWorld, type MapData, type SpawnPoint } from '../src/shared/maps/types';
import { WMD_OUTLINE, insideOutline as insideWmd } from '../src/shared/maps/wmd';
import { floodFill, type Reach } from './maps-bo-nav';

const ROOT = resolve(import.meta.dirname, '..');
const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

interface Spec {
  id: string;
  outline: [number, number][];
  inside: (x: number, z: number) => boolean;
}

const SPECS: Spec[] = [
  { id: 'wmd', outline: WMD_OUTLINE, inside: insideWmd },
  { id: 'grid', outline: GRID_OUTLINE, inside: insideGrid },
  { id: 'array', outline: ARRAY_OUTLINE, inside: insideArray },
  { id: 'cracked', outline: CRACKED_OUTLINE, inside: insideCracked },
  { id: 'havana', outline: HAVANA_OUTLINE, inside: insideHavana },
  { id: 'radiation', outline: RADIATION_OUTLINE, inside: insideRadiation },
  { id: 'crisis', outline: CRISIS_OUTLINE, inside: insideCrisis },
];

const allSpawns = (m: MapData): SpawnPoint[] => [
  ...m.spawns.teams[0],
  ...m.spawns.teams[1],
  ...m.spawns.ffa,
  ...Object.values(m.modeSpawns ?? {}).flatMap((set) => Object.values(set).flat()),
];

function edgeDist(poly: [number, number][], x: number, z: number): number {
  let d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j]!;
    const [bx, bz] = poly[i]!;
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return d;
}

function recipeIds(): { ids: Set<string>; prefixes: string[] } {
  const dir = resolve(ROOT, 'src/client/render/recipes');
  const ids = new Set<string>();
  const prefixes: string[] = [];
  for (const f of readdirSync(dir)) {
    const src = readFileSync(resolve(dir, f), 'utf8');
    for (const m of src.matchAll(/registerTexture\(\s*['`]([^'`]+)['`]/g)) {
      const id = m[1]!;
      if (id.includes('${')) prefixes.push(id.slice(0, id.indexOf('${')));
      else ids.add(id);
    }
  }
  return { ids, prefixes };
}

const reachCache = new Map<string, Reach>();
function reach(id: string): Reach {
  let r = reachCache.get(id);
  if (!r) {
    const m = getMapData(id);
    reachCache.set(id, (r = floodFill(buildCollisionWorld(m), [m.spawns.teams[0][0]!])));
  }
  return r;
}

describe('maps-bo-more: registry, recipes and photos', () => {
  it('all 7 maps are registered with Black Ops provenance and every standard mode', () => {
    for (const { id } of SPECS) {
      const def = MAP_BY_ID.get(id)!;
      expect(def, id).toBeTruthy();
      expect(def.inspiredBy).toMatch(/Black Ops \(2010\)/);
      for (const mode of MODES) if (mode.id !== 'zombies' && mode.id !== 'blackout') expect(def.modes, `${id}/${mode.id}`).toContain(mode.id);
    }
  });

  it('every material texture and sky has a client recipe, and every photo exists in assets/textures', () => {
    const { ids, prefixes } = recipeIds();
    for (const { id } of SPECS) {
      const m = getMapData(id);
      for (const [name, mat] of Object.entries(m.materials)) {
        if (mat.texture === 'none') continue;
        const ok = ids.has(mat.texture) || prefixes.some((p) => mat.texture.startsWith(p));
        expect(ok, `${id}: material ${name} -> texture ${mat.texture}`).toBe(true);
      }
      for (const t of m.times) expect(ids.has(t.sky), `${id}: sky ${t.sky}`).toBe(true);
      for (const b of m.brushes) expect(m.materials[b.mat], `${id}: brush mat ${b.mat}`).toBeTruthy();
      for (const d of m.decals) expect(m.materials[d.mat], `${id}: decal mat ${d.mat}`).toBeTruthy();
      expect(m.times.length).toBeGreaterThanOrEqual(2);
      expect(m.brushes.length).toBeLessThan(1100);
      expect(m.lights.length).toBeLessThanOrEqual(48);

      const src = readFileSync(resolve(ROOT, 'src/client/render/recipes', `${id}.ts`), 'utf8');
      const photos = new Set([...src.matchAll(/fromPhoto\('([^']+)'/g), ...src.matchAll(/c\.photo\('([^']+)'/g)].map((x) => x[1]!));
      for (const p of photos) expect(existsSync(resolve(ROOT, 'assets/textures', `${p}.jpg`)), `${id}: photo ${p}`).toBe(true);
    }
  });
});

for (const spec of SPECS) {
  describe(`maps-bo-more: ${spec.id}`, () => {
    const map = getMapData(spec.id);
    const world = buildCollisionWorld(map);

    it('spawns: enough for 6v6, FFA and S&D, standing on ground, free, inside outline', () => {
      expect(map.spawns.teams[0].length).toBeGreaterThanOrEqual(8);
      expect(map.spawns.teams[1].length).toBeGreaterThanOrEqual(8);
      expect(map.spawns.ffa.length).toBeGreaterThanOrEqual(16);
      expect(map.modeSpawns?.sd?.attackers?.length).toBeGreaterThanOrEqual(6);
      expect(map.modeSpawns?.sd?.defenders?.length).toBeGreaterThanOrEqual(6);
      for (const s of allSpawns(map)) {
        const g = world.groundBelow(s.x, s.z, s.y + 0.25, 0.5);
        expect(g, `ground under ${JSON.stringify(s)}`).not.toBeNull();
        expect(Math.abs(g! - s.y), `spawn height ${JSON.stringify(s)}`).toBeLessThan(0.06);
        expect(world.free(s.x, g! + 0.01, s.z), `free at ${JSON.stringify(s)}`).toBe(true);
        expect(spec.inside(s.x, s.z), `inside outline ${JSON.stringify(s)}`).toBe(true);
      }
      const [a, b] = map.spawns.teams;
      for (const set of [a, b]) for (let i = 0; i < set.length; i++) for (let j = i + 1; j < set.length; j++) expect(Math.hypot(set[i]!.x - set[j]!.x, set[i]!.z - set[j]!.z)).toBeGreaterThan(1.5);
      for (const p of a) for (const q of b) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(50);
    });

    it('objectives: dom A/B/C balanced, sd A/B away from attackers, hq points on solid ground', () => {
      expect(map.objectives.dom!.map((o) => o.id)).toEqual(['A', 'B', 'C']);
      expect(map.objectives.sd!.map((o) => o.id)).toEqual(['A', 'B']);
      expect(map.objectives.hq!.length).toBeGreaterThanOrEqual(8);
      for (const list of Object.values(map.objectives))
        for (const o of list) {
          const g = world.groundBelow(o.x, o.z, o.y + 0.25, 0.5);
          expect(g, `${o.id} ground`).not.toBeNull();
          expect(Math.abs(g! - o.y), `${o.id} height`).toBeLessThan(0.06);
          expect(o.radius).toBeGreaterThan(1);
          expect(spec.inside(o.x, o.z), `${o.id} inside`).toBe(true);
        }
      for (const site of map.objectives.sd!) for (const s of map.modeSpawns!.sd!.attackers!) expect(Math.hypot(site.x - s.x, site.z - s.z)).toBeGreaterThan(25);
      const d = (o: { x: number; z: number }, set: SpawnPoint[]) => Math.min(...set.map((s) => Math.hypot(s.x - o.x, s.z - o.z)));
      const [A, B, C] = map.objectives.dom!;
      expect(d(A!, map.spawns.teams[0])).toBeLessThan(d(A!, map.spawns.teams[1]));
      expect(d(C!, map.spawns.teams[1])).toBeLessThan(d(C!, map.spawns.teams[0]));
      const b0 = d(B!, map.spawns.teams[0]);
      const b1 = d(B!, map.spawns.teams[1]);
      expect(Math.abs(b0 - b1) / Math.max(b0, b1)).toBeLessThan(0.2);
    });

    it('everything is reachable on foot, bounds are airtight, and elevated levels are reachable', () => {
      const r = reach(spec.id);
      for (const s of allSpawns(map)) expect(r.near(s, 0.9), `spawn ${JSON.stringify(s)}`).toBe(true);
      for (const [kind, list] of Object.entries(map.objectives)) for (const o of list) expect(r.near(o, o.radius), `${kind} ${o.id}`).toBe(true);
      for (const h of map.hotspots ?? []) expect(r.near(h, 1.5), `hotspot ${JSON.stringify(h)}`).toBe(true);
      expect(r.nodes.filter((n) => n.y > 2.5).length).toBeGreaterThan(40);
      if (spec.id === 'radiation') expect(r.nodes.filter((n) => n.y < -2.0).length).toBeGreaterThan(40);

      const outside = r.nodes.filter((n) => !spec.inside(n.x, n.z) && edgeDist(spec.outline, n.x, n.z) > 0.6);
      expect(outside, JSON.stringify(outside.slice(0, 5))).toEqual([]);
      for (const n of r.nodes) {
        expect(n.x > map.bounds.min.x && n.x < map.bounds.max.x && n.z > map.bounds.min.z && n.z < map.bounds.max.z).toBe(true);
        expect(n.y).toBeGreaterThan(MOVE.killY);
      }
      for (const start of [map.spawns.teams[0][0]!, map.spawns.teams[1][0]!]) {
        for (let i = 0; i < 16; i++) {
          const yaw = (i / 16) * Math.PI * 2;
          const s = { ...createMoveState(start.x, start.y, start.z), onGround: true };
          for (let t = 0; t < 15 * 60; t++) stepMove(world, s, Buttons.FORWARD | Buttons.SPRINT | (t % 40 === 0 ? Buttons.JUMP : 0), yaw, TICK_DT);
          expect(spec.inside(s.x, s.z) || edgeDist(spec.outline, s.x, s.z) < 0.7, `${spec.id} escaped at ${s.x.toFixed(1)},${s.z.toFixed(1)}`).toBe(true);
          expect(s.y).toBeGreaterThan(map.bounds.min.y);
        }
      }
    }, 180_000);

    it('bot NavGrid paths from both team spawns to every objective and hotspot', () => {
      const nav = new NavGrid(map);
      const targets = [
        ...Object.entries(map.objectives).flatMap(([kind, list]) => list.map((o) => ({ name: `${kind} ${o.id}`, p: v(o.x, o.y, o.z), r: o.radius }))),
        ...(map.hotspots ?? []).map((h, i) => ({ name: `hotspot ${i}`, p: h, r: 1.5 })),
      ];
      for (const from of [map.spawns.teams[0][0]!, map.spawns.teams[1][0]!]) {
        for (const t of targets) {
          const path = nav.path(from, t.p);
          expect(path, `${spec.id}: ${t.name} from ${from.x},${from.z}`).not.toBeNull();
          const end = path!.at(-1)!;
          expect(Math.hypot(end.x - t.p.x, end.z - t.p.z), `${spec.id}: ${t.name}`).toBeLessThan(t.r + 0.8);
          expect(Math.abs(end.y - t.p.y), `${spec.id}: ${t.name}`).toBeLessThan(0.8);
        }
      }
    });
  });
}

describe('maps-bo-more: live bot-filled matches stay in bounds with zero world deaths', () => {
  let store: Store;
  let lobby: Lobby;
  beforeAll(() => {
    registerModeRules();
    store = new Store(':memory:');
    lobby = new Lobby({ store, features: [modesFeature, botsFeature], log: () => {}, autoTick: false });
  });
  afterAll(() => {
    lobby.shutdown();
    store.close();
  });

  for (const spec of SPECS) {
    for (const mode of ['tdm', 'dom', 'sd', 'hq']) {
      it(`${spec.id} (${mode}): 8 bots run for 10 s with zero world deaths`, () => {
        const room = lobby.createRoom({ mode, map: spec.id, botFill: 8, closeWhenEmpty: false, persist: false, countdownSec: 0 });
        expect(room.map.id).toBe(spec.id);
        room.fillBots();
        const worldDeaths: string[] = [];
        room.bus.on('death', ({ victim, means }) => {
          if (means === 'world') worldDeaths.push(`${victim.name}@${victim.move.x.toFixed(1)},${victim.move.y.toFixed(1)},${victim.move.z.toFixed(1)}`);
        });
        for (let i = 0; i < Math.round(10 / TICK_DT); i++) room.step();
        expect(worldDeaths).toEqual([]);
        for (const p of room.players.values()) if (p.alive) expect(spec.inside(p.move.x, p.move.z) || edgeDist(spec.outline, p.move.x, p.move.z) < 0.8, `${spec.id} ${p.name}`).toBe(true);
        room.close();
      });
    }
  }
});
