/**
 * Firing Range: doors and windows are open (nothing rendered or solid across them), and the two
 * buildings with upper floors (Building 7 and Storage) are reachable by their stairs, on foot and
 * on the bots' NavGrid, with windows out of the upper floor.
 */
import { describe, expect, it } from 'vitest';
import { PLAYER } from '../src/shared/constants';
import { getMapData } from '../src/shared/defs/maps';
import type { Vec3 } from '../src/shared/math';
import { buildCollisionWorld, type Brush, type MapData } from '../src/shared/maps/types';
import { NavGrid } from '../src/server/features/bots/nav';
import { walkRoute } from './maps-bo-nav';

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
const eye = PLAYER.eye;

/** A turned building's local frame (same numbers as firingrange.ts): u along the long side, w across. */
const frame = (ox: number, oz: number, deg: number) => {
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  return (u: number, y: number, w: number) => v(ox + u * c - w * s, y, oz + u * s + w * c);
};
const OF = frame(-32.3, 3.0, -20);
const B7 = frame(-12.9, 10.6, 14.5);
const XZ = frame(0, 0, 0);

/** First rendered brush (rotated by its `ry` about its centre, as the client draws it) on the segment a -> b. */
function renderHit(map: MapData, a: Vec3, b: Vec3): Brush | null {
  let best: { t: number; br: Brush } | null = null;
  for (const br of map.brushes) {
    if (br.noRender) continue;
    const c = { x: (br.min.x + br.max.x) / 2, z: (br.min.z + br.max.z) / 2 };
    let hx = (br.max.x - br.min.x) / 2;
    let hz = (br.max.z - br.min.z) / 2;
    const ry = br.ry ?? 0;
    if (Math.abs(Math.sin(ry)) > 0.5) [hx, hz] = [hz, hx];
    // Into the box's own frame (inverse of three.js rotation.y = ry).
    const cs = Math.cos(ry);
    const sn = Math.sin(ry);
    const loc = (p: Vec3) => {
      const dx = p.x - c.x;
      const dz = p.z - c.z;
      return { x: dx * cs - dz * sn, y: p.y, z: dx * sn + dz * cs };
    };
    const A = loc(a);
    const B = loc(b);
    let t0 = 0;
    let t1 = 1;
    for (const [p, q, lo, hi] of [[A.x, B.x, -hx, hx], [A.y, B.y, br.min.y, br.max.y], [A.z, B.z, -hz, hz]] as const) {
      const d = q - p;
      if (Math.abs(d) < 1e-12) {
        if (p <= lo || p >= hi) t0 = 2;
        continue;
      }
      const ta = (lo - p) / d;
      const tb = (hi - p) / d;
      t0 = Math.max(t0, Math.min(ta, tb));
      t1 = Math.min(t1, Math.max(ta, tb));
    }
    if (t0 < t1 && (!best || t0 < best.t)) best = { t: t0, br };
  }
  return best?.br ?? null;
}

describe('firing range: doors and windows are open', () => {
  const map = getMapData('firingrange');
  const w = buildCollisionWorld(map);

  // [frame, wall position across, axis of the wall ('u' = runs along u), opening centre along, y0, y1]
  type Opening = [typeof OF, number, 'u' | 'v', number, number, number];
  const door = (f: typeof OF, at: number, axis: 'u' | 'v', a: number): Opening => [f, at, axis, a, 0.3, 2.1];
  const win = (f: typeof OF, at: number, axis: 'u' | 'v', a0: number, a1: number, y0 = 1.0, y1 = 2.2): Opening => [f, at, axis, (a0 + a1) / 2, y0 + 0.1, y1 - 0.1];
  const openings: [string, Opening][] = [
    // Office (notes 1 and 2: its east doors), both long walls.
    ['office east door 5.6', door(OF, 6.3, 'v', 5.6)],
    ['office east door 13.6', door(OF, 6.3, 'v', 13.6)],
    ['office east window 2-4', win(OF, 6.3, 'v', 2, 4)],
    ['office east window 8-10.5', win(OF, 6.3, 'v', 8, 10.5)],
    ['office east window 16-18', win(OF, 6.3, 'v', 16, 18)],
    ['office west window 3-5', win(OF, 0, 'v', 3, 5)],
    ['office west window 8.6-10.6', win(OF, 0, 'v', 8.6, 10.6)],
    ['office west door 12.4', door(OF, 0, 'v', 12.4)],
    ['office west window 15-17', win(OF, 0, 'v', 15, 17)],
    // Building 7 (notes 3 and 5).
    ['building 7 north door 3.6', door(B7, 0, 'u', 3.6)],
    ['building 7 north window 6-7.8', win(B7, 0, 'u', 6, 7.8)],
    ['building 7 north door 9.6', door(B7, 0, 'u', 9.6)],
    ['building 7 south window 2-4', win(B7, 6, 'u', 2, 4)],
    ['building 7 south door 6.6', door(B7, 6, 'u', 6.6)],
    // Garage, the south wall.
    ['garage south door 17.6', door(XZ, 22.25, 'u', 17.6)],
    ['garage south door 23.7', door(XZ, 22.25, 'u', 23.7)],
    ['garage south window 25.4-27.2', win(XZ, 22.25, 'u', 25.4, 27.2)],
  ];

  for (const [name, [f, at, axis, a, y0, y1]] of openings) {
    it(`${name}: nothing drawn or solid across it`, () => {
      for (let y = y0; y <= y1 + 1e-6; y += (y1 - y0) / 6) {
        const p = axis === 'u' ? f(a, y, at - 0.6) : f(at - 0.6, y, a);
        const q = axis === 'u' ? f(a, y, at + 0.6) : f(at + 0.6, y, a);
        const hit = renderHit(map, p, q);
        expect(hit, `${name} at y ${y.toFixed(2)}: ${hit?.mat} ${JSON.stringify(hit?.min)}`).toBeNull();
        expect(w.lineOfSight(p, q), `${name} sight at y ${y.toFixed(2)}`).toBe(true);
      }
    });
  }

  it('note 3: the view out of the Building 7 north window from where the player stood is clear', () => {
    const from = v(-5.77, eye, 15.25);
    for (const y of [1.1, 1.3, 1.5, 1.8]) expect(renderHit(map, from, B7(6.9, y, -1.0)), `towards y ${y}`).toBeNull();
  });
});

