/**
 * Vacancy (original map): a medium three-lane map round a roadside motel in the desert at dusk.
 * See docs/maps/vacancy-reference.md for the lanes and callouts.
 *
 *   North lane: the two-storey motel along the north edge. Ground-floor rooms open onto the covered
 *     walk; the upper rooms open onto the balcony walkway, reached by open stairs at both ends.
 *     Some party walls are knocked through, so the upper floor is a lane of its own from room to
 *     room across the middle. The breezeway under the middle room joins the parking lot to the
 *     narrow back alley behind the motel.
 *   Middle lane: the parking lot and the drained swimming pool (ramps down at both ends) under the
 *     big pole sign.
 *   South lane: the diner (west) and the trading post (east), one-storey with flat roofs climbed by
 *     outside stairs, the broken-down camper between them, and the dirt strip along the highway.
 *
 * The layout is mirror-symmetric across x = 0 (MapKit 'mirrorX'); the two south buildings share a
 * shell but are dressed differently. Team 0 spawns in the west lot, team 1 in the east lot.
 *
 * Metres, +x east, +z south, yaw 0 faces north (-z).
 *   motel      x -20 .. 20, z -25 .. -17, upper floor 3.2, walkway z -17 .. -15, stairs x 20 .. 25.6
 *   pool       x -7 .. 7, z -6 .. 2, floor -1.6, ramps x 4 .. 7 (both ends)
 *   diner      x -24 .. -10, z 10 .. 20, roof 3.6 (stairs on the west wall); trading post mirrored
 *   play area  x -38 .. 38, z -28 .. 28
 */
import { MapKit, yawTo, type Hole } from './bo-kit';
import { unitVec, type MapData, type MaterialDef, type ObjectivePoint, type SpawnPoint } from './types';

const PI = Math.PI;
const T = 0.25;
/** Motel upper floor, slab underside, roof. */
const F2 = 3.2;
const SLAB = 2.95;
const EAVE = 6.2;
const MZ0 = -25;
const MZ1 = -17;
/** Pool floor. */
const PF = -1.6;
/** South buildings' wall height and roof. */
const SH = 3.4;
const ROOF = 3.6;

export const VACANCY_BOUNDS = { min: { x: -38, y: -6, z: -28 }, max: { x: 38, y: 24, z: 28 } };

const MATERIALS: Record<string, MaterialDef> = {
  sand: { texture: 'nt_sand', tint: 0xf0d8b8, uvMul: [1 / 6, 1 / 6] },
  dirt: { texture: 'fr_dirt', tint: 0xd0a078, uvMul: [1 / 4, 1 / 4] },
  asphalt: { texture: 'nt_asphalt', uvMul: [1 / 5, 1 / 5] },
  line: { texture: 'paint', uvMul: [2, 2] },
  concrete: { texture: 'bo_concrete', uvMul: [1 / 3, 1 / 3] },
  stucco: { texture: 'vc_stucco', tint: 0xf4d8c0, uvMul: [1 / 3, 1 / 3] },
  stuccoTeal: { texture: 'vc_stucco', tint: 0x8ccfc4, uvMul: [1 / 3, 1 / 3] },
  stuccoPink: { texture: 'vc_stucco', tint: 0xf0a8a0, uvMul: [1 / 3, 1 / 3] },
  plaster: { texture: 'nt_plaster', tint: 0xf0e4d0, uvMul: [1 / 3, 1 / 3] },
  carpet: { texture: 'bo_fabric', tint: 0x8a5a4a, uvMul: [1 / 2, 1 / 2] },
  tile: { texture: 'nt_tile', uvMul: [1 / 1.2, 1 / 1.2] },
  pool: { texture: 'vc_pooltile', uvMul: [1 / 1.2, 1 / 1.2] },
  roof: { texture: 'nt_roof', tint: 0xb89a80, uvMul: [1 / 3, 1 / 3] },
  door: { texture: 'vc_door' },
  wood: { texture: 'bo_wood', uvMul: [1 / 1.2, 1 / 1.2] },
  planks: { texture: 'bo_planks', uvMul: [1 / 2, 1 / 2] },
  steel: { texture: 'steel' },
  iron: { texture: 'steel', tint: 0xc8d0c8 },
  rail: { texture: 'steel', tint: 0x4a9a8a },
  glass: { texture: 'bo_glass' },
  fabric: { texture: 'bo_fabric', tint: 0xb07868, uvMul: [1 / 1.5, 1 / 1.5] },
  fabricB: { texture: 'bo_fabric', tint: 0x6890a8, uvMul: [1 / 1.5, 1 / 1.5] },
  vinyl: { texture: 'bo_carpaint', tint: 0xc83a3a },
  chrome: { texture: 'bo_carpaint', tint: 0xd8dce0 },
  carTeal: { texture: 'bo_carpaint', tint: 0x6ab0a8 },
  carCream: { texture: 'bo_carpaint', tint: 0xeadcb8 },
  carRed: { texture: 'bo_carpaint', tint: 0xa83a2a },
  camper: { texture: 'bo_carpaint', tint: 0xe8e0cc },
  camperStripe: { texture: 'bo_carpaint', tint: 0xd07a30 },
  dumpster: { texture: 'bo_carpaint', tint: 0x4a6a4a },
  rubber: { texture: 'rubber', uvMul: [1 / 0.4, 1 / 0.4] },
  barrel: { texture: 'barrel', tint: 0xa88a5a, uvMul: [2, 1] },
  crate: { texture: 'crate', uvMul: [1 / 1.2, 1 / 1.2] },
  block: { texture: 'bo_concrete', tint: 0xd8c8b0, uvMul: [1 / 1.6, 1 / 1.6] },
  cactus: { texture: 'nt_grass', tint: 0x6a9a5a, uvMul: [1 / 1.5, 1 / 1.5] },
  chain: { texture: 'fence', side: 'double' },
  sign: { texture: 'vc_sign', emissive: 0.35 },
  neon: { texture: 'vc_neon', emissive: 1 },
  diner: { texture: 'vc_diner', emissive: 0.4 },
  store: { texture: 'vc_store', emissive: 0.3 },
  lamp: { texture: 'lamp', emissive: 1 },
  mesas: { texture: 'vc_mesas', side: 'double', fog: false, tint: 0xe0b898 },
  mesasFar: { texture: 'vc_mesas', side: 'double', fog: false, tint: 0xb8a0b8 },
  clip: { texture: 'none' },
};

