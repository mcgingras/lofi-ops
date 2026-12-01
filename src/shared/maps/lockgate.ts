/**
 * Lockgate (original map): a small 6v6 arena round a drained canal lock in an old brick dockside.
 * See docs/maps/lockgate-reference.md for the lanes and callouts.
 *
 * The canal runs north-south through the middle, 8 m wide and 2.5 m deep, its water let out. The
 * lock gate across the middle is the only crossing at quay level in the centre; footbridges cross
 * north and south of it. Steps in the canal walls lead down into each chamber, so the canal is a
 * sunken lane of its own. Each bank has a two-storey brick warehouse (loading doors to the quay,
 * a hoist door upstairs) and a yard with containers and the lock-keeper's hut, whose flat roof
 * is reached by outside steps.
 *
 * The map is point-symmetric: the west bank is written once and turned half round the centre
 * (MapKit 'rot180') for the east bank. Team 0 spawns on the west bank, team 1 on the east.
 *
 * Metres, +x east, +z south, yaw 0 faces north (-z). Lock gate centre (0, 0).
 *   canal          x -4 .. 4, floor y -2.5, gate z -0.7 .. 0.7, bridges z -13 .. -11 and 11 .. 13
 *   west warehouse x -22 .. -9, z -20 .. -6, upper floor 3.6
 *   west hut       x -15 .. -9.5, z 13 .. 18.5, roof 2.7
 *   play area      x -32 .. 32, z -24 .. 24
 */
import { MapKit, yawTo, type Hole } from './bo-kit';
import { unitVec, type MapData, type MaterialDef, type ObjectivePoint, type SpawnPoint } from './types';

const PI = Math.PI;
const T = 0.3;
/** Warehouse upper floor, slab underside, eaves. */
const F2 = 3.6;
const SLAB = 3.35;
const EAVE = 7.0;
/** Canal floor. */
const CF = -2.5;
/** Lock-keeper's hut roof. */
const HUT = 2.7;

export const LOCKGATE_BOUNDS = { min: { x: -32, y: -6, z: -24 }, max: { x: 32, y: 24, z: 24 } };

const MATERIALS: Record<string, MaterialDef> = {
  cobble: { texture: 'lk_cobble', uvMul: [1 / 3, 1 / 3] },
  grass: { texture: 'nt_grass', tint: 0x98b878, uvMul: [1 / 4, 1 / 4] },
  mud: { texture: 'lk_mud', uvMul: [1 / 4, 1 / 4] },
  quay: { texture: 'lk_stone', uvMul: [1 / 2, 1 / 2] },
  brick: { texture: 'lk_brick', uvMul: [1 / 2.4, 1 / 2.4] },
  brickDark: { texture: 'lk_brick', tint: 0x9a8a84, uvMul: [1 / 2.4, 1 / 2.4] },
  plaster: { texture: 'nt_plaster', tint: 0xd8d2c4, uvMul: [1 / 3, 1 / 3] },
  floor: { texture: 'bo_planks', tint: 0xc8b8a0, uvMul: [1 / 2, 1 / 2] },
  concrete: { texture: 'bo_concrete', uvMul: [1 / 3, 1 / 3] },
  roof: { texture: 'nt_roof', tint: 0x6a6a72, uvMul: [1 / 3, 1 / 3] },
  slate: { texture: 'nt_roof', tint: 0x50545e, uvMul: [1 / 2, 1 / 2] },
  wood: { texture: 'bo_wood', uvMul: [1 / 1.2, 1 / 1.2] },
  gate: { texture: 'bo_wood', tint: 0xd8c0a0, uvMul: [1 / 1.5, 1 / 1.5] },
  beam: { texture: 'bo_wood', tint: 0xf0e0c0, uvMul: [1 / 1.2, 1 / 1.2] },
  steel: { texture: 'steel' },
  iron: { texture: 'steel', tint: 0x50606a },
  rust: { texture: 'lk_rust', uvMul: [1 / 2, 1 / 2] },
  container: { texture: 'container1', uvMul: [1 / 6.1, 1 / 2.6] },
  containerB: { texture: 'container3', uvMul: [1 / 6.1, 1 / 2.6] },
  crate: { texture: 'crate', uvMul: [1 / 1.2, 1 / 1.2] },
  barrel: { texture: 'barrel', tint: 0x7a8a6a, uvMul: [2, 1] },
  hazard: { texture: 'hazard', uvMul: [1 / 0.6, 1 / 0.6] },
  glass: { texture: 'bo_glass' },
  sacks: { texture: 'bo_sandbag', tint: 0xd8ccb0 },
  boat: { texture: 'bo_carpaint', tint: 0x4a7a5a },
  boatTrim: { texture: 'bo_carpaint', tint: 0xb8402f },
  sign: { texture: 'lk_sign', emissive: 0.2 },
  chain: { texture: 'fence', side: 'double' },
  lamp: { texture: 'lamp', emissive: 1 },
  skyline: { texture: 'lk_skyline', side: 'double', fog: false, tint: 0xb8b8c4 },
  skylineFar: { texture: 'lk_skyline', side: 'double', fog: false, tint: 0x9a9eb0 },
  clip: { texture: 'none' },
};

