/**
 * Terrace (original map): a whitewashed hill village built in three levels over the sea, with the
 * bell tower on top and a tunnel under it all. See docs/maps/terrace-reference.md.
 *
 *   Low terraces (y 0) at the west and east ends: the spawns, a two-storey house whose upper door
 *     crosses a footbridge to the middle terrace, a storehouse, olive trees.
 *   Middle terraces (y 3): retaining walls on both sides; reached by the grand stairs, the house
 *     bridge and the switchback road that climbs the north (west half) or south (east half) edge.
 *     A house is built against the plaza wall; its roof is level with the plaza.
 *   Plaza (y 6): the hilltop square with the bell tower (belfry at 9, looking over the whole map),
 *     a café on each side whose roof (9.2) is reached by outside stairs, market stalls and a well.
 *   Under it all (y 0): the tunnel straight through the hill from one low terrace to the other,
 *     widening into the cistern under the tower.
 *
 * Point-symmetric: the west half is written once and turned half round the centre (MapKit
 * 'rot180') for the east half; the plaza blocks, the tower and the cistern are built once.
 * Team 0 spawns on the west low terrace, team 1 on the east one.
 *
 * Metres, +x east, +z south, yaw 0 faces north (-z). Tower centre (0, 0).
 *   low terrace    x -40 .. -22, y 0        middle terrace x -22 .. -10, y 3     plaza x -10 .. 10, y 6
 *   tunnel         z -2 .. 2, ceiling 2.6   cistern x -5 .. 5, z -5 .. 5          tower x -4 .. 4, belfry 9
 *   play area      x -40 .. 40, z -26 .. 26
 */
import { MapKit, yawTo, type Hole } from './bo-kit';
import { unitVec, type MapData, type MaterialDef, type ObjectivePoint, type SpawnPoint } from './types';

const PI = Math.PI;
const T = 0.25;
/** Terrace levels, the tunnel ceiling, the belfry floor, the café roof. */
const L1 = 3;
const L2 = 6;
const TUN = 2.6;
const BELFRY = 9;
const CAFE = 9.2;

export const TERRACE_BOUNDS = { min: { x: -40, y: -6, z: -26 }, max: { x: 40, y: 30, z: 26 } };

const MATERIALS: Record<string, MaterialDef> = {
  paving: { texture: 'tr_paving', uvMul: [1 / 2.5, 1 / 2.5] },
  stone: { texture: 'tr_stone', uvMul: [1 / 3, 1 / 3] },
  cliff: { texture: 'tr_stone', tint: 0xb8a890, uvMul: [1 / 6, 1 / 6] },
  dust: { texture: 'nt_sand', tint: 0xe8dcc0, uvMul: [1 / 6, 1 / 6] },
  white: { texture: 'tr_white', uvMul: [1 / 3, 1 / 3] },
  ochre: { texture: 'tr_white', tint: 0xf0d090, uvMul: [1 / 3, 1 / 3] },
  inside: { texture: 'tr_white', tint: 0xe8e0d0, uvMul: [1 / 3, 1 / 3] },
  roof: { texture: 'tr_roof', uvMul: [1 / 2.5, 1 / 2.5] },
  shutter: { texture: 'tr_shutter' },
  floor: { texture: 'nt_tile', tint: 0xe0b090, uvMul: [1 / 1.2, 1 / 1.2] },
  wood: { texture: 'bo_wood', uvMul: [1 / 1.2, 1 / 1.2] },
  planks: { texture: 'bo_planks', uvMul: [1 / 2, 1 / 2] },
  iron: { texture: 'steel', tint: 0x404850 },
  bronze: { texture: 'bo_carpaint', tint: 0xa87a3a },
  awning: { texture: 'bo_fabric', tint: 0x3a78b8, uvMul: [1 / 1.5, 1 / 1.5] },
  awningR: { texture: 'bo_fabric', tint: 0xc0503a, uvMul: [1 / 1.5, 1 / 1.5] },
  cloth: { texture: 'bo_fabric', tint: 0xf0ece0, uvMul: [1 / 1.5, 1 / 1.5] },
  leaves: { texture: 'nt_grass', tint: 0x8aa070, uvMul: [1 / 1.5, 1 / 1.5] },
  bark: { texture: 'fr_bark' },
  crate: { texture: 'crate', uvMul: [1 / 1.2, 1 / 1.2] },
  barrel: { texture: 'barrel', tint: 0x9a7a5a, uvMul: [2, 1] },
  pot: { texture: 'tr_white', tint: 0xc06a40, uvMul: [1 / 1.5, 1 / 1.5] },
  glass: { texture: 'bo_glass' },
  sea: { texture: 'tr_sea', fog: true, uvMul: [1 / 12, 1 / 12] },
  islands: { texture: 'tr_islands', side: 'double', fog: false, tint: 0xb0c0d0 },
  lamp: { texture: 'lamp', emissive: 1 },
  clip: { texture: 'none' },
};