/** Doorways are 1.3 m: the bots' 0.5 m nav grid needs about 1.22 m to always fit a cell through. */
const door = (a: number, w = 1.3): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0: 0, y1: 2.25 });
const win = (a0: number, a1: number, y0 = 0.95, y1 = 2.15): Hole => ({ a0, a1, y0, y1 });
/** An upper-storey hole given in floor-relative heights. */
const up = (h: Hole): Hole => ({ ...h, y0: h.y0 + F2, y1: h.y1 + F2 });

/** The west half of the motel (x -20 .. 0); `mirrorX` builds the east half. */
function motelHalf(k: MapKit) {
  const xw = -20;
  const storeys = (axis: 'x' | 'z', a0: number, a1: number, c: number, holes: Hole[], face: 'px' | 'nx' | 'pz' | 'nz', mat: string) => {
    const o = { faceMats: { [face]: 'plaster' } };
    k.wall(axis, a0, a1, c, 0, SLAB, T, mat, holes.filter((h) => h.y1 <= SLAB + 0.01), o);
    k.wall(axis, a0, a1, c, SLAB, EAVE - SLAB, T, mat, holes.filter((h) => h.y0 >= SLAB).map((h) => ({ ...h, y0: h.y0 - SLAB, y1: h.y1 - SLAB })), o);
  };
  // Front (south) wall: a door and a window per room on both floors, the breezeway at the middle.
  const rooms = [-17, -11, -5];
  const front: Hole[] = [{ a0: -2, a1: 0, y0: 0, y1: SLAB }, up({ a0: -0.6, a1: 0, y0: 0, y1: 2.25 })];
  for (const c of rooms) front.push(door(c - 1.5), win(c + 0.4, c + 2.0), up(door(c - 1.5)), up(win(c + 0.4, c + 2.0)));
  storeys('x', xw, 0, MZ1 - T / 2, front, 'nz', 'stucco');
  // Back (north) wall: small high windows downstairs, windows upstairs, the breezeway.
  const back: Hole[] = [{ a0: -2, a1: 0, y0: 0, y1: SLAB }, up(win(-1.0, 0, 1.0, 2.1))];
  for (const c of rooms) back.push(win(c - 0.5, c + 0.5, 1.6, 2.2), up(win(c - 1.0, c + 1.0, 1.0, 2.1)));
  storeys('x', xw, 0, MZ0 + T / 2, back, 'pz', 'stucco');
  // End wall.
  storeys('z', MZ0 + T, MZ1 - T, xw + T / 2, [win(-22.0, -20.4), up(win(-22.0, -20.4))], 'px', 'stucco');
  // Party walls: R1|R2 knocked through downstairs, U2|U3 upstairs, U3|U0 upstairs; the breezeway
  // wall has a door into R3.
  const party = (x: number, ground: Hole[], upper: Hole[], groundToo = true) => {
    if (groundToo) k.wall('z', MZ0 + T, MZ1 - T, x, 0, SLAB, 0.15, 'plaster', ground);
    k.wall('z', MZ0 + T, MZ1 - T, x, F2, EAVE - F2 - 0.12, 0.15, 'plaster', upper);
  };
  party(-14, [{ a0: -22.2, a1: -20.6, y0: 0, y1: 2.2 }], []);
  party(-8, [], [{ a0: -23.0, a1: -21.4, y0: 0, y1: 2.2 }]);
  party(-2, [door(-21.0)], [{ a0: -22.4, a1: -20.8, y0: 0, y1: 2.2 }]);
  // Upper floor slab (the breezeway's ceiling too), the ceiling under the roof.
  k.aabb(xw + T, SLAB, MZ0 + T, 0, F2, MZ1 - T, 'plaster', { faceMats: { py: 'carpet', ny: 'plaster' } });
  k.aabb(xw + T, EAVE - 0.12, MZ0 + T, 0, EAVE, MZ1 - T, 'plaster', { hide: ['py'] });
  // Flat roof over the rooms and the walkway, with a trim band.
  k.aabb(xw - 0.3, EAVE, MZ0 - 0.3, 0, EAVE + 0.25, -14.8, 'roof', { faceMats: { pz: 'stuccoTeal', nz: 'stuccoTeal', nx: 'stuccoTeal' } });
  k.trim(20.3, 0.5, 0.2, 'stuccoTeal', -10.15, EAVE + 0.25, -14.9);
  // Floors downstairs: carpet in the rooms, concrete in the breezeway.
  k.flatDecal(17.7, 7.4, 'carpet', -11.0, 0.03, -21.0);
  k.flatDecal(2.0, 8, 'concrete', -1.0, 0.03, -21.0);

  // Walkway (balcony) along the front, its railing, posts; the covered walk below.
  k.aabb(xw, SLAB, MZ1, 0, F2, -15, 'concrete', { faceMats: { ny: 'plaster' } });
  // Railing: chain-link infill under a steel top rail; a player clip stops falls, bullets pass.
  k.clip(xw, F2, -15.08, 0, F2 + 1.0, -15, 'rail');
  k.wallDecal(-xw, 0.9, 'chain', xw / 2, F2, -15.04, 0);
  k.aabb(xw, F2 + 0.94, -15.1, 0, F2 + 1.0, -14.98, 'rail', { collide: false });
  for (const x of [-19.85, -14, -8, -2.2]) {
    k.box(0.2, SLAB, 0.2, 'rail', x, 0, -15.15);
    k.box(0.16, EAVE - F2, 0.16, 'rail', x, F2, -15.15, { collide: false });
  }
  k.flatDecal(20, 2.0, 'concrete', -10, 0.025, -16.0);
  // Open stairs at the end of the walkway, rising east to the balcony.
  k.stairs(-25.6, 0, -16.6, xw, F2, -15.2, '+x', 'concrete', 14);
  k.aabb(-25.6, 0, -15.2, -20.0, 0.12, -15.12, 'rail', { collide: false });
  for (let i = 0; i <= 4; i++) k.trim(0.06, 1.0, 0.06, 'rail', -25.5 + i * 1.37, (F2 * i) / 4, -15.12);

  // Room number plates over each doorway, porch lamps.
  for (const c of rooms) {
    for (const y of [0, F2]) k.wallDecal(0.9, 0.5, 'door', c - 0.3, y + 2.35, MZ1 + 0.02, 0, { uv: 'raw' });
    k.wallDecal(0.3, 0.3, 'lamp', c - 0.6, 2.4, MZ1 + 0.03, 0);
    k.light(c - 0.6, 2.4, MZ1 + 0.6, [1.4, 1.1, 0.7], 5, 'walk');
    k.light(c - 0.6, F2 + 2.4, MZ1 + 0.6, [1.4, 1.1, 0.7], 5, 'walk');
  }
  // Furniture: a bed and a dresser in each room; the ice machine in the breezeway.
  for (const c of rooms) {
    for (const y of [0, F2]) {
      k.box(1.7, 0.6, 2.1, 'fabricB', c + 0.6, y, MZ0 + T + 1.1, { sight: false });
      k.box(1.4, 0.8, 0.5, 'wood', c - 1.6, y, MZ0 + T + 0.3);
      k.light(c, y + 2.6, -21.0, [1.3, 1.05, 0.75], 6, 'room');
    }
  }
  k.box(0.9, 1.7, 0.8, 'iron', -1.45, 0, -23.8);
  k.trim(0.6, 0.25, 0.04, 'neon', -1.45, 1.35, -23.38);

  // The back alley: dumpster, an AC unit, a stack of mattresses, a gas meter.
  k.box(1.9, 1.4, 1.2, 'dumpster', -9.5, 0, -26.25);
  k.box(1.1, 0.9, 0.8, 'iron', -16.5, 0, -25.6);
  k.box(1.9, 0.6, 1.0, 'fabric', -4.6, 0, -26.0, { sight: false });
}