/** Doorways are 1.3 m: the bots' 0.5 m nav grid needs about 1.22 m to always fit a cell through. */
const door = (a: number, w = 1.3): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0: 0, y1: 2.3 });
const win = (a0: number, a1: number, up = false): Hole => (up ? { a0, a1, y0: F2 + 0.9, y1: F2 + 2.3 } : { a0, a1, y0: 1.0, y1: 2.3 });

/** The west warehouse (x -22 .. -9, z -20 .. -6): two storeys, stairs along the north wall. */
function warehouse(k: MapKit) {
  const x0 = -22;
  const x1 = -9;
  const z0 = -20;
  const z1 = -6;
  const xc = (x0 + x1) / 2;
  const zc = (z0 + z1) / 2;
  const storeys = (axis: 'x' | 'z', a0: number, a1: number, c: number, holes: Hole[], face: 'px' | 'nx' | 'pz' | 'nz') => {
    const o = { faceMats: { [face]: 'plaster' } };
    k.wall(axis, a0, a1, c, 0, SLAB, T, 'brick', holes.filter((h) => h.y1 <= SLAB + 0.01), o);
    k.wall(axis, a0, a1, c, SLAB, EAVE - SLAB, T, 'brick', holes.filter((h) => h.y0 >= SLAB).map((h) => ({ ...h, y0: h.y0 - SLAB, y1: h.y1 - SLAB })), o);
  };
  // East (canal side): the big loading door, a window; upstairs the hoist door and two windows.
  storeys('z', z0, z1, x1 - T / 2, [{ a0: -15.5, a1: -11.5, y0: 0, y1: 3.0 }, win(-9.0, -7.4), { a0: -14.5, a1: -12.5, y0: F2, y1: F2 + 2.4 }, win(-18.6, -16.8, true), win(-9.4, -7.6, true)], 'nx');
  // West (spawn side): a door and a window; two windows upstairs.
  storeys('z', z0, z1, x0 + T / 2, [door(-8.6), win(-17.0, -15.2), win(-17.0, -15.2, true), win(-11.2, -9.4, true)], 'px');
  // North (the alley): two windows each floor.
  storeys('x', x0 + T, x1 - T, z0 + T / 2, [win(-17.8, -16.2), win(-12.8, -11.2), win(-17.8, -16.2, true), win(-12.8, -11.2, true)], 'pz');
  // South (the yard): a door and a window; two windows upstairs.
  storeys('x', x0 + T, x1 - T, z1 - T / 2, [door(-18.2), win(-13.0, -11.2), win(-19.4, -17.6, true), win(-13.0, -11.2, true), win(-11.0, -10.0)], 'nz');
  // Brick piers at the corners and a string course between the floors.
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]] as const) k.trim(0.5, EAVE, 0.5, 'brickDark', x + (x === x0 ? 0.1 : -0.1), 0, z + (z === z0 ? 0.1 : -0.1));
  k.trim(x1 - x0 + 0.2, 0.25, z1 - z0 + 0.2, 'brickDark', xc, SLAB, zc, { hide: ['py', 'ny'] });

  // Floors: concrete downstairs.
  k.flatDecal(x1 - x0 - 0.7, z1 - z0 - 0.7, 'concrete', xc, 0.03, zc);

  // Stairs along the north wall, rising west from the loading floor to the upper floor.
  const sz0 = z0 + T;
  const sz1 = sz0 + 1.25;
  k.stairs(-19, 0, sz0, -12, F2, sz1, '-x', 'wood', 16);
  k.aabb(-19, 0, sz1, -12, 1.2, sz1 + 0.1, 'wood');
  // Upper floor slab, the stairwell left open; railings round the well.
  const slab = { faceMats: { py: 'floor', ny: 'plaster' } };
  k.aabb(x0 + T, SLAB, sz1, x1 - T, F2, z1 - T, 'plaster', slab);
  k.aabb(x0 + T, SLAB, sz0, -19, F2, sz1, 'plaster', slab);
  k.aabb(-12, SLAB, sz0, x1 - T, F2, sz1, 'plaster', slab);
  const rail = { bullets: false, sight: false } as const;
  k.aabb(-19, F2, sz1, -12, F2 + 1.0, sz1 + 0.08, 'iron', rail);
  k.aabb(-12.08, F2, sz0, -12, F2 + 1.0, sz1 + 0.08, 'iron', rail);
  // Ceiling and the pitched slate roof (ridge along x).
  k.aabb(x0 + T, EAVE - 0.12, z0 + T, x1 - T, EAVE, z1 - T, 'plaster', { hide: ['py'] });
  k.ramp(x0 - 0.4, EAVE, z0 - 0.4, x1 + 0.4, EAVE + 2.6, zc, '+z', 'slate');
  k.ramp(x0 - 0.4, EAVE, zc, x1 + 0.4, EAVE + 2.6, z1 + 0.4, '-z', 'slate');
  // Gable-end fill (render only) and the painted sign over the loading door.
  k.wallDecal(4.6, 0.5, 'sign', x1 + 0.03, 3.05, -13.5, PI / 2, { uv: 'raw' });

  // Hoist: a beam out over the quay above the upper door, a pulley block and a chain.
  k.trim(2.2, 0.3, 0.3, 'beam', x1 + 1.0, EAVE - 0.6, -13.5);
  k.trim(0.4, 0.5, 0.3, 'iron', x1 + 1.8, EAVE - 1.1, -13.5);
  k.trim(0.06, 1.4, 0.06, 'iron', x1 + 1.8, EAVE - 2.5, -13.5);

  // Ground floor cover: crate stacks, pallets of sacks, a cart by the loading door.
  k.box(1.2, 1.2, 1.2, 'crate', -16.4, 0, -14.2, { uv: 'raw' });
  k.box(1.2, 1.2, 1.2, 'crate', -16.4, 0, -13.0, { uv: 'raw' });
  k.box(1.1, 1.1, 1.1, 'crate', -16.4, 1.2, -13.6, { uv: 'raw', collide: false });
  k.box(2.4, 1.0, 1.2, 'sacks', -20.2, 0, -12.5, { sight: false });
  k.box(1.2, 1.0, 2.4, 'sacks', -13.2, 0, -8.0, { sight: false });
  k.box(1.6, 0.9, 1.0, 'rust', -10.8, 0, -17.2);
  k.cyl(0.32, 0.95, 8, 'barrel', -20.8, 0.48, -7.2);
  k.cyl(0.32, 0.95, 8, 'barrel', -20.1, 0.48, -7.4);
  // Upstairs: crates and a long workbench; the hoist door has a low bar across it.
  k.box(1.2, 1.2, 1.2, 'crate', -16.0, F2, -10.0, { uv: 'raw' });
  k.box(1.2, 1.2, 1.2, 'crate', -17.2, F2, -10.0, { uv: 'raw' });
  k.box(1.2, 1.2, 2.4, 'crate', -11.4, F2, -9.2, { uv: 'raw' });
  k.box(3.0, 0.9, 0.8, 'wood', -19.4, F2, -15.6);
  k.box(1.0, 1.0, 1.0, 'sacks', -12.0, F2, -16.0, { sight: false });
  k.trim(0.1, 0.1, 2.0, 'iron', x1 - 0.1, F2 + 1.0, -13.5);

  // Lights: hanging lamps on both floors.
  k.light(xc, 2.9, zc, [1.3, 1.1, 0.75], 9, 'lamp');
  k.light(xc, F2 + 3.0, zc, [1.3, 1.1, 0.75], 9, 'lamp');
  k.trim(0.3, 0.2, 0.3, 'lamp', xc, 3.05, zc);
  k.trim(0.3, 0.2, 0.3, 'lamp', xc, EAVE - 0.35, zc);
}