describe('firing range: Building 7 and Storage have upper floors', () => {
  const map = getMapData('firingrange');
  const w = buildCollisionWorld(map);

  it('Building 7: in the south door, up the stairs along the south wall, round the upper floor, out of a window, and back down', () => {
    const up = walkRoute(w, B7(6.6, 0, 7.5), [B7(6.6, 0, 5.2), B7(7.2, 0, 5.25), B7(12.6, 3.4, 5.25), B7(12.6, 3.4, 3.5), B7(9, 3.4, 2.5), B7(2, 3.4, 2.5)]);
    expect(up.state.y).toBeCloseTo(3.4, 1);
    // Upper windows look out over the crossroads (north) and the Containers yard (south).
    expect(w.lineOfSight(B7(6.6, 3.4 + eye, 1.0), B7(6.6, eye, -8))).toBe(true);
    expect(w.lineOfSight(B7(6.8, 3.4 + eye, 5.0), B7(6.8, eye, 12))).toBe(true);
    // ...and the upper walls are closed below the sills.
    expect(w.lineOfSight(B7(4.5, 3.4 + 0.5, 3), B7(4.5, 3.4 + 0.5, -8))).toBe(false);
    const down = walkRoute(w, up.state, [B7(12.6, 3.4, 3.5), B7(12.6, 3.4, 5.25), B7(7.2, 0, 5.25), B7(6.6, 0, 5.2), B7(6.6, 0, 7.5)]);
    expect(down.maxY).toBeGreaterThan(3.3);
    expect(down.state.y).toBeCloseTo(0, 1);
  });

  it('Storage: in the south door, up the stairs along the east wall to the landing, to the north window, and back down', () => {
    const up = walkRoute(w, v(21.4, 0, -3.5), [v(21.4, 0, -5.2), v(23.5, 0, -5.2), v(23.5, 2.8, -9.8), v(21.4, 2.8, -9.6)]);
    expect(up.state.y).toBeCloseTo(2.8, 1);
    expect(w.lineOfSight(v(20.7, 2.8 + eye, -9.8), v(19, eye, -16))).toBe(true);
    expect(w.lineOfSight(v(21.5, 2.8 + 0.5, -7.5), v(21.5, 2.8 + 0.5, -14))).toBe(false);
    const down = walkRoute(w, up.state, [v(23.5, 2.8, -9.8), v(23.5, 0, -5.2), v(21.4, 0, -5.2), v(21.4, 0, -3.5)]);
    expect(down.state.y).toBeCloseTo(0, 1);
  });

  it('the bots NavGrid reaches both upper floors from both team spawns', () => {
    const nav = new NavGrid(map);
    for (const [name, p] of [['building 7', B7(4, 3.4, 2.5)], ['storage', v(21.4, 2.8, -9.6)]] as const) {
      expect(nav.cellAt(p)?.y, name).toBeCloseTo(p.y, 1);
      for (const from of [map.spawns.teams[0][0]!, map.spawns.teams[1][0]!]) {
        const path = nav.path(from, p);
        expect(path, `${name} from ${from.x},${from.z}`).not.toBeNull();
        const end = path!.at(-1)!;
        expect(Math.hypot(end.x - p.x, end.z - p.z), name).toBeLessThan(1);
        expect(Math.abs(end.y - p.y), name).toBeLessThan(0.3);
      }
    }
  });
});