/** A car: lower body, glasshouse, wheels. `along` is its long axis. */
function car(k: MapKit, x: number, z: number, along: 'x' | 'z', mat: string) {
  const L = 5.0;
  const W = 2.0;
  const [w, d] = along === 'z' ? [W, L] : [L, W];
  k.box(w, 0.75, d, mat, x, 0.3, z);
  const [cw, cd] = along === 'z' ? [W - 0.2, L * 0.45] : [L * 0.45, W - 0.2];
  k.box(cw, 0.5, cd, 'glass', x, 1.05, z, { faceMats: { py: mat } });
  for (const s of [-1, 1])
    for (const e of [-1, 1]) {
      const wx = along === 'z' ? x + s * (W / 2 - 0.05) : x + e * (L / 2 - 0.85);
      const wz = along === 'z' ? z + e * (L / 2 - 0.85) : z + s * (W / 2 - 0.05);
      k.cyl(0.34, 0.24, 10, 'rubber', wx, 0.34, wz, { axis: along === 'z' ? 'x' : 'z', collide: false });
    }
}

/** The west south building (diner) or, under mirrorX, the trading post: shell, roof, stairs. */
function southBuilding(k: MapKit, kind: 'diner' | 'store') {
  const x0 = -24;
  const x1 = -10;
  const z0 = 10;
  const z1 = 20;
  const ext = kind === 'diner' ? 'stuccoTeal' : 'stuccoPink';
  const o = (f: 'px' | 'nx' | 'pz' | 'nz') => ({ faceMats: { [f]: 'plaster' } });
  // North (facing the pool): double door, two big windows. East: side door. South: back door.
  k.wall('x', x0, x1, z0 + T / 2, 0, SH, T, ext, [door(-17.0, 1.6), win(-23.0, -19.0, 0.9, 2.4), win(-15.0, -11.0, 0.9, 2.4)], o('pz'));
  k.wall('x', x0, x1, z1 - T / 2, 0, SH, T, ext, [door(-13.0), win(-21.5, -19.5)], o('nz'));
  k.wall('z', z0 + T, z1 - T, x1 - T / 2, 0, SH, T, ext, [door(17.0), win(12.0, 14.0)], o('nx'));
  k.wall('z', z0 + T, z1 - T, x0 + T / 2, 0, SH, T, ext, [win(16.0, 18.0)], o('px'));
  // Flat roof slab with a parapet; the gap on the west edge where the stairs arrive.
  k.aabb(x0 - 0.2, SH, z0 - 0.2, x1 + 0.2, ROOF, z1 + 0.2, 'plaster', { faceMats: { py: 'roof', pz: ext, nz: ext, px: ext, nx: ext } });
  const P = 0.55;
  k.aabb(x0 - 0.2, ROOF, z0 - 0.2, x1 + 0.2, ROOF + P, z0 + 0.05, ext);
  k.aabb(x0 - 0.2, ROOF, z1 - 0.05, x1 + 0.2, ROOF + P, z1 + 0.2, ext);
  k.aabb(x1 - 0.05, ROOF, z0 + 0.05, x1 + 0.2, ROOF + P, z1 - 0.05, ext);
  k.aabb(x0 - 0.2, ROOF, z0 + 0.05, x0 + 0.05, ROOF + P, 12.6, ext);
  k.aabb(x0 - 0.2, ROOF, 14.2, x0 + 0.05, ROOF + P, z1 - 0.05, ext);
  // Outside stairs up the west wall, rising north to the parapet gap.
  k.stairs(x0 - 1.4, 0, 12.7, x0 - 0.2, ROOF, 19.6, '-z', 'concrete', 16);
  for (let i = 0; i <= 4; i++) k.trim(0.06, 1.0, 0.06, 'rail', x0 - 1.42, (ROOF * (4 - i)) / 4, 12.8 + i * 1.7);
  // Roof: AC units (cover) and the sign frame over the north edge.
  k.box(1.6, 1.1, 1.2, 'iron', -20.0, ROOF, 16.5);
  k.box(1.2, 0.9, 1.2, 'iron', -13.5, ROOF, 13.2);
  k.trim(0.15, 2.2, 0.15, 'steel', -21.0, ROOF, z0 + 0.4);
  k.trim(0.15, 2.2, 0.15, 'steel', -13.0, ROOF, z0 + 0.4);
  k.trim(8.4, 1.7, 0.2, 'steel', -17.0, ROOF + 0.8, z0 + 0.4);
  k.wallDecal(8.2, 1.6, kind, -17.0, ROOF + 0.85, z0 + 0.29, PI, { uv: 'raw' });
  k.flatDecal(x1 - x0 - 0.5, z1 - z0 - 0.5, kind === 'diner' ? 'tile' : 'planks', (x0 + x1) / 2, 0.03, (z0 + z1) / 2);
  k.aabb(x0 + T, SH - 0.1, z0 + T, x1 - T, SH, z1 - T, 'plaster', { hide: ['py'] });
  if (kind === 'diner') {
    // Booths under the front windows, the counter and stools, the kitchen pass.
    for (const x of [-22.0, -20.0, -14.0, -12.0]) {
      k.box(1.4, 1.1, 0.5, 'vinyl', x, 0, z0 + T + 0.3, { sight: false });
      k.box(0.8, 0.75, 0.8, 'chrome', x, 0, z0 + T + 1.2);
    }
    k.box(9.0, 1.05, 0.7, 'chrome', -18.5, 0, 16.8, { faceMats: { py: 'vinyl' } });
    for (let x = -22.5; x <= -14.5; x += 1.6) k.cyl(0.22, 0.75, 8, 'vinyl', x, 0.38, 15.9, { collide: false });
    k.box(4.0, 1.9, 0.6, 'iron', -18.5, 0, z1 - T - 0.35);
  } else {
    // Shelves of curios, a glass counter, sacks of feed.
    for (const z of [13.0, 15.6]) k.box(5.0, 1.7, 0.7, 'wood', -19.5, 0, z);
    k.box(0.7, 1.0, 3.0, 'glass', -12.8, 0, 14.0, { faceMats: { py: 'wood' } });
    k.box(1.2, 0.8, 1.0, 'crate', -22.6, 0, 18.4, { uv: 'raw' });
    k.box(1.4, 0.9, 0.9, 'fabric', -14.6, 0, 18.6, { sight: false });
  }
  k.light((x0 + x1) / 2, SH - 0.4, (z0 + z1) / 2, [1.4, 1.15, 0.8], 10, 'room');
  k.light(-17.0, ROOF + 1.6, z0 - 1.0, kind === 'diner' ? [0.6, 1.4, 1.3] : [1.5, 0.8, 0.6], 9, 'neon');
}