/** The lock-keeper's hut (x -15 .. -9.5, z 13 .. 18.5): one room, flat roof reached by outside steps. */
function hut(k: MapKit) {
  const x0 = -15;
  const x1 = -9.5;
  const z0 = 13;
  const z1 = 18.5;
  const t = 0.25;
  k.wall('x', x0, x1, z0 + t / 2, 0, HUT - 0.2, t, 'brick', [door(-11.6)], { faceMats: { pz: 'plaster' } });
  k.wall('x', x0, x1, z1 - t / 2, 0, HUT - 0.2, t, 'brick', [win(-13.6, -12.2)], { faceMats: { nz: 'plaster' } });
  k.wall('z', z0 + t, z1 - t, x0 + t / 2, 0, HUT - 0.2, t, 'brick', [], { faceMats: { px: 'plaster' } });
  k.wall('z', z0 + t, z1 - t, x1 - t / 2, 0, HUT - 0.2, t, 'brick', [win(14.4, 16.2), door(17.4)], { faceMats: { nx: 'plaster' } });
  // Flat roof; render-only chimney.
  k.aabb(x0 - 0.15, HUT - 0.2, z0 - 0.15, x1 + 0.15, HUT, z1 + 0.15, 'plaster', { faceMats: { py: 'roof' } });
  k.trim(0.6, 1.2, 0.6, 'brickDark', x0 + 0.6, HUT, z1 - 0.6);
  k.flatDecal(x1 - x0 - 0.5, z1 - z0 - 0.5, 'floor', (x0 + x1) / 2, 0.03, (z0 + z1) / 2);
  // Inside: the gate control desk and a locker.
  k.box(2.2, 0.9, 0.8, 'wood', -12.4, 0, 17.6);
  k.box(0.6, 1.9, 0.6, 'iron', -14.4, 0, 13.7);
  k.light(-12.2, 2.3, 15.8, [1.3, 1.1, 0.8], 6, 'lamp');
  // Wooden steps up the west wall to the roof (rising south), a handrail post at the top.
  k.stairs(-16.4, 0, 12.4, -15.15, HUT, 18.0, '+z', 'wood', 12);
  k.trim(0.08, 1.0, 0.08, 'wood', -16.42, HUT, 18.0);
  k.box(1.2, 1.2, 1.2, 'crate', -17.6, 0, 17.6, { uv: 'raw' });
}