/** Doorways are 1.3 m: the bots' 0.5 m nav grid needs about 1.22 m to always fit a cell through. */
const door = (a: number, w = 1.3): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0: 0, y1: 2.25 });
const win = (a0: number, a1: number, y0 = 1.0, y1 = 2.2): Hole => ({ a0, a1, y0, y1 });
const inner = (f: 'px' | 'nx' | 'pz' | 'nz') => ({ faceMats: { [f]: 'inside' } });

/** Blue shutters either side of a window opening (decals on a wall facing `ry`). */
function shutters(k: MapKit, x: number, y: number, z: number, ry: number, w: number, h: number) {
  const ax = Math.cos(ry);
  const az = -Math.sin(ry);
  const nx = Math.sin(ry) * 0.02;
  const nz = Math.cos(ry) * 0.02;
  for (const s of [-1, 1]) k.wallDecal(0.5, h, 'shutter', x + ax * s * (w / 2 + 0.27) + nx, y, z + az * s * (w / 2 + 0.27) + nz, ry);
}

function olive(k: MapKit, x: number, y: number, z: number) {
  k.cyl(0.22, 2.0, 7, 'bark', x, y + 1.0, z);
  k.trim(2.4, 1.2, 2.2, 'leaves', x, y + 1.9, z);
  k.trim(1.6, 0.7, 1.6, 'leaves', x + 0.3, y + 3.0, z - 0.2);
}