/** One side's lot and fences (west under 'id'): gas island, parked cars, fences, cacti, lamps. */
function sideHalf(k: MapKit) {
  // Gas island in the spawn lot: a kerb, two pumps, the canopy on posts.
  k.box(3.2, 0.2, 1.6, 'concrete', -30.0, 0, 2.0);
  for (const x of [-31.0, -29.0]) {
    k.box(0.6, 1.6, 0.45, 'carRed', x, 0.2, 2.0);
    k.trim(0.5, 0.25, 0.48, 'iron', x, 1.8, 2.0);
  }
  for (const [x, z] of [[-31.5, 0.6], [-28.5, 0.6], [-31.5, 3.4], [-28.5, 3.4]] as const) k.box(0.18, 4.0, 0.18, 'iron', x, 0, z);
  k.trim(6.0, 0.4, 4.4, 'iron', -30.0, 4.0, 2.0, { faceMats: { pz: 'camperStripe', nz: 'camperStripe', px: 'camperStripe', nx: 'camperStripe' } });
  k.light(-30.0, 3.8, 2.0, [1.5, 1.4, 1.2], 10, 'walk');
  // Cars: one nosed in at the motel, one by the pool, one in the spawn lot.
  car(k, -15.5, -11.3, 'z', 'carTeal');
  car(k, -10.5, 6.4, 'x', 'carCream');
  car(k, -33.5, -8.0, 'x', 'carRed');
  // Parking stall lines in front of the motel.
  for (let x = -20; x <= -3; x += 3.4) k.flatDecal(0.12, 5.0, 'line', x, 0.035, -11.5, { seg: 1 });
  // Cacti and rocks round the edges of the lot.
  const cactus = (x: number, z: number, h: number) => {
    k.cyl(0.24, h, 8, 'cactus', x, h / 2, z);
    k.trim(0.5, 0.2, 0.2, 'cactus', x + 0.35, h * 0.55, z);
    k.trim(0.2, 0.7, 0.2, 'cactus', x + 0.5, h * 0.55, z);
  };
  cactus(-26.5, -2.0, 2.4);
  cactus(-36.0, 14.0, 2.0);
  cactus(-27.0, 24.6, 2.6);
  k.box(1.6, 0.8, 1.2, 'block', -26.0, 0, 8.2);
  k.box(1.2, 1.1, 1.4, 'block', -6.5, 0, 22.8);
  // Tyre stack and barrels behind the diner.
  for (const [x, z] of [[-8.6, 21.6], [-8.0, 22.3]] as const) k.cyl(0.32, 0.95, 8, 'barrel', x, 0.48, z);
  for (let i = 0; i < 3; i++) k.cyl(0.42, 0.25, 10, 'rubber', -27.0, 0.13 + i * 0.25, 20.5);
  // A street lamp at the motel's end.
  k.box(0.2, 6.0, 0.2, 'steel', -27.0, 0, -13.0);
  k.trim(1.4, 0.1, 0.16, 'steel', -26.4, 5.9, -13.0);
  k.trim(0.5, 0.15, 0.35, 'lamp', -25.9, 5.75, -13.0);
  k.light(-25.9, 5.4, -13.0, [1.7, 1.2, 0.6], 16, 'walk');
  k.glow(-25.9, 5.65, -13.0, [0.85, 0.6, 0.3], 2.4, 'walk');
  // Billboard (render-only face, collidable legs) at the west edge.
  for (const z of [-20.0, -16.0]) k.box(0.3, 5.0, 0.3, 'wood', -37.0, 0, z);
  k.trim(0.3, 3.0, 6.0, 'planks', -37.0, 5.0, -18.0);
  k.wallDecal(5.6, 2.6, 'store', -36.83, 5.2, -18.0, PI / 2, { uv: 'raw' });
}