/** The west bank: quay, warehouse, yard, hut, containers, steps into the canal, bridges. */
function westBank(k: MapKit) {
  warehouse(k);
  hut(k);

  // Ground surfaces: cobbled quay along the canal, cobbles round the warehouse, grass in the yard.
  k.flatDecal(4.6, 48, 'quay', -6.3, 0.012, 0);
  k.flatDecal(10, 18, 'grass', -26.5, 0.01, 12.5);
  // Quay edge coping and iron bollards.
  k.aabb(-4.5, 0, -24, -4.0, 0.15, 24, 'quay', { players: false });
  for (const z of [-18, -7, 6, 17]) k.cyl(0.22, 0.6, 8, 'iron', -5.0, 0.3, z);

  // Steps down the canal wall into the south chamber (top at z 4) and the north chamber (top at z -16.5).
  k.stairs(-4.0, CF, 4.0, -2.8, 0, 9.5, '-z', 'quay', 12);
  k.stairs(-4.0, CF, -22.0, -2.8, 0, -16.5, '+z', 'quay', 12);
  // Railing posts at the head of each flight (trim).
  for (const z of [3.8, -16.3]) k.trim(0.08, 1.0, 0.08, 'iron', -4.1, 0, z);

  // Containers in the yard: one along z (blue), one along x (rust red), crates and barrels.
  k.box(2.44, 2.6, 6.06, 'containerB', -22.0, 0, 6.0);
  k.box(6.06, 2.6, 2.44, 'container', -16.0, 0, 1.8);
  k.box(1.2, 1.2, 1.2, 'crate', -19.6, 0, 9.8, { uv: 'raw' });
  k.box(1.2, 1.2, 1.2, 'crate', -26.0, 0, -2.0, { uv: 'raw' });
  k.box(1.0, 0.95, 1.0, 'crate', -26.0, 1.2, -2.0, { uv: 'raw', collide: false });
  for (const [x, z] of [[-8.0, 3.2], [-7.4, 3.6], [-8.2, 20.4]] as const) k.cyl(0.32, 0.95, 8, 'barrel', x, 0.48, z);
  // A low sandbag-and-pallet barricade on the quay south of the gate (cover facing the canal).
  k.box(0.8, 1.0, 2.6, 'sacks', -6.6, 0, 7.4, { sight: false });
  // The lock gate's balance beam on the west quay (north leaf) and its pivot post.
  k.box(5.0, 0.6, 0.6, 'gate', -7.0, 0.9, -1.2);
  k.box(0.7, 0.9, 0.7, 'iron', -4.9, 0, -1.2);
  k.box(0.5, 0.9, 0.5, 'gate', -9.2, 0, -1.2, { collide: false });

  // Footbridge across the canal (north): deck at quay level, iron rails, posts.
  k.aabb(-4.0, -0.3, -13, 4.0, 0, -11, 'iron', { faceMats: { py: 'floor' } });
  for (const z of [-13, -11.08]) k.aabb(-4.0, 0, z, 4.0, 1.0, z + 0.08, 'iron', { bullets: false, sight: false });

  // Lamp posts along the quay.
  for (const z of [-21, 10]) {
    k.box(0.16, 4.2, 0.16, 'iron', -5.4, 0, z);
    k.trim(0.8, 0.1, 0.12, 'iron', -5.1, 4.1, z);
    k.trim(0.35, 0.3, 0.35, 'lamp', -4.8, 3.8, z);
    k.light(-4.8, 3.7, z, [1.6, 1.25, 0.7], 12, 'street');
    k.glow(-4.8, 3.95, z, [0.9, 0.7, 0.35], 2.2, 'street');
  }
  // A lit doorway lamp on the warehouse west door (the spawn side).
  k.trim(0.25, 0.25, 0.2, 'lamp', -22.3, 2.6, -8.6);
  k.light(-22.8, 2.6, -8.6, [1.5, 1.2, 0.8], 7, 'street');

  // A wooden shed against the west wall in the spawn yard.
  k.box(3.0, 2.2, 2.2, 'gate', -29.6, 0, 20.0);
  k.trim(3.4, 0.12, 2.6, 'roof', -29.6, 2.2, 20.0);
}