/** The two-storey house on the west low terrace (x -32 .. -25, z -16 .. -10) and its footbridge. */
function lowHouse(k: MapKit) {
  const x0 = -32;
  const x1 = -25;
  const z0 = -16;
  const z1 = -10;
  const HS = 2.8;
  const EAVE = 5.8;
  const storeys = (axis: 'x' | 'z', a0: number, a1: number, c: number, holes: Hole[], f: 'px' | 'nx' | 'pz' | 'nz') => {
    k.wall(axis, a0, a1, c, 0, HS, T, 'white', holes.filter((h) => h.y1 <= HS + 0.01), inner(f));
    k.wall(axis, a0, a1, c, HS, EAVE - HS, T, 'white', holes.filter((h) => h.y0 >= HS).map((h) => ({ ...h, y0: h.y0 - HS, y1: h.y1 - HS })), inner(f));
  };
  const up = (h: Hole): Hole => ({ ...h, y0: h.y0 + L1, y1: h.y1 + L1 });
  storeys('z', z0, z1, x0 + T / 2, [door(-13.0), up(win(-14.6, -13.4))], 'px');
  storeys('z', z0, z1, x1 - T / 2, [win(-15.2, -14.0), up(door(-12.0))], 'nx');
  storeys('x', x0 + T, x1 - T, z0 + T / 2, [win(-29.6, -28.4), up(win(-29.0, -27.6))], 'pz');
  storeys('x', x0 + T, x1 - T, z1 - T / 2, [door(-27.5), up(win(-30.6, -29.2)), up(win(-27.4, -26.0))], 'nz');
  for (const [x, z, ry] of [[-28.3, z0 - 0.01, PI], [-29.9, z1 + 0.01, 0], [-26.7, z1 + 0.01, 0]] as const) shutters(k, x, L1 + 1.0, z, ry, 1.4, 1.2);
  // Stairs along the north wall rising east, the landing and the upper floor; rail round the well.
  const sz0 = z0 + T;
  const sz1 = sz0 + 1.2;
  k.stairs(-31.6, 0, sz0, -26.4, L1, sz1, '+x', 'wood', 14);
  k.aabb(x0 + T, HS, sz1, x1 - T, L1, z1 - T, 'inside', { faceMats: { py: 'floor' } });
  k.aabb(-26.4, HS, sz0, x1 - T, L1, sz1, 'inside', { faceMats: { py: 'floor' } });
  k.aabb(-31.6, L1, sz1, -26.4, L1 + 1.0, sz1 + 0.08, 'iron', { bullets: false, sight: false });
  k.aabb(x0 + T, EAVE - 0.12, z0 + T, x1 - T, EAVE, z1 - T, 'inside', { hide: ['py'] });
  // Tiled hip roof (ridge along x).
  k.ramp(x0 - 0.4, EAVE, z0 - 0.4, x1 + 0.4, EAVE + 1.6, (z0 + z1) / 2, '+z', 'roof');
  k.ramp(x0 - 0.4, EAVE, (z0 + z1) / 2, x1 + 0.4, EAVE + 1.6, z1 + 0.4, '-z', 'roof');
  k.flatDecal(x1 - x0 - 0.5, z1 - z0 - 0.5, 'floor', (x0 + x1) / 2, 0.03, (z0 + z1) / 2);
  // Furniture: a table, a dresser upstairs, a bed.
  k.box(1.4, 0.75, 0.9, 'wood', -28.0, 0, -12.0, { sight: false });
  k.box(1.8, 0.55, 1.4, 'cloth', -29.8, L1, -11.2, { sight: false });
  k.box(0.5, 1.2, 1.2, 'wood', -31.4, L1, -12.8);
  k.light(-28.5, 2.4, -13, [1.3, 1.1, 0.8], 7, 'lamp');
  k.light(-28.5, L1 + 2.3, -12, [1.3, 1.1, 0.8], 7, 'lamp');
  // The footbridge from the upper door to the middle terrace, its rails.
  k.aabb(x1, HS, -12.8, -22, L1, -11.2, 'planks');
  for (const z of [-12.8, -11.28]) k.aabb(x1, L1, z, -22, L1 + 1.0, z + 0.08, 'wood', { bullets: false, sight: false });
}