/** The pool, the deck round it, the loungers, the pole sign. */
function centre(k: MapKit) {
  // Ground with the pool cut out, the pool's floor and its two ramps.
  k.groundWithHoles([-200, -200, 200, 200], 0, 3, 'sand', [[-7, -6, 7, 2]], { hide: ['ny'] });
  k.aabb(-4, PF - 1, -6, 4, PF, 2, 'pool');
  k.ramp(-7, PF, -6, -4, 0, 2, '-x', 'pool');
  k.ramp(4, PF, -6, 7, 0, 2, '+x', 'pool');
  k.wallDecal(14, -PF, 'pool', 0, PF, -5.99, 0, { seg: 10 });
  k.wallDecal(14, -PF, 'pool', 0, PF, 1.99, PI, { seg: 10 });
  // Deck, parking lot and the strip along the highway.
  // (Kept off the pool itself: a decal over the hole would float over it.)
  k.flatDecal(18, 2, 'concrete', 0, 0.015, -7);
  k.flatDecal(18, 2, 'concrete', 0, 0.015, 3);
  for (const x of [-8, 8]) k.flatDecal(2, 8, 'concrete', x, 0.015, -2);
  k.flatDecal(56, 6, 'asphalt', 0, 0.01, -12);
  for (const x of [-18.5, 18.5]) k.flatDecal(19, 12, 'asphalt', x, 0.01, -3);
  k.flatDecal(76, 6, 'dirt', 0, 0.012, 24.5);
  // Loungers, an umbrella, the ladder rails (trim).
  for (const x of [-5.5, -2.5, 2.5, 5.5]) k.box(0.7, 0.4, 1.8, 'fabric', x, 0, 3.6);
  k.box(0.7, 0.4, 1.8, 'fabricB', -8.2, 0, -7.2);
  k.cyl(0.05, 2.4, 6, 'iron', 8.2, 1.2, -7.4, { collide: false });
  k.trim(2.6, 0.12, 2.6, 'fabricB', 8.2, 2.4, -7.4);
  for (const x of [-3.4, 3.4]) k.trim(0.06, 1.0, 0.06, 'iron', x, 0, -6.1);
  // The pole sign: two posts, the board and the neon VACANCY box under it.
  for (const x of [-1.6, 1.6]) k.box(0.35, 9.0, 0.35, 'steel', x, 0, 5.0);
  k.trim(6.2, 2.8, 0.7, 'stuccoTeal', 0, 6.4, 5.0);
  k.wallDecal(6.0, 2.6, 'sign', 0, 6.5, 4.64, PI, { uv: 'raw' });
  k.wallDecal(6.0, 2.6, 'sign', 0, 6.5, 5.36, 0, { uv: 'raw' });
  k.trim(3.6, 0.9, 0.4, 'steel', 0, 5.2, 5.0);
  k.wallDecal(3.4, 0.8, 'neon', 0, 5.25, 4.79, PI, { uv: 'raw' });
  k.wallDecal(3.4, 0.8, 'neon', 0, 5.25, 5.21, 0, { uv: 'raw' });
  k.light(0, 5.6, 3.0, [1.6, 0.5, 0.6], 14, 'neon');
  k.glow(0, 5.65, 4.6, [1, 0.3, 0.35], 3.0, 'neon');
  // The broken-down camper between the diner and the trading post (door open, step).
  k.aabb(-1.3, 0.4, 12.0, 1.3, 3.1, 19.2, 'camper', { faceMats: { py: 'roof' } });
  k.trim(2.64, 0.35, 7.24, 'camperStripe', 0, 1.6, 15.6);
  k.wallDecal(4.0, 0.6, 'glass', -1.31, 2.0, 15.0, -PI / 2);
  k.wallDecal(4.0, 0.6, 'glass', 1.31, 2.0, 15.0, PI / 2);
  for (const z of [13.2, 17.6]) for (const x of [-1.32, 1.32]) k.cyl(0.42, 0.25, 10, 'rubber', x, 0.42, z, { axis: 'x', collide: false });
  k.box(0.6, 0.4, 2.2, 'iron', 0, 0, 10.8);
}