/** The boundary: brick walls round the outline, an iron grille across each end of the canal. */
function boundary(k: MapKit) {
  const wallH = 3.2;
  const tall = (x0: number, z0: number, x1: number, z1: number) => {
    k.aabb(x0, 0, z0, x1, wallH, z1, 'brickDark');
    k.clip(x0, wallH, z0, x1, 14, z1, 'perimeter');
  };
  // North and south walls (both banks), west and east walls.
  tall(-32.5, -24.5, -4.0, -23.7);
  tall(4.0, -24.5, 32.5, -23.7);
  tall(-32.5, 23.7, -4.0, 24.5);
  tall(4.0, 23.7, 32.5, 24.5);
  tall(-32.5, -24.5, -31.7, 24.5);
  tall(31.7, -24.5, 32.5, 24.5);
  // Coping stones along the wall tops (trim).
  for (const z of [-24.1, 24.1]) for (const x of [-18.25, 18.25]) k.trim(28.6, 0.15, 1.0, 'quay', x, wallH, z);
  // Grilles across the canal ends: players stop, bullets and sight pass.
  for (const z of [-23.8, 23.8]) {
    k.wallDecal(8, 3.0, 'chain', 0, CF, z, 0);
    for (let x = -4; x <= 4; x += 2) k.box(0.12, 3.0, 0.12, 'iron', x, CF, z, { collide: false });
    k.clip(-4, CF, z - 0.1, 4, 14, z + 0.1, 'perimeter');
  }
}