/** The west half: low terrace, middle terrace block (tunnel cut through), stairs, road, houses, café. */
function westHalf(k: MapKit) {
  // Middle terrace block: the lower part with the tunnel through it, the slab on top.
  k.groundWithHoles([-22, -40, -10, 40], TUN, TUN, 'stone', [[-22, -2, -10, 2]], { hide: ['py'] });
  k.aabb(-22, TUN, -40, -10, L1, 40, 'stone', { faceMats: { py: 'paving' } });
  // Tunnel portal: an arch band over the opening, a lamp.
  k.trim(0.3, 0.4, 5.0, 'stone', -22.15, TUN, 0);
  k.trim(0.4, 0.3, 0.3, 'lamp', -22.2, 2.2, -2.3);
  k.light(-23.0, 2.2, 0, [1.4, 1.1, 0.7], 8, 'lamp');
  k.light(-16.0, 2.2, 0, [1.3, 1.0, 0.7], 7, 'lamp');

  // Grand stairs from the low terrace to the middle one (z 6 .. 9), with stone cheeks.
  k.stairs(-28.5, 0, 6.0, -22.0, L1, 9.0, '+x', 'stone', 14);
  for (const z of [5.75, 9.0]) k.trim(6.5, 0.4, 0.25, 'stone', -25.25, 0, z + 0.125);
  // Stairs from the middle terrace up to the plaza (z -10 .. -7).
  k.stairs(-16.5, L1, -10.0, -10.0, L2, -7.0, '+x', 'stone', 14);

  // The road climbing the north edge from the low terrace (x -34) to the plaza (x -10), and its
  // parapet along the edge.
  k.ramp(-34, 0, -25.5, -22, L1, -22.5, '+x', 'paving');
  k.ramp(-22, L1, -25.5, -10, L2, -22.5, '+x', 'paving');
  k.aabb(-40, 0, -26, -22, 1, -25.5, 'stone');
  k.ramp(-34, 1, -26, -22, L1 + 1, -25.5, '+x', 'stone');
  k.aabb(-22, L1, -26, -10, L1 + 1, -25.5, 'stone');
  k.ramp(-22, L1 + 1, -26, -10, L2 + 1, -25.5, '+x', 'stone');
  // Low walls along the south edge of the low and middle terraces.
  k.aabb(-40, 0, 25.5, -22, 1, 26, 'stone');
  k.aabb(-22, L1, 25.5, -10, L1 + 1, 26, 'stone');
  // The low wall along the cliff edge (west).
  k.aabb(-40.5, 0, -25.5, -39.7, 1.1, 25.5, 'stone');

  lowHouse(k);

  // Storehouse on the low terrace (solid shell with a barn door) and its lean-to.
  k.box(5.0, 3.4, 7.0, 'ochre', -27.5, 0, 17.5);
  k.ramp(-30.3, 3.4, 13.7, -24.7, 4.6, 17.5, '+z', 'roof');
  k.ramp(-30.3, 3.4, 17.5, -24.7, 4.6, 21.3, '-z', 'roof');
  k.wallDecal(1.8, 2.4, 'planks', -24.99, 0, 17.5, PI / 2);
  k.box(1.2, 1.2, 1.2, 'crate', -23.6, 0, 15.6, { uv: 'raw' });
  k.box(1.2, 1.2, 1.2, 'crate', -23.6, 0, 19.6, { uv: 'raw' });
  for (const [x, z] of [[-33.0, -21.0], [-33.4, -20.3]] as const) k.cyl(0.32, 0.95, 8, 'barrel', x, 0.48, z);
  olive(k, -36.5, 0, -24.0);
  olive(k, -24.0, 0, -4.5);
  olive(k, -33.0, 0, 23.0);
  k.flatDecal(18, 52, 'dust', -31, 0.01, 0);

  // Middle terrace: the house against the plaza wall (its roof level with the plaza).
  const hx0 = -18;
  const hx1 = -10;
  const hz0 = 12;
  const hz1 = 20;
  const HH = L2 - 0.2 - L1;
  k.wall('x', hx0, hx1, hz0 + T / 2, L1, HH, T, 'white', [door(-14.0), win(-12.4, -11.0)], inner('pz'));
  k.wall('x', hx0, hx1, hz1 - T / 2, L1, HH, T, 'white', [win(-16.4, -15.0)], inner('nz'));
  k.wall('z', hz0 + T, hz1 - T, hx0 + T / 2, L1, HH, T, 'white', [win(14.8, 16.2), door(18.2)], inner('px'));
  k.aabb(hx0 - 0.2, L2 - 0.2, hz0 - 0.2, hx1, L2, hz1 + 0.2, 'inside', { faceMats: { py: 'paving', nz: 'white', pz: 'white', nx: 'white' } });
  shutters(k, -11.7, L1 + 1.0, hz0 - 0.01, PI, 1.4, 1.2);
  shutters(k, -15.7, L1 + 1.0, hz1 + 0.01, 0, 1.4, 1.2);
  k.flatDecal(hx1 - hx0 - 0.5, hz1 - hz0 - 0.5, 'floor', (hx0 + hx1) / 2, L1 + 0.03, (hz0 + hz1) / 2);
  k.box(1.6, 0.75, 1.0, 'wood', -14.6, L1, 16.4, { sight: false });
  k.box(2.0, 1.9, 0.5, 'wood', -12.0, L1, hz1 - T - 0.3);
  k.light(-14, L1 + 2.3, 16, [1.3, 1.1, 0.8], 7, 'lamp');
  // A low railing round the roof's open edges (players can still jump it).
  k.trim(0.08, 0.6, hz1 - hz0 + 0.4, 'iron', hx0 - 0.15, L2, (hz0 + hz1) / 2);

  // Middle terrace cover: a cart, crates, pots, a laundry line, an olive tree.
  k.box(1.4, 1.0, 2.4, 'planks', -19.5, L1, -15.0);
  k.cyl(0.45, 0.15, 10, 'wood', -20.25, L1 + 0.45, -15.6, { axis: 'x', collide: false });
  k.box(1.2, 1.2, 1.2, 'crate', -12.0, L1, -3.6, { uv: 'raw' });
  k.box(1.2, 1.2, 1.2, 'crate', -12.0, L1, 3.6, { uv: 'raw' });
  for (const z of [-19.5, 10.5, 23.5]) k.cyl(0.4, 0.8, 8, 'pot', -21.2, L1 + 0.4, z);
  olive(k, -16.5, L1, 23.0);
  k.trim(0.06, 0.06, 7.0, 'cloth', -19.0, L1 + 2.2, 4.5);
  for (const z of [1.5, 3.4, 5.6]) k.wallDecal(0.8, 0.9, 'cloth', -19.0, L1 + 1.3, z, PI / 2);
  for (const z of [1.0, 8.0]) k.box(0.12, 2.3, 0.12, 'wood', -19.0, L1, z, { collide: false });

  // Plaza (west half): the café with its roof stairs, a market stall, planters, the well.
  const cx0 = -8.5;
  const cx1 = -2.5;
  const cz0 = 12;
  const cz1 = 19;
  const CH = CAFE - 0.2 - L2;
  k.wall('x', cx0, cx1, cz0 + T / 2, L2, CH, T, 'ochre', [{ a0: -7.8, a1: -3.2, y0: 0, y1: 2.4 }], inner('pz'));
  k.wall('x', cx0, cx1, cz1 - T / 2, L2, CH, T, 'ochre', [], inner('nz'));
  k.wall('z', cz0 + T, cz1 - T, cx0 + T / 2, L2, CH, T, 'ochre', [door(16.0)], inner('px'));
  k.wall('z', cz0 + T, cz1 - T, cx1 - T / 2, L2, CH, T, 'ochre', [win(14.4, 16.4)], inner('nx'));
  k.aabb(cx0 - 0.2, CAFE - 0.2, cz0 - 0.2, cx1 + 0.2, CAFE, cz1 + 0.2, 'inside', { faceMats: { py: 'paving', nz: 'ochre', pz: 'ochre', nx: 'ochre', px: 'ochre' } });
  k.aabb(cx0 - 0.2, CAFE, cz0 - 0.2, cx1 + 0.2, CAFE + 0.6, cz0 + 0.05, 'ochre');
  k.aabb(cx1 - 0.05, CAFE, cz0 + 0.05, cx1 + 0.2, CAFE + 0.6, cz1 + 0.2, 'ochre');
  k.stairs(cx0, L2, cz1 + 0.2, cx1, CAFE, cz1 + 1.4, '-x', 'stone', 14);
  // Awning over the open front, tables and chairs, the counter inside.
  k.trim(6.4, 0.12, 2.0, 'awning', (cx0 + cx1) / 2, L2 + 2.6, cz0 - 1.0);
  for (const x of [-7.6, -3.4]) k.box(0.1, 2.6, 0.1, 'iron', x, L2, cz0 - 1.9, { collide: false });
  for (const x of [-7.0, -4.0]) {
    k.cyl(0.45, 0.75, 8, 'iron', x, L2 + 0.38, cz0 - 2.8);
    k.trim(0.4, 0.45, 0.4, 'wood', x + 0.7, L2, cz0 - 2.8);
  }
  k.box(4.0, 1.05, 0.7, 'wood', -5.5, L2, cz1 - T - 1.2, { faceMats: { py: 'floor' } });
  k.flatDecal(cx1 - cx0 - 0.5, cz1 - cz0 - 0.5, 'floor', (cx0 + cx1) / 2, L2 + 0.03, (cz0 + cz1) / 2);
  k.light(-5.5, L2 + 2.6, 15.5, [1.4, 1.15, 0.8], 8, 'lamp');
  // Market stall with a red awning (cover), planters, the well.
  k.box(2.6, 0.95, 1.0, 'planks', -7.0, L2, -14.0);
  k.trim(3.0, 0.1, 2.0, 'awningR', -7.0, L2 + 2.3, -14.0);
  for (const x of [-8.3, -5.7]) k.box(0.1, 2.3, 0.1, 'wood', x, L2, -14.9, { collide: false });
  k.box(1.0, 0.9, 3.0, 'stone', -8.6, L2, 4.5, { faceMats: { py: 'leaves' } });
  k.cyl(0.8, 0.9, 10, 'stone', -6.5, L2 + 0.45, -6.5);
  k.trim(0.1, 1.6, 1.8, 'iron', -6.5, L2 + 0.9, -6.5);
  olive(k, -8.0, L2, 23.5);
  // A street lamp on the plaza.
  k.box(0.14, 4.0, 0.14, 'iron', -9.4, L2, -4.0);
  k.trim(0.3, 0.4, 0.3, 'lamp', -9.4, L2 + 4.0, -4.0);
  k.light(-9.2, L2 + 3.8, -4.0, [1.6, 1.25, 0.7], 12, 'street');
  k.glow(-9.4, L2 + 4.2, -4.0, [0.9, 0.7, 0.35], 2.2, 'street');
}