/** Boundary: cinder-block wall behind the motel, chain-link elsewhere. Clips above both. */
function boundary(k: MapKit) {
  k.aabb(-38.5, 0, -28.5, 38.5, 2.6, -27.7, 'block');
  k.clip(-38.5, 2.6, -28.5, 38.5, 14, -27.7, 'perimeter');
  const chain = (axis: 'x' | 'z', a0: number, a1: number, c: number) => {
    const len = a1 - a0;
    const mid = (a0 + a1) / 2;
    k.wallDecal(len, 2.4, 'chain', axis === 'x' ? mid : c, 0, axis === 'x' ? c : mid, axis === 'x' ? 0 : PI / 2);
    for (let a = a0; a <= a1 + 1e-6; a += len / Math.max(1, Math.round(len / 3))) k.box(0.1, 2.5, 0.1, 'steel', axis === 'x' ? a : c, 0, axis === 'x' ? c : a, { collide: false });
    if (axis === 'x') k.clip(a0, 0, c - 0.06, a1, 14, c + 0.06, 'perimeter');
    else k.clip(c - 0.06, 0, a0, c + 0.06, 14, a1, 'perimeter');
  };
  chain('x', -38, 38, 27.6);
  chain('z', -27.7, 27.6, -37.6);
  chain('z', -27.7, 27.6, 37.6);
}