/** The canal: floor, walls (the ground slab's sides), the lock gate, sunken barges. */
function canal(k: MapKit) {
  // Ground with the canal cut out of it, out to the horizon; the canal floor below.
  k.groundWithHoles([-160, -160, 160, 160], 0, 4, 'cobble', [[-4, -170, 4, 170]], { hide: ['ny'] });
  k.aabb(-4, CF - 1, -160, 4, CF, 160, 'mud', { hide: ['ny', 'nx', 'px'] });
  // Stone facing on the canal walls (render only, stops nothing the slab doesn't).
  k.wallDecal(48, -CF, 'quay', -3.99, CF, 0, PI / 2, { seg: 12 });
  k.wallDecal(48, -CF, 'quay', 3.99, CF, 0, -PI / 2, { seg: 12 });
  // The lock gate: two wooden leaves meeting in the middle, walkable along the top, rails both sides.
  k.aabb(-4, CF, -0.7, 4, 0, 0.7, 'gate', { faceMats: { py: 'floor' } });
  for (const z of [-0.7, 0.62]) k.aabb(-4, 0, z, 4, 1.0, z + 0.08, 'iron', { bullets: false, sight: false });
  k.trim(0.3, 2.3, 1.5, 'gate', 0, CF, 0);
  // Mitre-sill stones at the foot of the gate (low cover in the canal).
  for (const s of [-1, 1]) k.box(8, 0.5, 0.6, 'quay', 0, CF, s * 1.0);
  // Sunken narrowboats: south chamber (west-built) and north chamber (its rot180 twin).
  for (const xf of ['id', 'rot180'] as const) {
    k.with(xf, () => {
      k.aabb(-1.6, CF, 15.0, 1.6, CF + 1.2, 21.5, 'boat', { faceMats: { py: 'floor' } });
      k.aabb(-1.0, CF + 1.2, 16.0, 1.0, CF + 2.2, 19.0, 'boatTrim', { faceMats: { py: 'roof' } });
      k.trim(3.3, 0.12, 6.6, 'boatTrim', 0, CF + 1.1, 18.25);
    });
  }
  // Puddles in the mud.
  for (const [x, z, w, d] of [[-1.5, 6, 2.4, 1.6], [2.0, -8, 2.0, 2.6], [0.5, 10, 1.5, 1.2]] as const) k.flatDecal(w, d, 'iron', x, CF + 0.02, z);
}

/** Render-only surroundings: the dockside town beyond the walls and a skyline. */
function backdrop(k: MapKit) {
  const block = (x0: number, z0: number, x1: number, z1: number, h: number, mat: string) => {
    k.aabb(x0, 0, z0, x1, h, z1, mat, { collide: false });
    k.aabb(x0 - 0.3, h, z0 - 0.3, x1 + 0.3, h + 0.5, z1 + 0.3, 'slate', { collide: false });
  };
  block(-50, -44, -30, -28, 11, 'brick');
  block(-26, -40, -8, -28, 8, 'brickDark');
  block(10, -44, 34, -29, 13, 'brick');
  block(36, -30, 50, -6, 9, 'brickDark');
  block(-50, 6, -36, 30, 10, 'brick');
  block(8, 29, 30, 44, 9, 'brickDark');
  block(-30, 29, -10, 42, 12, 'brick');
  block(36, 8, 52, 34, 7, 'brick');
  // A chimney stack and a gasholder frame to the north-east.
  k.cyl(1.6, 30, 10, 'brickDark', 44, 15, -40, { collide: false });
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * PI * 2;
    k.trim(0.5, 18, 0.5, 'iron', -60 + Math.cos(t) * 12, 0, -55 + Math.sin(t) * 12);
  }
  for (const y of [6, 12, 17.5]) for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * PI * 2;
    k.trim(9.4, 0.4, 0.4, 'iron', -60 + Math.cos(t) * 11.1, y - (i % 2) * 0.5, -55 + Math.sin(t) * 11.1, { ry: -t + PI / 2 });
  }
  k.backdropRing('skylineFar', 170, 10, 140, 50, -3, 0.2);
  k.backdropRing('skyline', 120, 12, 80, 30, -2);
}

const P = (id: string, x: number, y: number, z: number, radius: number, team?: 0 | 1): ObjectivePoint => (team === undefined ? { id, x, y, z, radius } : { id, x, y, z, radius, team });

/** A spawn set on the west bank and its half-turned twin on the east bank. */
function pair(k: MapKit, pts: [number, number, number][], yaw: (x: number, z: number) => number): [SpawnPoint[], SpawnPoint[]] {
  const west = pts.map(([x, y, z]) => k.spawn(x, y, z, yaw(x, z)));
  const east = k.withValue('rot180', () => pts.map(([x, y, z]) => k.spawn(x, y, z, yaw(x, z))));
  return [west, east];
}