/** The plaza blocks, the cistern under the tower, the tower and belfry (built once, centred). */
function centre(k: MapKit) {
  // Plaza block: the lower part with the tunnel and the cistern cut out, the slab on top.
  k.groundWithHoles([-10, -40, 10, 40], TUN, TUN, 'stone', [[-10, -2, 10, 2], [-5, -5, 5, 5]], { hide: ['py'] });
  k.aabb(-10, TUN, -40, 10, L2, 40, 'stone', { faceMats: { py: 'paving' } });
  // Plaza edge walls north and south.
  k.aabb(-10, L2, -26, 10, L2 + 1, -25.5, 'stone');
  k.aabb(-10, L2, 25.5, 10, L2 + 1, 26, 'stone');
  // Cistern pillars, lamps.
  for (const [x, z] of [[-3.0, -3.5], [3.0, -3.5], [-3.0, 3.5], [3.0, 3.5]] as const) k.box(0.7, TUN, 0.7, 'stone', x, 0, z);
  k.light(0, 2.2, 0, [1.4, 1.05, 0.65], 9, 'lamp');
  k.trim(0.3, 0.3, 0.3, 'lamp', 0, 2.3, 0);
  k.flatDecal(9.6, 9.6, 'paving', 0, 0.02, 0);

  // Tower (x -4 .. 4): arched doors west and east, stairs along the north wall to the belfry (a
  // flat landing at the foot so the flight is entered head-on).
  const t0 = -4;
  const t1 = 4;
  const TW = 0.3;
  const FLOOR = BELFRY - 0.2;
  const TOP = 12.0;
  const arch = (a: number): Hole => ({ a0: a - 0.8, a1: a + 0.8, y0: 0, y1: 2.6 });
  const bel = (a0: number, a1: number): Hole => ({ a0, a1, y0: BELFRY + 0.9 - L2, y1: BELFRY + 2.7 - L2 });
  k.wall('z', t0, t1, t0 + TW / 2, L2, TOP - L2, TW, 'white', [arch(0), bel(-2.0, 2.0)], inner('px'));
  k.wall('z', t0, t1, t1 - TW / 2, L2, TOP - L2, TW, 'white', [arch(0), bel(-2.0, 2.0)], inner('nx'));
  k.wall('x', t0 + TW, t1 - TW, t0 + TW / 2, L2, TOP - L2, TW, 'white', [bel(-2.0, 2.0)], inner('pz'));
  k.wall('x', t0 + TW, t1 - TW, t1 - TW / 2, L2, TOP - L2, TW, 'white', [{ a0: -1.0, a1: 1.0, y0: 1.0, y1: 2.2 }, bel(-2.0, 2.0)], inner('nz'));
  const ti0 = t0 + TW;
  const ti1 = t1 - TW;
  const sz1 = ti0 + 1.2;
  k.stairs(-2.4, L2, ti0, 2.6, BELFRY, sz1, '+x', 'stone', 14);
  k.aabb(ti0, FLOOR, sz1, ti1, BELFRY, ti1, 'inside', { faceMats: { py: 'planks' } });
  k.aabb(2.6, FLOOR, ti0, ti1, BELFRY, sz1, 'inside', { faceMats: { py: 'planks' } });
  // Stairwell railing: an iron top rail and posts; a player clip stops falls, bullets pass.
  k.clip(ti0, BELFRY, sz1, 2.6, BELFRY + 1.0, sz1 + 0.08, 'rail');
  k.trim(2.6 - ti0, 0.06, 0.06, 'iron', (ti0 + 2.6) / 2, BELFRY + 0.94, sz1 + 0.04);
  for (const x of [ti0 + 0.05, -0.6, 1.0, 2.55]) k.trim(0.06, 0.94, 0.06, 'iron', x, BELFRY, sz1 + 0.04);
  // Roof: a slab and a low pyramid (four ramps), a cross on top; the bell under it.
  k.aabb(t0 - 0.3, TOP, t0 - 0.3, t1 + 0.3, TOP + 0.3, t1 + 0.3, 'white');
  k.ramp(t0 - 0.3, TOP + 0.3, t0 - 0.3, 0, TOP + 2.0, t1 + 0.3, '+x', 'roof', { collide: false, hide: ['ny'] });
  k.ramp(0, TOP + 0.3, t0 - 0.3, t1 + 0.3, TOP + 2.0, t1 + 0.3, '-x', 'roof', { collide: false, hide: ['ny'] });
  k.trim(0.15, 1.4, 0.15, 'iron', 0, TOP + 2.0, 0);
  k.trim(0.8, 0.15, 0.15, 'iron', 0, TOP + 2.8, 0);
  k.cyl(0.65, 1.0, 10, 'bronze', 0, TOP - 1.0, 0.8, { collide: false });
  k.trim(0.1, 0.5, 0.1, 'iron', 0, TOP - 0.5, 0.8);
  k.wallDecal(1.6, 1.6, 'cloth', 0, L2 + 3.4, t1 + 0.02, 0, { uv: 'raw' });
  k.light(0, BELFRY + 2.2, 0, [1.3, 1.1, 0.8], 7, 'lamp');
  k.light(0, L2 + 2.3, 0.8, [1.3, 1.1, 0.8], 7, 'lamp');

  // Cliffs below the terraces, the sea, the islands.
  k.aabb(-48, -30, -60, 48, 0, 60, 'cliff', { hide: ['ny'], faceMats: { py: 'dust' } });
  k.flatDecal(900, 900, 'sea', 0, -12, 0, { seg: 8 });
  k.backdropRing('islands', 170, 7, 120, 14, -13, 0.6);
}