/** Render-only desert: the highway, telegraph poles, mesas. */
function backdrop(k: MapKit) {
  k.flatDecal(400, 9, 'asphalt', 0, 0.02, 33.5);
  for (let x = -200; x <= 200; x += 6) k.flatDecal(2.2, 0.16, 'line', x, 0.03, 33.5, { seg: 1 });
  for (let x = -150; x <= 150; x += 22) {
    k.cyl(0.16, 8, 6, 'wood', x, 4, 40, { collide: false });
    k.trim(2.2, 0.14, 0.14, 'wood', x, 7.4, 40);
  }
  k.backdropRing('mesasFar', 190, 9, 160, 55, -3, 0.4);
  k.backdropRing('mesas', 135, 11, 100, 32, -2);
}

const P = (id: string, x: number, y: number, z: number, radius: number, team?: 0 | 1): ObjectivePoint => (team === undefined ? { id, x, y, z, radius } : { id, x, y, z, radius, team });

export function buildVacancy(): MapData {
  const k = new MapKit();
  centre(k);
  k.perimeter(VACANCY_BOUNDS, 14);
  boundary(k);
  for (const xf of ['id', 'mirrorX'] as const) {
    k.with(xf, () => {
      motelHalf(k);
      southBuilding(k, xf === 'id' ? 'diner' : 'store');
      sideHalf(k);
    });
  }
  backdrop(k);

  const E = -PI / 2;
  const west: [number, number][] = [[-34.0, -22.0], [-31.0, -16.0], [-35.0, -10.5], [-31.5, -4.0], [-35.0, 4.0], [-31.0, 9.5], [-34.5, 17.0], [-31.0, 23.0]];
  const team0: SpawnPoint[] = west.map(([x, z]) => ({ x, y: 0, z, yaw: E }));
  const team1: SpawnPoint[] = k.withValue('mirrorX', () => west.map(([x, z]) => k.spawn(x, 0, z, E)));
  const ffaWest: [number, number, number][] = [[-11.0, 0, -22.0], [-17.0, F2, -21.0], [-5.0, F2, -22.0], [-12.0, F2, -16.0], [-14.0, 0, -26.3], [-22.0, 0, -9.0], [-3.0, PF, -2.0], [-15.5, 0, 14.4], [-20.0, ROOF, 13.0], [-6.0, 0, 18.0]];
  const ffa: SpawnPoint[] = [
    ...ffaWest.map(([x, y, z]) => ({ x, y, z, yaw: yawTo(x, z, 0, -4) })),
    ...k.withValue('mirrorX', () => ffaWest.map(([x, y, z]) => k.spawn(x, y, z, yawTo(x, z, 0, -4)))),
  ];

  // Domination: A in the west lot by the gas island, B in the pool, C in the east lot.
  const dom = [P('A', -27.0, 0, -4.0, 3), P('B', 0, PF, -2.0, 3), P('C', 27.0, 0, -4.0, 3)];
  // S&D: team 1 holds the east half: A in the east upstairs room (U2), B in the trading post.
  const sd = [P('A', 11.0, F2, -21.5, 1.6, 1), P('B', 16.5, 0, 14.0, 1.6, 1)];
  const hq = [
    P('hq1', 0, 0, -21.0, 2.5),
    P('hq2', -11.0, F2, -21.5, 2.5),
    P('hq3', 11.0, F2, -21.5, 2.5),
    P('hq4', -15.5, 0, 14.4, 3),
    P('hq5', 15.5, 0, 14.4, 3),
    P('hq6', 0, 0, 23.5, 3),
    P('hq7', -12.0, 0, -8.0, 3),
    P('hq8', 12.0, 0, -8.0, 3),
    P('hq9', 0, 0, -26.3, 1.8),
  ];

  return {
    id: 'vacancy',
    name: 'Vacancy',
    bounds: VACANCY_BOUNDS,
    materials: MATERIALS,
    brushes: k.brushes,
    decals: k.decals,
    props: k.props,
    lights: k.lights,
    spawns: { teams: [team0, team1], ffa },
    objectives: { dom, sd, hq },
    modeSpawns: { sd: { attackers: team0, defenders: team1 } },
    times: [
      { id: 'dusk', name: 'Desert Dusk', clock: '19:25', sky: 'vc_skyDusk', unlit: [1, 0.88, 0.8], skyRot: 0, sunDir: unitVec(-0.9, 0.28, 0.2), sun: [1.25, 0.7, 0.42], amb: [0.36, 0.3, 0.38], fog: [0.8, 0.52, 0.42], fogNear: 40, fogFar: 180, lights: { walk: 1, room: 0.8, neon: 1 }, glow: 1 },
      { id: 'noon', name: 'High Noon', clock: '12:40', sky: 'vc_skyNoon', unlit: [1, 1, 0.95], skyRot: 0, sunDir: unitVec(0.3, 0.9, 0.3), sun: [1.3, 1.18, 0.98], amb: [0.58, 0.56, 0.58], fog: [0.88, 0.8, 0.7], fogNear: 50, fogFar: 200, lights: { room: 0.3 }, glow: 0 },
    ],
    defaultTime: 'dusk',
    hotspots: [
      { x: 0, y: PF, z: -2 },
      { x: 0, y: 0, z: -21 },
      { x: 0, y: F2, z: -21 },
      { x: -11, y: F2, z: -21.5 },
      { x: 11, y: F2, z: -21.5 },
      { x: -10, y: F2, z: -16 },
      { x: 10, y: F2, z: -16 },
      { x: -15.5, y: 0, z: 14.4 },
      { x: 15.5, y: 0, z: 14.4 },
      { x: -17, y: ROOF, z: 15 },
      { x: 17, y: ROOF, z: 15 },
      { x: 0, y: 0, z: 23.5 },
      { x: -8, y: 0, z: -26.3 },
      { x: 8, y: 0, z: -26.3 },
      { x: -20, y: 0, z: -6 },
      { x: 20, y: 0, z: -6 },
    ],
  };
}