export function buildLockgate(): MapData {
  const k = new MapKit();
  canal(k);
  k.perimeter(LOCKGATE_BOUNDS, 14);
  boundary(k);
  westBank(k);
  k.with('rot180', () => westBank(k));
  backdrop(k);

  const E = -PI / 2;
  // Team spawns: the west yard and the alley behind the warehouse (team 0), turned for team 1.
  const [team0, team1] = pair(k, [[-29.5, 0, -18.0], [-27.0, 0, -14.0], [-29.5, 0, -10.0], [-26.5, 0, -4.5], [-29.5, 0, 1.0], [-28.0, 0, 7.0], [-29.5, 0, 13.0], [-26.5, 0, 16.5]], () => E);
  // FFA: both banks, both warehouse floors, the canal, the hut roof.
  const [ffaW, ffaE] = pair(k, [[-24.0, 0, -21.8], [-15.5, 0, -10.0], [-14.0, F2, -12.0], [-20.0, F2, -8.0], [-6.5, 0, -18.0], [-12.0, HUT, 16.0], [-24.5, 0, 12.0], [-1.5, CF, 8.0], [-6.5, 0, 14.5]], (x, z) => yawTo(x, z, 0, 0));
  const ffa = [...ffaW, ...ffaE];

  // Domination: A in the west yard between the containers, B on the lock gate, C (its twin) east.
  const dom = [P('A', -19.0, 0, 6.5, 3), P('B', 0, 0, 0, 3), P('C', 19.0, 0, -6.5, 3)];
  // S&D: team 1 (east bank) defends its warehouse loading floor (A) and its yard (B).
  const sd = [P('A', 13.5, 0, 12.0, 1.6, 1), P('B', 18.4, 0, -4.4, 1.6, 1)];
  const hq = [
    P('hq1', -15.5, 0, -12.0, 3),
    P('hq2', 15.5, 0, 12.0, 3),
    P('hq3', -15.0, F2, -10.5, 3),
    P('hq4', 15.0, F2, 10.5, 3),
    P('hq5', -24.0, 0, 12.0, 3),
    P('hq6', 24.0, 0, -12.0, 3),
    P('hq7', -7.0, 0, -20.0, 2.5),
    P('hq8', 7.0, 0, 20.0, 2.5),
  ];
  const attackers = team0;
  const defenders = team1;

  return {
    id: 'lockgate',
    name: 'Lockgate',
    bounds: LOCKGATE_BOUNDS,
    materials: MATERIALS,
    brushes: k.brushes,
    decals: k.decals,
    props: k.props,
    lights: k.lights,
    spawns: { teams: [team0, team1], ffa },
    objectives: { dom, sd, hq },
    modeSpawns: { sd: { attackers, defenders } },
    times: [
      { id: 'overcast', name: 'Overcast Morning', clock: '08:10', sky: 'lk_skyOvercast', unlit: [1, 1, 1], skyRot: 0, sunDir: unitVec(0.3, 0.85, -0.4), sun: [0.95, 0.95, 0.98], amb: [0.62, 0.64, 0.7], fog: [0.7, 0.72, 0.76], fogNear: 30, fogFar: 150, lights: { lamp: 0.5, street: 0 }, glow: 0 },
      { id: 'night', name: 'Night Shift', clock: '23:30', sky: 'lk_skyNight', unlit: [0.8, 0.85, 1], skyRot: 0, sunDir: unitVec(-0.4, 0.7, 0.5), sun: [0.32, 0.38, 0.55], amb: [0.2, 0.22, 0.3], fog: [0.12, 0.13, 0.18], fogNear: 25, fogFar: 120, lights: { lamp: 1, street: 1 }, glow: 1 },
    ],
    defaultTime: 'overcast',
    hotspots: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: -12 },
      { x: 0, y: 0, z: 12 },
      { x: -1.5, y: CF, z: 8 },
      { x: 1.5, y: CF, z: -8 },
      { x: -15.5, y: 0, z: -12 },
      { x: 15.5, y: 0, z: 12 },
      { x: -15.0, y: F2, z: -10.5 },
      { x: 15.0, y: F2, z: 10.5 },
      { x: -12.0, y: HUT, z: 16.0 },
      { x: 12.0, y: HUT, z: -16.0 },
      { x: -19.0, y: 0, z: 6.5 },
      { x: 19.0, y: 0, z: -6.5 },
      { x: -15.0, y: 0, z: -22.0 },
      { x: 15.0, y: 0, z: 22.0 },
    ],
  };
}