const P = (id: string, x: number, y: number, z: number, radius: number, team?: 0 | 1): ObjectivePoint => (team === undefined ? { id, x, y, z, radius } : { id, x, y, z, radius, team });

export function buildTerrace(): MapData {
  const k = new MapKit();
  centre(k);
  k.perimeter(TERRACE_BOUNDS, 22);
  westHalf(k);
  k.with('rot180', () => westHalf(k));

  const E = -PI / 2;
  const west: [number, number][] = [[-38.0, -20.0], [-35.0, -17.0], [-38.0, -12.0], [-35.0, -7.0], [-38.0, -2.0], [-35.0, 3.0], [-38.0, 8.0], [-35.0, 12.0], [-38.0, 17.0]];
  const team0: SpawnPoint[] = west.map(([x, z]) => ({ x, y: 0, z, yaw: E }));
  const team1: SpawnPoint[] = k.withValue('rot180', () => west.map(([x, z]) => k.spawn(x, 0, z, E)));
  const ffaWest: [number, number, number][] = [[-30.0, 0, -12.6], [-27.6, L1, -12.8], [-16.0, L1, 4.6], [-15.8, L1, 14.4], [-14.0, L2, 16.0], [-5.5, L2, 15.0], [-5.5, CAFE, 15.5], [-15.0, 0, 0], [-26.0, 0, 11.0], [-4.0, L2, -20.0]];
  const ffa: SpawnPoint[] = [
    ...ffaWest.map(([x, y, z]) => ({ x, y, z, yaw: yawTo(x, z, 0, 0) })),
    ...k.withValue('rot180', () => ffaWest.map(([x, y, z]) => k.spawn(x, y, z, yawTo(x, z, 0, 0)))),
  ];

  // Domination: A on the west middle terrace above the tunnel, B at the foot of the tower, C east.
  const dom = [P('A', -16.0, L1, -3.0, 3), P('B', 0, L2, 0, 3), P('C', 16.0, L1, 3.0, 3)];
  // S&D: team 1 holds the east half: A in its middle-terrace house, B in its café.
  const sd = [P('A', 15.8, L1, -14.4, 1.6, 1), P('B', 5.5, L2, -15.0, 1.6, 1)];
  const hq = [
    P('hq1', 0, 0, 3.5 - 1.0, 2.5),
    P('hq2', -16.0, L1, -3.0, 3),
    P('hq3', 16.0, L1, 3.0, 3),
    P('hq4', -15.8, L1, 14.4, 2.5),
    P('hq5', 15.8, L1, -14.4, 2.5),
    P('hq6', 0, BELFRY, 1.0, 2.2),
    P('hq7', -30.0, 0, -12.6, 2.5),
    P('hq8', 30.0, 0, 12.6, 2.5),
    P('hq9', -5.0, L2, -18.0, 3),
    P('hq10', 5.0, L2, 18.0, 3),
  ];

  return {
    id: 'terrace',
    name: 'Terrace',
    bounds: TERRACE_BOUNDS,
    materials: MATERIALS,
    brushes: k.brushes,
    decals: k.decals,
    props: k.props,
    lights: k.lights,
    spawns: { teams: [team0, team1], ffa },
    objectives: { dom, sd, hq },
    modeSpawns: { sd: { attackers: team0, defenders: team1 } },
    times: [
      { id: 'noon', name: 'Midday Sun', clock: '13:05', sky: 'tr_skyNoon', unlit: [1, 1, 0.97], skyRot: 0, sunDir: unitVec(0.25, 0.9, 0.35), sun: [1.3, 1.22, 1.05], amb: [0.6, 0.62, 0.68], fog: [0.78, 0.86, 0.94], fogNear: 60, fogFar: 230, lights: { lamp: 0.3 }, glow: 0 },
      { id: 'golden', name: 'Golden Hour', clock: '18:50', sky: 'tr_skyGolden', unlit: [1, 0.9, 0.8], skyRot: 0, sunDir: unitVec(-0.85, 0.35, -0.3), sun: [1.3, 0.85, 0.5], amb: [0.4, 0.36, 0.44], fog: [0.86, 0.66, 0.52], fogNear: 50, fogFar: 210, lights: { lamp: 0.9, street: 1 }, glow: 0.8 },
    ],
    defaultTime: 'noon',
    hotspots: [
      { x: 0, y: BELFRY, z: 1.0 },
      { x: 0, y: L2, z: 0 },
      { x: 0, y: 0, z: 3.0 },
      { x: -15, y: 0, z: 0 },
      { x: 15, y: 0, z: 0 },
      { x: -5.5, y: CAFE, z: 15.5 },
      { x: 5.5, y: CAFE, z: -15.5 },
      { x: -14, y: L2, z: 16 },
      { x: 14, y: L2, z: -16 },
      { x: -16, y: L1, z: -3 },
      { x: 16, y: L1, z: 3 },
      { x: -27.6, y: L1, z: -12.8 },
      { x: 27.6, y: L1, z: 12.8 },
      { x: -23.5, y: L1, z: -12 },
      { x: 23.5, y: L1, z: 12 },
      { x: -4, y: L2, z: -20 },
      { x: 4, y: L2, z: 20 },
    ],
  };
}
