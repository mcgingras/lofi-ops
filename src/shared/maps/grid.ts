/**
 * Grid (recreation of Black Ops 1's Grid, `mp_duga`: a snowy Soviet Duga-1 over-the-horizon radar
 * & electrical substation facility near Pripyat, Ukrainian SSR; owner: the grid map). Traced from
 * the 512 px BO1 Prima-style colour overhead (`Map_Grid_BO.png`), cross-checked against the BO1
 * minimap, bird's-eye overview and loading screen; see docs/maps/grid-reference.md.
 *
 * Coordinates are written in overhead pixels and converted with `px`/`pz` (0.25 m per pixel,
 * origin at overhead pixel (256, 248)). Metres, +x east, +z south (north is up on the overhead),
 * yaw 0 faces north (-z):
 *
 *   Duga-1 Array       towering steel lattice wall beyond the west perimeter with red beacons
 *   Transformer Grid   north-west substation compound (B1): twin banks of high-voltage transformers,
 *                      porcelain bushings, overhead steel gantries & power lines
 *   Pump House         L-shaped brick switchgear building (B1/B2) south of the transformers with
 *                      its tall exhaust stack
 *   North Control      main two-storey complex (B2/B3): single-storey West Science Lab (with the
 *                      wall clock by Domination A), North Substation Hall, and the two-storey East
 *                      Control Overlook with panoramic windows across Mid and an east drop balcony
 *   Main Road & Mid    snow-rutted east-west road (C1..C5) with the iconic Mid Box Truck (Dom B)
 *                      between the two main buildings and the angled ZiL-131 cargo truck to the east
 *   South Complex      main two-storey southern complex (C2..D3): West Shower & Locker Hall with
 *                      its covered porch, Central Courtyard Alcove with vent box, South Hall (with
 *                      the Soviet nuclear drop poster), and the East Two-Storey L-Office Overlook
 *   Boiler Shed        south-central generator shed & fuel tank (D2/D3)
 *   West Hangar Yard   barrel-vaulted concrete Soviet bunker facade with twin red stars, twin
 *                      horizontal white fuel tanks, two green UAZ-469 jeeps, and the SW Spawn Bay
 *                      (team 0 spawn)
 *   East Woods & Gate  snowy pine sniper field (A4..D5), Pripyat stone monument ("ПРИПЯТЬ", Dom C),
 *                      NE guard compound, East Woods guardhouse, angled white UAZ van, and the
 *                      East Checkpoint Gate (team 1 spawn)
 */
import type { Vec3 } from '../math';
import { MapKit, yawTo, type Hole } from './bo-kit';
import { unitVec, type Brush, type MapData, type MaterialDef, type ObjectivePoint, type SpawnPoint } from './types';

const PI = Math.PI;
type P2 = [number, number];
type BrushOpts = Partial<Omit<Brush, 'min' | 'max' | 'mat'>>;

/** Metres per pixel of the 512 px BO1 overhead the layout is traced from (4.0 px/m). */
export const GRID_SCALE = 0.25;
/** Overhead pixel x -> world x (metres). */
export const px = (x: number): number => Math.round((x - 256) * GRID_SCALE * 1000) / 1000;
/** Overhead pixel y -> world z (metres). */
export const pz = (y: number): number => Math.round((y - 248) * GRID_SCALE * 1000) / 1000;

/** Key elevations (metres). */
export const GRID_LEVELS = {
  ground: 0,
  /** Raised snowy East Woods & NE spawn hillside overlooking the complex. */
  eastHill: 1.0,
  /** Second floor of the North Control Building and South Office Building. */
  upper: 3.6,
  /** North Control Building roof (two-storey east wing). */
  northRoof: 7.4,
  /** South Office Building roof (two-storey east wing). */
  southRoof: 7.2,
  /** Single-storey industrial halls (North Lab, North Hall, South Shower Hall). */
  hallRoof: 4.4,
  /** Utility buildings (Pump House, Boiler Shed, Guardhouses). */
  shedRoof: 3.6,
} as const;
const L = GRID_LEVELS;
const T = 0.3;
const hillY = (x: number, z: number): number => (x >= 17.0 && z <= -11.0 ? L.eastHill : 0);

export const GRID_BOUNDS = { min: { x: -52, y: -4, z: -42 }, max: { x: 56, y: 36, z: 42 } };

/** Playable outline in 512 px BO1 overhead pixels (clockwise, north up). Every vertex is on an even pixel (0.5 m grid). */
export const GRID_OUTLINE_PX: P2[] = [
  [76, 112], [146, 112], [146, 124], [198, 124], [198, 100], [324, 100],
  [324, 92], [378, 92], [378, 104], [418, 104], [418, 216], [452, 216],
  [452, 230], [468, 230], [468, 266], [458, 266], [458, 280], [422, 280],
  [422, 268], [402, 268], [402, 356], [232, 356], [232, 388], [154, 388],
  [154, 346], [144, 346], [144, 400], [86, 400], [86, 346], [62, 346],
  [62, 314], [88, 314], [88, 174], [76, 174],
];

/** Playable outline in world metres (clockwise, north up). */
export const GRID_OUTLINE: P2[] = GRID_OUTLINE_PX.map(([x, y]) => [px(x), pz(y)]);

const MATERIALS: Record<string, MaterialDef> = {
  snow: { texture: 'sm_snow', uvMul: [1 / 4, 1 / 4] },
  snowDirty: { texture: 'sm_snowDirty', uvMul: [1 / 4, 1 / 4] },
  pave: { texture: 'sm_pave', tint: 0xe6eaef, uvMul: [1 / 4, 1 / 4] },
  road: { texture: 'gr_road', uvMul: [1 / 4, 1 / 4] },
  roofSnow: { texture: 'sm_snow', tint: 0xe2e7ee, uvMul: [1 / 4, 1 / 4] },
  roofSlate: { texture: 'gr_roofSlate', uvMul: [1 / 3.2, 1 / 3.2] },
  concrete: { texture: 'bo_concrete', tint: 0xb6babd, uvMul: [1 / 3, 1 / 3] },
  concreteDark: { texture: 'bo_concrete', tint: 0x868c92, uvMul: [1 / 3, 1 / 3] },
  brick: { texture: 'gr_brick', uvMul: [1 / 2.8, 1 / 2.8] },
  tanTile: { texture: 'gr_tanTile', uvMul: [1 / 2.6, 1 / 2.6] },
  pipeWall: { texture: 'gr_pipeWall', uvMul: [1 / 2.6, 1 / 2.6] },
  plaster: { texture: 'nt_plaster', tint: 0xcfc8b4, uvMul: [1 / 3, 1 / 3] },
  plasterGreen: { texture: 'nt_plaster', tint: 0x92a494, uvMul: [1 / 3, 1 / 3] },
  wainscot: { texture: 'gr_wainscot', uvMul: [1 / 3, 1 / 3.4] },
  woodPanel: { texture: 'gr_woodPanel', uvMul: [1 / 2.4, 1 / 2.4] },
  tile: { texture: 'nt_tile', tint: 0x96a498, uvMul: [1 / 2, 1 / 2] },
  floor: { texture: 'gr_floor', uvMul: [1 / 3, 1 / 3] },
  floorStriped: { texture: 'gr_floorStriped', uvMul: [1 / 3, 1 / 3] },
  floorTracks: { texture: 'gr_floorTracks', uvMul: [1 / 3.2, 1 / 3.2] },
  ceiling: { texture: 'bo_concrete', tint: 0x828482, uvMul: [1 / 3, 1 / 3] },
  transformer: { texture: 'gr_transformer', uvMul: [1 / 2, 1 / 2] },
  switchgear: { texture: 'gr_switchgear', uvMul: [1 / 2, 1 / 2] },
  mainframe: { texture: 'gr_mainframe', uvMul: [1 / 2.2, 1 / 2.4] },
  wallMap: { texture: 'gr_wallMap', emissive: 0.62 },
  exitSign: { texture: 'gr_exit', emissive: 0.85 },
  vending: { texture: 'gr_vending', emissive: 0.35 },
  blinds: { texture: 'gr_blinds' },
  bulletin: { texture: 'gr_bulletin' },
  greenDoor: { texture: 'gr_greenDoor' },
  dumpster: { texture: 'steel', tint: 0xb69a4a, uvMul: [1 / 2, 1 / 2] },
  razorWire: { texture: 'gr_razorWire', side: 'double', uvMul: [1 / 2.2, 1] },
  console: { texture: 'sm_console', uvMul: [1 / 2, 1 / 1] },
  screens: { texture: 'sm_screens', emissive: 0.55 },
  steel: { texture: 'steel', uvMul: [1 / 2, 1 / 2] },
  steelLight: { texture: 'steel', tint: 0xc8ced4, uvMul: [1 / 2, 1 / 2] },
  steelDark: { texture: 'steel', tint: 0x5c6268, uvMul: [1 / 2, 1 / 2] },
  tank: { texture: 'steel', tint: 0xd4d8dc, uvMul: [1 / 3, 1 / 3] },
  grate: { texture: 'sm_grate', uvMul: [1 / 1.6, 1 / 1.6] },
  rail: { texture: 'sm_rail', side: 'double', uvMul: [1 / 1.2, 1 / 1.1] },
  stairs: { texture: 'rust_stairs', tint: 0x9aa2aa, uvMul: [1 / 1.2, 1 / 1.2] },
  glass: { texture: 'bo_glass', tint: 0xaabcc8, emissive: 0.14 },
  wood: { texture: 'bo_wood', uvMul: [1 / 1.4, 1 / 1.4] },
  planks: { texture: 'bo_planks', tint: 0x9c968e, uvMul: [1 / 2.2, 1 / 2.2] },
  crate: { texture: 'crate', uvMul: [1 / 1.2, 1 / 1.2] },
  barrel: { texture: 'barrel', tint: 0x5c6c52, uvMul: [2, 1] },
  barrelRed: { texture: 'barrel', tint: 0x9e3428, uvMul: [2, 1] },
  hazard: { texture: 'hazard', uvMul: [1 / 1.2, 1 / 1.2] },
  sandbag: { texture: 'bo_sandbag', tint: 0xc8c8c2, uvMul: [1 / 1.6, 1 / 0.9] },
  containerGreen: { texture: 'container0', uvMul: [1 / 3, 1 / 2.5] },
  containerBlue: { texture: 'container2', uvMul: [1 / 3, 1 / 2.5] },
  truckOlive: { texture: 'bo_carpaint', tint: 0x566048 },
  truckCanvas: { texture: 'bo_sandbag', tint: 0x626a54, uvMul: [1 / 2.2, 1 / 1.8] },
  jeepGreen: { texture: 'bo_carpaint', tint: 0x5a684e },
  sedanGrey: { texture: 'bo_carpaint', tint: 0xbac0c4 },
  rubber: { texture: 'rubber', uvMul: [1 / 0.4, 1 / 0.4] },
  fence: { texture: 'fence', side: 'double', uvMul: [1 / 1.8, 1 / 1.8] },
  latticeGrey: { texture: 'sm_latticeGrey', side: 'double' },
  duga: { texture: 'gr_duga', side: 'double', fog: false },
  danger: { texture: 'gr_danger', emissive: 0.1 },
  star: { texture: 'gr_star', side: 'double' },
  pripyat: { texture: 'gr_pripyat' },
  poster: { texture: 'gr_poster' },
  clock: { texture: 'gr_clock', side: 'double' },
  pine: { texture: 'sm_pine', side: 'double' },
  mountains: { texture: 'sm_mountains', side: 'double', fog: false, tint: 0xd0d6de },
  mountainsFar: { texture: 'sm_mountains', side: 'double', fog: false, tint: 0xb0b8c4 },
  lamp: { texture: 'lamp', emissive: 1 },
  beacon: { texture: 'lamp', tint: 0xff3c2c, emissive: 1 },
  clip: { texture: 'none' },
};

// ---------------------------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------------------------

const door = (a: number, w = 2.0, h = 2.6, y0 = 0): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0, y1: y0 + h });
const win = (a0: number, a1: number, y0 = 1.0, y1 = 2.4): Hole => ({ a0, a1, y0, y1 });

function inside(poly: P2[], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i]!;
    const [xj, zj] = poly[j]!;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** True when `(x, z)` lies inside the traced BO1 Grid playable boundary. */
export function insideOutline(x: number, z: number): boolean {
  return inside(GRID_OUTLINE, x, z);
}

interface Cell {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  level: number;
}

/** Cells (size `cell`) where `want` holds, merged into rectangles of equal `level`. */
function raster(x0: number, z0: number, x1: number, z1: number, cell: number, want: (x: number, z: number) => boolean, level: (x: number, z: number) => number = () => 0): Cell[] {
  const nx = Math.round((x1 - x0) / cell);
  const nz = Math.round((z1 - z0) / cell);
  const rows: { a: number; b: number; level: number }[][] = [];
  for (let j = 0; j < nz; j++) {
    const z = z0 + (j + 0.5) * cell;
    const runs: { a: number; b: number; level: number }[] = [];
    let cur: { a: number; b: number; level: number } | null = null;
    for (let i = 0; i < nx; i++) {
      const x = x0 + (i + 0.5) * cell;
      if (!want(x, z)) {
        cur = null;
        continue;
      }
      const lv = level(x, z);
      if (cur && cur.level === lv) cur.b = i + 1;
      else runs.push((cur = { a: i, b: i + 1, level: lv }));
    }
    rows.push(runs);
  }
  const out: Cell[] = [];
  let open = new Map<string, { a: number; b: number; level: number; j0: number }>();
  for (let j = 0; j <= nz; j++) {
    const next = new Map<string, { a: number; b: number; level: number; j0: number }>();
    for (const r of rows[j] ?? []) {
      const key = `${r.a},${r.b},${r.level}`;
      const o = open.get(key);
      next.set(key, o ?? { ...r, j0: j });
      if (o) open.delete(key);
    }
    for (const o of open.values()) out.push({ x0: x0 + o.a * cell, z0: z0 + o.j0 * cell, x1: x0 + o.b * cell, z1: z0 + j * cell, level: o.level });
    open = next;
  }
  return out;
}

const hash = (x: number, z: number) => {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

interface RoomOpts {
  n?: Hole[] | null;
  s?: Hole[] | null;
  w?: Hole[] | null;
  e?: Hole[] | null;
  inner?: string;
  roof?: string | null;
  eave?: number;
  floor?: string;
  t?: number;
  y0?: number;
}

/** Rectangular room: N/S walls full width, W/E walls inset by `t` at closed ends (zero corner overlap). */
function room(k: MapKit, x0: number, z0: number, x1: number, z1: number, h: number, mat: string, o: RoomOpts = {}): void {
  const t = o.t ?? T;
  const y0 = o.y0 ?? 0;
  const za = o.n === null ? z0 : z0 + t;
  const zb = o.s === null ? z1 : z1 - t;
  const fm = (f: 'px' | 'nx' | 'pz' | 'nz'): BrushOpts => (o.inner ? { faceMats: { [f]: o.inner } } : {});
  if (o.n !== null) k.wall('x', x0, x1, z0 + t / 2, y0, h, t, mat, o.n ?? [], fm('pz'));
  if (o.s !== null) k.wall('x', x0, x1, z1 - t / 2, y0, h, t, mat, o.s ?? [], fm('nz'));
  if (o.w !== null) k.wall('z', za, zb, x0 + t / 2, y0, h, t, mat, o.w ?? [], fm('px'));
  if (o.e !== null) k.wall('z', za, zb, x1 - t / 2, y0, h, t, mat, o.e ?? [], fm('nx'));
  const e = o.eave ?? 0.15;
  if (o.roof !== null) k.aabb(x0 - e, y0 + h, z0 - e, x1 + e, y0 + h + 0.28, z1 + e, o.roof ?? 'roofSnow', { faceMats: { ny: 'ceiling' } });
  if (o.floor) k.flatDecal(x1 - x0 - 2 * t - 0.1, z1 - z0 - 2 * t - 0.1, o.floor, (x0 + x1) / 2, y0 + 0.02, (z0 + z1) / 2);
}

/** Steel railing along a straight line: alpha-cut rail card + optional waist-high player clip. */
function railing(k: MapKit, ax: number, az: number, bx: number, bz: number, y = 0, h = 1.05, clip = false): void {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.1) return;
  const ry = Math.atan2(-(bz - az), bx - ax);
  k.wallDecal(len, h, 'rail', (ax + bx) / 2, y, (az + bz) / 2, ry, { seg: Math.max(1, Math.round(len / 3)) });
  if (clip) k.aabb(Math.min(ax, bx) - 0.06, y, Math.min(az, bz) - 0.06, Math.max(ax, bx) + 0.06, y + h, Math.max(az, bz) + 0.06, 'clip', { noRender: true, players: true, bullets: false, sight: false, tag: 'rail' });
}

function crate(k: MapKit, x: number, z: number, s = 1.2, y = 0): void {
  k.box(s, s, s, 'crate', x, y, z, { uv: 'raw' });
}

function barrels(k: MapKit, pts: [number, number][], mat = 'barrel'): void {
  for (const [x, z] of pts) k.cyl(0.32, 0.92, 8, mat, x, 0.46, z);
}

function lampPost(k: MapKit, x: number, z: number, h = 5.2, addLight = true, y0 = 0): void {
  k.box(0.16, h, 0.16, 'steelDark', x, y0, z);
  k.trim(0.7, 0.12, 0.28, 'steelDark', x, y0 + h - 0.1, z);
  k.trim(0.45, 0.06, 0.2, 'lamp', x, y0 + h - 0.16, z);
  k.glow(x, y0 + h - 0.28, z, [1, 0.9, 0.72], 1.3, 'lamp');
  if (addLight) k.light(x, y0 + h - 0.45, z, [1.25, 1.12, 0.92], 12, 'lamp');
}

function ceilingLamp(k: MapKit, x: number, z: number, y: number, r = 9.5, addLight = true): void {
  k.trim(1.3, 0.06, 0.22, 'lamp', x, y - 0.08, z);
  if (addLight) k.light(x, y - 0.45, z, [1.12, 1.12, 1.0], r, 'lamp');
}

/** Snow-laden pine tree (crossed alpha cards + optional thin trunk clip). */
function pine(k: MapKit, x: number, z: number, h: number, y = 0, collide = false): void {
  const w = h * 0.52;
  const r = hash(x, z) * PI;
  k.wallDecal(w, h, 'pine', x, y, z, r, { uv: 'raw', seg: 1 });
  k.wallDecal(w, h, 'pine', x, y, z, r + PI / 2, { uv: 'raw', seg: 1 });
  if (collide) k.box(0.45, 2.2, 0.45, 'clip', x, y, z, { noRender: true });
}

/** Grey steel lattice pylon (four alpha-cut sides round a square section, render only). */
function pylon(k: MapKit, x: number, z: number, y0: number, h: number, w: number): void {
  for (const [dx, dz, ry] of [[0, -w / 2, 0], [0, w / 2, PI], [-w / 2, 0, PI / 2], [w / 2, 0, -PI / 2]] as const) {
    k.wallDecal(w, h, 'latticeGrey', x + dx, y0, z + dz, ry, { uv: 'raw', seg: 2 });
  }
  k.trim(w * 2.2, 0.25, 0.25, 'steelDark', x, y0 + h - 1.4, z);
  k.trim(w * 1.8, 0.22, 0.22, 'steelDark', x, y0 + h - 4.0, z);
}

// ---------------------------------------------------------------------------------------------
// Ground, roads, yards, and airtight perimeter
// ---------------------------------------------------------------------------------------------

function groundAndPerimeter(k: MapKit): void {
  // Single seamless snowy ground slab extending well beyond the perimeter fence (zero ground seams).
  k.aabb(-150, -2, -150, 150, 0, 150, 'snow', { hide: ['ny'] });

  // Raised East Woods & NE Spawn Hillside (y = 1.0 m, step_16_shot_1.png): flat plateau + wide smooth snow ramps down to Main Road & East Alley.
  k.aabb(17.0, 0, -44.0, 58.0, L.eastHill, -11.0, 'snow', { hide: ['ny'], faceMats: { pz: 'concreteDark' } });
  k.ramp(13.15, 0, -37.0, 17.0, L.eastHill, -11.0, '+x', 'snow', { hide: ['ny'] });
  k.aabb(13.15, 0, -11.0, 17.0, 1.25, -10.7, 'concreteDark', { faceMats: { py: 'roofSnow' } });
  k.ramp(17.0, 0, -11.0, 31.6, L.eastHill, -6.0, '-z', 'snow', { hide: ['ny'], faceMats: { nx: 'concreteDark', px: 'concreteDark' } });
  k.ramp(38.2, 0, -11.0, 40.5, L.eastHill, -6.0, '-z', 'snow', { hide: ['ny'], faceMats: { nx: 'concreteDark', px: 'concreteDark' } });

  // Surface decals (non-overlapping): Main Road east-west, paved courtyards, trampled snow yards.
  const road = (x0: number, z0: number, x1: number, z1: number) =>
    k.flatDecal(x1 - x0, z1 - z0, 'road', (x0 + x1) / 2, 0.012, (z0 + z1) / 2, { seg: Math.max(2, Math.round((x1 - x0) / 4)) });
  const pave = (x0: number, z0: number, x1: number, z1: number) =>
    k.flatDecal(x1 - x0, z1 - z0, 'pave', (x0 + x1) / 2, 0.012, (z0 + z1) / 2, { seg: Math.max(2, Math.round(Math.max(x1 - x0, z1 - z0) / 4)) });
  const dirtSnow = (x0: number, z0: number, x1: number, z1: number) =>
    k.flatDecal(x1 - x0, z1 - z0, 'snowDirty', (x0 + x1) / 2, 0.011, (z0 + z1) / 2, { seg: Math.max(2, Math.round(Math.max(x1 - x0, z1 - z0) / 4)) });

  // Main east-west road (C1..C5).
  road(-41.5, -2.6, 52.5, 2.2);
  // NW Transformer yard pad.
  pave(-44.5, -33.5, -28.0, -19.0);
  // West Alley (between Pump House / Transformers and North Lab).
  dirtSnow(-27.4, -30.5, -23.2, -3.0);
  // West-Center apron south of Lab / Pump House.
  pave(-22.8, -10.8, -8.2, -2.8);
  // Mid Courtyard Alcove (between South Building wings).
  pave(-9.8, 2.4, 5.4, 11.3);
  // East-Center Alley between North Control and East Retaining Wall.
  pave(7.7, -36.5, 12.8, -2.8);
  // SW Hangar Yard & SW Spawn Bay driveway.
  dirtSnow(-41.5, 2.4, -20.2, 23.0);
  pave(-37.2, 24.8, -33.2, 37.5);
  // South-Central Yard around Boiler Shed.
  dirtSnow(-25.0, 24.8, -6.5, 34.5);
  // East Woods trampled snow trails (split cleanly between elevated plateau and road-level shoulder).
  k.flatDecal(21.5, 22.0, 'snowDirty', 28.75, L.eastHill + 0.012, -23.0, { seg: 5 });
  dirtSnow(14.5, -5.8, 39.5, -2.8);
  dirtSnow(19.5, 2.6, 35.8, 26.2);

  // Airtight outline clip via raster (every 0.5 m cell outside GRID_OUTLINE is clipped up to y = 18).
  const b = GRID_BOUNDS;
  for (const r of raster(b.min.x, b.min.z, b.max.x, b.max.z, 0.5, (x, z) => !insideOutline(x, z))) {
    k.clip(r.x0, b.min.y, r.z0, r.x1, 18, r.z1, 'perimeter');
  }
  k.perimeter(b, 18, 0.5);

  // Visual perimeter chain-link fences & tall razor-wire concrete blast walls along GRID_OUTLINE edges (render only).
  const drawEdge = (ax: number, az: number, bx: number, bz: number, y0: number) => {
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.4) return;
    const dx = (bx - ax) / len;
    const dz = (bz - az) / len;
    const ox = dz * 0.08;
    const oz = -dx * 0.08;
    const ry = Math.atan2(-(bz - az), bx - ax);
    const isEastWoods = mx > 15 && mz < 28;
    const isConcreteWall = !isEastWoods && (mz > 24 || mx < -26);
    if (isConcreteWall) {
      k.wallDecal(len, 3.1, 'concreteDark', mx + ox, y0, mz + oz, ry, { seg: Math.max(1, Math.round(len / 4)) });
      // Coiled concertina razor wire topping the substation blast wall (step_18_shot_1.png & step_29_shot_5.png).
      k.wallDecal(len, 0.72, 'razorWire', mx + ox, y0 + 3.08, mz + oz, ry, { seg: Math.max(1, Math.round(len / 3)) });
    } else {
      k.wallDecal(len, 3.0, 'fence', mx + ox, y0, mz + oz, ry, { seg: Math.max(1, Math.round(len / 3)) });
    }
    const posts = Math.max(1, Math.round(len / 8));
    for (let s = 0; s < posts; s++) {
      const f = s / posts;
      k.trim(0.16, 3.2, 0.16, 'steelDark', ax + (bx - ax) * f + ox, y0, az + (bz - az) * f + oz);
    }
  };
  const P = GRID_OUTLINE;
  for (let i = 0; i < P.length; i++) {
    const [ax, az] = P[i]!;
    const [bx, bz] = P[(i + 1) % P.length]!;
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;
    // Skip edges flush with building exterior walls (North Building north wall & West Arch Hangar).
    if (Math.abs(az - -37.0) < 0.1 && Math.abs(bz - -37.0) < 0.1 && mx > -14.5 && mx < 7.5) continue;
    if (Math.abs(ax - -42.0) < 0.1 && Math.abs(bx - -42.0) < 0.1 && mz > 1.5 && mz < 16.5) continue;
    // Split the east woods fence cleanly where the y = 1.0 hillside drops down at z = -11.0.
    if (Math.abs(ax - 40.5) < 0.1 && Math.abs(bx - 40.5) < 0.1 && az < -11 && bz > -11) {
      drawEdge(ax, az, bx, -11.0, L.eastHill);
      drawEdge(ax, -11.0, bx, bz, 0);
      continue;
    }
    const y0 = ax >= 17.0 && bx >= 17.0 && az <= -11.0 && bz <= -11.0 ? L.eastHill : 0;
    drawEdge(ax, az, bx, bz, y0);
  }
}

// ---------------------------------------------------------------------------------------------
// NW Transformer Substation Compound (B1) & Switchgear / Pump House (B1/B2)
// ---------------------------------------------------------------------------------------------

function transformerSubstation(k: MapKit): void {
  // Two fenced banks of high-voltage power transformers matching B1 on gridded_map.png.
  const bank = (z0: number, z1: number, xStart: number) => {
    const xEnd = xStart + 10.0;
    // Low concrete plinth (0.22 m step height — smoothly walkable with zero jump needed).
    k.aabb(xStart, 0, z0, xEnd, 0.22, z1, 'concreteDark', { hide: ['ny'] });
    // Twin dark olive transformer housings resting cleanly on the plinth (1.8 m passage between them).
    for (const tx0 of [xStart + 0.5, xStart + 5.9]) {
      const tx1 = tx0 + 3.6;
      const tz0 = z0 + 0.35;
      const tz1 = z1 - 0.35;
      k.aabb(tx0, 0.22, tz0, tx1, 2.82, tz1, 'transformer', { faceMats: { py: 'roofSnow' } });
      // Distinct vertical dark-steel cooling radiator fin stacks along both faces (step_29_shot_5.png).
      for (const fx of [tx0 + 0.6, (tx0 + tx1) / 2, tx1 - 0.6]) {
        k.trim(0.75, 2.05, 0.22, 'steelDark', fx, 0.48, tz0 - 0.11);
        k.trim(0.75, 2.05, 0.22, 'steelDark', fx, 0.48, tz1 + 0.11);
      }
      // Yellow high-voltage warning placard on each transformer casing door (step_18_shot_1.png).
      k.wallDecal(0.65, 0.48, 'danger', tx1 + 0.02, 1.05, (tz0 + tz1) / 2, PI / 2, { uv: 'raw', seg: 1 });
      // Overhead cylindrical oil conservator tank + 3 tall porcelain insulator bushings.
      k.cyl(0.32, 2.4, 8, 'steel', (tx0 + tx1) / 2, 3.35, (tz0 + tz1) / 2, { axis: 'x', collide: false });
      for (const bx of [tx0 + 0.7, (tx0 + tx1) / 2, tx1 - 0.7]) {
        k.cyl(0.14, 1.3, 6, 'steelLight', bx, 3.47, tz0 + 0.35, { collide: false });
        k.cyl(0.22, 0.16, 6, 'concrete', bx, 3.85, tz0 + 0.35, { collide: false });
      }
      // Steel lattice gantry frame rising cleanly from top of the transformer housing.
      for (const gx of [tx0 + 0.2, tx1 - 0.2]) k.trim(0.22, 5.2, 0.22, 'steelDark', gx, 2.82, (tz0 + tz1) / 2);
      k.trim(3.6, 0.35, 0.35, 'steelDark', (tx0 + tx1) / 2, 7.6, (tz0 + tz1) / 2);
    }
    // Cross-bridge lattice span linking the twin transformers overhead.
    k.trim(9.2, 0.32, 0.4, 'steelDark', (xStart + xEnd) / 2, 6.2, (z0 + z1) / 2);
    k.wallDecal(8.8, 0.9, 'latticeGrey', (xStart + xEnd) / 2, 6.52, (z0 + z1) / 2, 0, { uv: 'raw', seg: 3 });
  };

  bank(-31.8, -28.6, -42.5); // North transformer bank (B1 top)
  bank(-23.6, -20.6, -42.0); // South transformer bank (B1 bottom)

  // Overhead high-voltage power cables running east across the substation toward the East Woods.
  for (const cz of [-30.2, -22.1]) {
    k.trim(102, 0.06, 0.06, 'steelDark', 8, 7.8, cz);
    k.trim(102, 0.06, 0.06, 'steelDark', 8, 7.2, cz + 0.8);
  }
  // Warning sign decal on south transformer plinth side & substation light.
  k.wallDecal(1.2, 0.75, 'danger', -37.0, 1.4, -20.92, 0, { uv: 'raw', seg: 1 });
  lampPost(k, -29.2, -26.0, 5.4, true);
  barrels(k, [[-43.8, -25.8], [-43.8, -26.6]], 'barrelRed');
}

function pumpHouse(k: MapKit): void {
  // L-shaped Soviet brick switchgear / pump house with tight frosted flanged pipe room (step_29_shot_3.png).
  const H = L.shedRoof;
  // West main leg: x = -38.5..-33.5, z = -16.0..-6.0; East wing: x = -33.5..-27.5, z = -16.0..-10.5.
  // Non-overlapping walls (brick outside, frosty vertical-grooved pipeWall inside):
  k.wall('x', -38.5, -27.5, -16.0 + T / 2, 0, H, T, 'brick', [door(-35.8, 1.8, 2.5), win(-31.8, -29.4, 1.1, 2.3)], { faceMats: { pz: 'pipeWall' } });
  k.wall('z', -15.7, -6.3, -38.5 + T / 2, 0, H, T, 'brick', [win(-13.8, -11.4, 1.1, 2.3), door(-8.5, 1.8, 2.5)], { faceMats: { px: 'pipeWall' } });
  k.wall('x', -38.5, -33.5, -6.0 - T / 2, 0, H, T, 'brick', [door(-36.0, 1.8, 2.5)], { faceMats: { nz: 'pipeWall' } });
  k.wall('z', -10.5, -6.3, -33.5 - T / 2, 0, H, T, 'brick', [door(-8.4, 1.8, 2.5)], { faceMats: { nx: 'pipeWall' } });
  k.wall('x', -33.5, -27.5, -10.5 - T / 2, 0, H, T, 'brick', [win(-32.2, -30.6, 1.1, 2.3), win(-29.8, -28.4, 1.1, 2.3)], { faceMats: { nz: 'pipeWall' } });
  k.wall('z', -15.7, -10.8, -27.5 - T / 2, 0, H, T, 'brick', [door(-13.2, 1.8, 2.5)], { faceMats: { nx: 'pipeWall' } });

  // Non-overlapping snow-covered roofs meeting cleanly along x = -33.5.
  k.aabb(-38.65, H, -16.15, -33.5, H + 0.28, -5.85, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.aabb(-33.5, H, -16.15, -27.35, H + 0.28, -10.35, 'roofSnow', { faceMats: { ny: 'ceiling' } });

  // Non-overlapping interior floor decals.
  k.flatDecal(4.4, 9.3, 'floor', -36.0, 0.02, -11.0);
  k.flatDecal(5.7, 4.8, 'floor', -30.6, 0.02, -13.25);

  // Flanged industrial pump pipes & manifold inside Pump House (step_29_shot_3.png).
  k.aabb(-38.2, 0, -15.7, -37.2, 1.65, -13.9, 'steelDark'); // NW corner pump base (flush to walls)
  k.cyl(0.14, 9.8, 8, 'steel', -33.1, 3.18, -15.25, { axis: 'x', collide: false }); // Overhead main pipe
  for (const fx of [-37.2, -34.2, -31.2, -28.4]) k.cyl(0.22, 0.14, 8, 'steelDark', fx, 3.18, -15.25, { axis: 'x', collide: false }); // Pipe flanges
  k.cyl(0.12, 8.2, 8, 'steel', -37.9, 3.05, -11.0, { axis: 'z', collide: false }); // West ceiling pipe run
  for (const fz of [-14.2, -11.0, -7.8]) k.cyl(0.19, 0.14, 8, 'steelDark', -37.9, 3.05, fz, { axis: 'z', collide: false });
  k.cyl(0.12, 2.4, 8, 'steel', -37.65, 1.9, -15.25, { collide: false }); // Vertical riser from pump manifold
  k.cyl(0.18, 0.12, 8, 'steelDark', -37.65, 2.1, -15.25, { collide: false });
  k.cyl(0.11, 3.8, 8, 'steel', -30.8, 1.15, -15.35, { axis: 'x', collide: false }); // Lower wall pipe run
  // Pale green-white industrial bulkhead light (step_29_shot_3.png).
  k.glow(-36.2, 2.45, -15.55, [0.75, 1.0, 0.82], 0.9, 'lamp');

  // Iconic vertical rusty stovepipe chimney on the inner L-corner (from loading screen) + switchgear cabinet.
  k.cyl(0.22, 6.2, 8, 'steelDark', -33.15, 3.1, -10.15, { collide: false });
  k.aabb(-32.4, 0, -15.7, -29.2, 2.1, -14.9, 'switchgear');
  ceilingLamp(k, -36.0, -11.0, H, 8, true);
  ceilingLamp(k, -30.5, -13.2, H, 7, false);
  // Concrete hazard barriers outside the pump house south wall (loading screen detail, >= 2 m clear).
  k.aabb(-31.8, 0, -8.2, -28.8, 0.9, -7.5, 'hazard');
}

// ---------------------------------------------------------------------------------------------
// North Main Building: West Lab + North Hall + Two-Storey Control Overlook (B2/B3)
// ---------------------------------------------------------------------------------------------

function northBuilding(k: MapKit): void {
  const HH = L.hallRoof; // 4.4 m (single-storey West Lab & North Hall)
  const CH = L.northRoof; // 7.4 m (two-storey East Control Overlook)
  const U = L.upper; // 3.6 m

  // ---- Wing A: West Science Lab (x = -23.0..-8.0, z = -30.5..-11.0) ----
  k.wall('x', -23.0, -14.5, -30.5 + T / 2, 0, HH, T, 'concrete', [door(-18.8, 2.2, 2.6)], { faceMats: { pz: 'plasterGreen' } });
  k.wall('z', -30.2, -11.3, -23.0 + T / 2, 0, HH, T, 'concrete', [door(-25.0, 2.0, 2.6), win(-21.8, -18.2, 1.1, 2.5), door(-14.8, 2.0, 2.6)], { faceMats: { px: 'plasterGreen' } });
  k.wall('x', -23.0, -8.0, -11.0 - T / 2, 0, HH, T, 'concrete', [win(-21.2, -18.5, 1.1, 2.4), door(-15.5, 2.2, 2.6), win(-12.2, -9.6, 1.1, 2.4)], { faceMats: { nz: 'plasterGreen' } });
  // Non-overlapping snow-covered roof slabs over Wing A (A1 west of -14.5; A2 south of -25.0).
  k.aabb(-23.15, HH, -30.65, -14.5, HH + 0.28, -10.85, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.aabb(-14.5, HH, -25.0, -8.0, HH + 0.28, -10.85, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.flatDecal(14.3, 18.8, 'tile', -15.5, 0.02, -20.75, { seg: 4 });

  // Lab furnishings + iconic wall clock near the doorway to Control (wiki trivia).
  k.aabb(-19.5, 0, -23.0, -15.5, 0.95, -21.8, 'console', { faceMats: { py: 'steelLight' } });
  k.aabb(-19.5, 0, -16.8, -15.5, 0.95, -15.6, 'wood');
  k.aabb(-22.7, 0, -20.8, -21.9, 2.1, -18.0, 'switchgear');
  k.wallDecal(0.85, 0.85, 'clock', -8.02, 2.4, -17.2, -PI / 2, { uv: 'raw', seg: 1 });
  ceilingLamp(k, -17.5, -24.5, HH, 10, true);
  ceilingLamp(k, -14.0, -15.0, HH, 10, true);

  // ---- Wing B: North Loading / Concrete Vehicle Service Corridor (x = -14.5..+7.5, z = -37.0..-25.0, step_53_shot_3.png) ----
  k.wall('x', -14.5, 7.5, -37.0 + T / 2, 0, HH, T, 'concrete', [win(-11.0, -7.0, 2.5, 3.7), win(-3.0, 1.5, 2.5, 3.7), win(3.5, 6.2, 2.5, 3.7)], { faceMats: { pz: 'concrete' } });
  k.wall('z', -36.7, -30.5, -14.5 + T / 2, 0, HH, T, 'concrete', [win(-35.0, -32.4, 1.1, 2.5)], { faceMats: { px: 'concrete' } });
  k.wall('z', -36.7, -25.0, 7.5 - T / 2, 0, HH, T, 'concrete', [door(-31.0, 2.4, 2.8)], { faceMats: { nx: 'concrete' } });
  // Snow roof slab (starts cleanly at x = -14.5 so ZERO overlap with Roof A1!).
  k.aabb(-14.5, HH, -37.15, 7.65, HH + 0.28, -25.0, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  // Tire-tracked concrete service corridor floor + overhead concrete crossbeams (step_53_shot_3.png).
  k.flatDecal(21.3, 11.4, 'floorTracks', -3.5, 0.02, -31.0, { seg: 4 });
  for (const bx of [-10.0, -3.5, 3.0]) k.trim(0.38, 0.34, 11.2, 'concreteDark', bx, HH - 0.34, -31.0);
  // Generator equipment & crates in North Hall.
  k.aabb(-10.5, 0, -36.7, -6.5, 2.2, -34.8, 'transformer');
  k.aabb(-1.5, 0, -36.7, 2.5, 2.0, -35.2, 'switchgear');
  crate(k, -12.8, -32.2, 1.2);
  crate(k, 4.6, -34.8, 1.2);
  ceilingLamp(k, -4.0, -31.0, HH, 11, true);
  ceilingLamp(k, 3.5, -31.0, HH, 9, false);

  // ---- Wing C: Two-Storey East Control / Office Overlook (x = -8.0..+7.5, z = -25.0..-5.5) ----
  // Solid north 2F bulkhead backs the iconic twin mainframe racks & glowing blue wall map (step_18_shot_2.png).
  k.wall('x', -8.0, 7.5, -25.0 + T / 2, 0, CH, T, 'concrete', [
    door(-4.5, 2.2, 2.6),
    door(1.5, 2.2, 2.6),
  ], { faceMats: { pz: 'concrete' } });
  k.wall('x', -8.0, 7.5, -5.5 - T / 2, 0, CH, T, 'concrete', [
    win(-6.8, -4.8, 1.0, 2.4),
    door(-2.2, 2.4, 2.6),
    door(3.5, 2.0, 2.6),
    // Panoramic second-floor overlook windows staring across Mid Truck into South Building!
    win(-6.8, -3.2, 4.45, 6.35),
    win(-2.0, 2.0, 4.45, 6.35),
    win(3.2, 6.4, 4.45, 6.35),
  ], { faceMats: { nz: 'plaster' } });
  k.wall('z', -24.7, -5.8, -8.0 + T / 2, 0, CH, T, 'concrete', [
    door(-20.5, 2.2, 2.6),
    door(-14.0, 2.2, 2.6),
    door(-8.2, 2.0, 2.6),
    // Upper west overlook windows over the West Courtyard & Transformers.
    win(-22.2, -18.5, 4.6, 6.3),
    win(-14.8, -10.8, 4.6, 6.3),
    win(-9.4, -6.8, 4.6, 6.3),
  ], { faceMats: { px: 'plaster' } });
  k.wall('z', -24.7, -5.8, 7.5 - T / 2, 0, CH, T, 'concrete', [
    door(-20.5, 2.0, 2.6),
    door(-9.5, 2.0, 2.6),
    // Upper east windows + balcony doorway onto the East Drop Balcony.
    win(-22.5, -17.5, 4.55, 6.35),
    door(-12.0, 2.0, 2.5, U),
    win(-8.6, -6.6, 4.55, 6.35),
  ], { faceMats: { nx: 'plaster' } });

  // Snow roof slab over Wing C (strictly above CH, starts at x = -8.0, z = -25.0 -> zero overlap).
  k.aabb(-8.0, CH, -25.0, 7.65, CH + 0.3, -5.35, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  // Roof HVAC unit & comms mast (visual detail).
  k.aabb(-4.5, CH + 0.3, -18.0, -1.5, CH + 1.5, -15.0, 'steelLight', { collide: false, faceMats: { py: 'roofSnow' } });
  k.cyl(0.08, 6.5, 6, 'steelDark', 5.2, CH + 3.55, -22.5, { collide: false });

  // Ground floor tire-tracked service corridor decal & overhead concrete beams (step_53_shot_3.png).
  k.flatDecal(14.8, 18.8, 'floorTracks', -0.25, 0.02, -15.25, { seg: 4 });
  for (const bz of [-21.0, -15.0, -9.5]) k.trim(11.6, 0.28, 0.36, 'concreteDark', -1.8, U - 0.53, bz);

  // Second-floor slab (yellow-striped concrete floor matching step_18_shot_2.png)
  // split cleanly around the NE stairwell opening (x = +4.4..+7.2, z = -24.7..-16.2).
  k.aabb(-7.7, U - 0.25, -24.7, 4.4, U, -5.8, 'concrete', { faceMats: { ny: 'ceiling', py: 'floorStriped' } });
  k.aabb(4.4, U - 0.25, -16.2, 7.2, U, -5.8, 'concrete', { faceMats: { ny: 'ceiling', py: 'floorStriped' } });
  // Wide smooth staircase rising south (+z) up to the second floor.
  k.stairs(4.6, 0, -22.2, 6.9, U, -16.2, '+z', 'stairs', 16);
  railing(k, 4.4, -24.7, 4.4, -16.2, U, 1.0, true);

  // East Drop Balcony (y = 3.6, open drop edge on south-east side z = -12.5..-9.0 for NavGrid drops!).
  k.aabb(7.5, U - 0.25, -15.0, 9.6, U, -9.0, 'grate', { faceMats: { ny: 'steelDark' } });
  k.trim(0.2, 0.2, 2.0, 'steelDark', 8.5, U - 0.45, -14.8);
  k.trim(0.2, 0.2, 2.0, 'steelDark', 8.5, U - 0.45, -9.2);
  railing(k, 7.5, -15.0, 9.6, -15.0, U, 1.0, true);
  railing(k, 7.5, -9.0, 9.6, -9.0, U, 1.0, true);
  railing(k, 9.6, -15.0, 9.6, -12.5, U, 1.0, true);

  // Ground-floor interior cover: concrete service corridor consoles (S&D A at 0, -15 stays wide open).
  k.aabb(-5.4, 0, -18.5, -2.6, 1.05, -17.3, 'console', { faceMats: { py: 'steel' } });
  k.aabb(-5.4, 0, -11.5, -2.4, 1.05, -10.3, 'console', { faceMats: { py: 'steel' } });
  k.aabb(1.2, 0, -10.2, 3.4, 1.05, -9.2, 'wood');

  // ---- 2F CONTROL ROOM ICONIC INTERIOR (step_18_shot_2.png) ----
  // Twin banks of red-rimmed circular-dial mainframe racks flanking the central console desk.
  k.aabb(-6.6, U, -24.7, -2.6, U + 2.45, -23.6, 'steelDark', { faceMats: { pz: 'mainframe' } });
  k.aabb(0.4, U, -24.7, 4.4, U + 2.45, -23.6, 'steelDark', { faceMats: { pz: 'mainframe' } });
  k.aabb(-2.4, U, -24.5, 0.2, U + 1.05, -23.3, 'console', { faceMats: { py: 'steelLight' } });
  // Glowing blue backlit wall map screens directly above the central desk.
  k.wallDecal(2.8, 1.45, 'wallMap', -1.1, U + 1.25, -24.66, 0, { uv: 'raw', seg: 1 });
  k.light(-1.1, U + 2.1, -23.1, [0.68, 0.96, 1.35], 7.5, 'lamp');
  // Central concrete structural pillar with red fire alarm box (right foreground of step_18_shot_2.png).
  k.aabb(1.3, U, -15.6, 2.3, CH, -14.6, 'concrete');
  k.trim(0.14, 0.52, 0.36, 'barrelRed', 1.24, U + 1.4, -15.1);
  // Wall clock on west 2F wall + overhead steel ceiling ventilation ducts.
  k.wallDecal(0.85, 0.85, 'clock', -7.68, U + 2.25, -16.8, PI / 2, { uv: 'raw', seg: 1 });
  k.trim(12.2, 0.32, 0.55, 'steelDark', -1.2, CH - 0.32, -21.2);
  k.trim(12.2, 0.26, 0.45, 'steelDark', -1.2, CH - 0.28, -12.0);
  k.aabb(-6.6, U, -8.8, -4.4, U + 0.9, -7.8, 'wood');
  crate(k, 2.4, -10.5, 1.1, U);

  ceilingLamp(k, -1.5, -19.5, U - 0.25, 9.5, true);
  ceilingLamp(k, -1.0, -10.5, U - 0.25, 9.5, true);
  ceilingLamp(k, -2.0, -11.5, CH, 11, true);
  ceilingLamp(k, 2.5, -18.5, CH, 10, false);

  // West-Center Utility Shack & Parked Soviet Sedan (between Lab and Main Road).
  room(k, -22.5, -9.0, -18.5, -5.0, 3.2, 'concrete', {
    w: [door(-7.0, 1.8, 2.4)],
    s: [door(-20.5, 1.8, 2.4)],
    n: [win(-21.4, -19.6, 1.0, 2.2)],
    e: [win(-7.8, -6.2, 1.0, 2.2)],
    inner: 'plaster',
    roof: 'roofSnow',
    floor: 'floor',
  });
  // Parked pale-grey Soviet staff car (Volga) in the courtyard west of Control.
  k.aabb(-14.7, 0.35, -8.8, -12.7, 1.05, -4.8, 'sedanGrey');
  k.aabb(-14.55, 1.05, -7.6, -12.85, 1.58, -5.8, 'sedanGrey', { faceMats: { py: 'roofSnow', px: 'glass', nx: 'glass', pz: 'glass', nz: 'glass' } });
  k.aabb(-14.6, 0, -8.6, -12.8, 0.35, -5.0, 'rubber', { players: true, bullets: false, sight: false });
}

// ---------------------------------------------------------------------------------------------
// Main Road & Iconic Trucks (C1..C5)
// ---------------------------------------------------------------------------------------------

function mainRoadAndTrucks(k: MapKit): void {
  // 1. ICONIC MID BOX TRUCK (C3, x = -5.4..+0.8, z = -2.8..-0.2 — Domination B right beside its rear!).
  k.aabb(-5.4, 0.5, -2.6, -3.4, 1.5, -0.4, 'truckOlive'); // Engine hood / lower cab
  k.aabb(-4.5, 1.5, -2.55, -3.4, 2.45, -0.45, 'truckOlive', { faceMats: { nx: 'glass', pz: 'glass', nz: 'glass', py: 'roofSnow' } });
  k.aabb(-3.4, 0.55, -2.75, 0.8, 2.85, -0.25, 'truckOlive', { faceMats: { py: 'roofSnow' } }); // Tall cargo box
  k.aabb(-5.2, 0, -2.5, 0.6, 0.5, -0.5, 'rubber', { players: true, bullets: false, sight: false });

  // 2. ICONIC ANGLED EAST SOVIET OLIVE CANVAS-TARP TRUCK (ZiL-131, C4, x = +21.5, z = +0.4, ry = 0.28, step_29_shot_2.png).
  const tx = 21.5;
  const tz = 0.4;
  const ry = 0.28;
  k.box(7.4, 0.65, 2.4, 'rubber', tx, 0, tz, { ry, collide: false });
  k.box(1.5, 0.9, 2.15, 'truckOlive', tx - 3.1, 0.65, tz + 0.9, { ry, collide: false, faceMats: { py: 'roofSnow' } }); // Engine hood
  k.box(1.6, 1.8, 2.25, 'truckOlive', tx - 1.75, 0.65, tz + 0.5, { ry, collide: false, faceMats: { py: 'roofSnow', nx: 'glass', pz: 'glass', nz: 'glass' } }); // Cab
  k.box(4.8, 0.72, 2.45, 'truckOlive', tx + 1.15, 0.65, tz - 0.33, { ry, collide: false }); // Lower wooden/steel truck bed
  k.box(4.7, 1.55, 2.38, 'truckCanvas', tx + 1.15, 1.37, tz - 0.33, { ry, collide: false, faceMats: { py: 'roofSnow' } }); // Tall olive canvas tarp canopy
  // Three clean axis-aligned interior collision boxes following the angled hull.
  for (const [ox, oz] of [[-2.3, 0.65], [0.0, 0.0], [2.3, -0.65]] as const) {
    k.box(2.1, 2.5, 2.1, 'clip', tx + ox, 0, tz + oz, { noRender: true, players: true, bullets: true, sight: true });
  }

  // Road concrete jersey barriers & street lamps.
  k.aabb(-12.2, 0, -3.5, -9.2, 0.9, -2.8, 'concreteDark');
  k.aabb(9.5, 0, 2.5, 12.5, 0.9, 3.2, 'concreteDark');
  lampPost(k, -17.2, -3.4, 5.4, true);
  lampPost(k, 8.6, -4.0, 5.4, true);
  lampPost(k, 16.5, 3.4, 5.4, true);
  lampPost(k, 33.0, -3.4, 5.4, true);
}

// ---------------------------------------------------------------------------------------------
// South Main Building: Shower Hall + Central Hall + Two-Storey L-Office Overlook (C2..D3)
// ---------------------------------------------------------------------------------------------

function southBuilding(k: MapKit): void {
  const SH = L.hallRoof; // 4.4 m (West Shower / Locker Hall)
  const MH = 4.2; // Central South Hall
  const OH = L.southRoof; // 7.2 m (East Two-Storey Office Overlook)
  const U = L.upper; // 3.6 m

  // ---- Wing S1: West Shower / Locker / Generator Hall (x = -20.0..-10.0, z = +3.0..+22.0) ----
  // Yellow-brown vertical tiled South Complex exterior facade (step_16_shot_4.png & step_18_shot_3.png).
  k.wall('x', -20.0, -10.0, 3.0 + T / 2, 0, SH, T, 'tanTile', [win(-18.6, -16.8, 1.1, 2.5), door(-15.0, 2.2, 2.6)], { faceMats: { pz: 'tile' } });
  k.wall('z', 3.3, 21.7, -20.0 + T / 2, 0, SH, T, 'tanTile', [door(6.5, 1.8, 2.5), win(9.0, 11.4, 1.1, 2.5), door(14.0, 2.2, 2.6), win(17.4, 20.0, 1.1, 2.5)], { faceMats: { px: 'tile' } });
  k.wall('x', -20.0, -10.0, 22.0 - T / 2, 0, SH, T, 'tanTile', [door(-15.0, 2.0, 2.6), win(-18.4, -17.0, 1.1, 2.4)], { faceMats: { nz: 'tile' } });
  k.wall('z', 3.3, 21.7, -10.0 - T / 2, 0, SH, T, 'tanTile', [door(7.5, 2.0, 2.6), door(16.2, 4.2, 2.8)], { faceMats: { nx: 'tile' } });
  k.aabb(-20.15, SH, 2.85, -10.0, SH + 0.28, 22.15, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.flatDecal(9.3, 18.3, 'tile', -15.0, 0.02, 12.5, { seg: 4 });
  // Double green steel exterior doors + weathered yellow dumpster beside Main Road (step_18_shot_3.png).
  k.wallDecal(2.1, 2.55, 'greenDoor', -12.4, 0, 2.98, PI, { uv: 'raw', seg: 1 });
  k.aabb(-11.1, 0, 2.25, -9.85, 1.18, 3.0, 'dumpster', { faceMats: { py: 'roofSnow' } });
  k.trim(0.32, SH, 0.32, 'concreteDark', -10.05, 0, 3.05); // Dark tiled facade corner pilaster

  // Covered West Entrance Porch projecting toward the SW Hangar Yard (x = -22.6..-20.0, z = +11.5..+16.5).
  k.aabb(-22.6, 3.2, 11.5, -20.0, 3.45, 16.5, 'concreteDark', { faceMats: { py: 'roofSnow' } });
  k.box(0.24, 3.2, 0.24, 'steelDark', -22.4, 0, 11.7);
  k.box(0.24, 3.2, 0.24, 'steelDark', -22.4, 0, 16.3);

  // Shower partitions & white lockers inside S1 (flush against walls or >= 2.2 m clear).
  k.aabb(-19.7, 0, 17.5, -17.8, 2.1, 18.0, 'tile');
  k.aabb(-19.7, 0, 19.6, -17.8, 2.1, 20.1, 'tile');
  k.aabb(-12.2, 0, 10.0, -10.3, 2.0, 12.8, 'steelLight');
  k.aabb(-17.0, 0, 8.2, -14.8, 1.4, 9.6, 'transformer');
  ceilingLamp(k, -15.0, 8.0, SH, 10, true);
  ceilingLamp(k, -15.0, 17.0, SH, 10, true);

  // ---- Central North Courtyard Alcove (x = -10.0..+5.5, z = +3.0..+11.5) ----
  // Iconic square concrete ventilation box in the middle of the alcove (C3 on gridded_map.png).
  k.aabb(-0.2, 0, 5.8, 2.2, 2.2, 8.2, 'concreteDark', { faceMats: { py: 'roofSnow' } });

  // ---- Wing S2: Central South 1F Hallway (x = -10.0..+5.5, z = +11.5..+24.5, step_18_shot_5.png) ----
  // Tan tiled outside, green-wainscoted plaster inside!
  k.wall('x', -10.0, 5.5, 11.5 + T / 2, 0, MH, T, 'tanTile', [door(-5.5, 2.2, 2.6), win(-2.5, -0.5, 1.0, 2.4), door(2.0, 2.2, 2.6)], { faceMats: { pz: 'wainscot' } });
  k.wall('x', -10.0, 5.5, 24.5 - T / 2, 0, MH, T, 'tanTile', [win(-8.2, -5.8, 1.0, 2.4), door(-2.2, 2.2, 2.6), win(1.0, 3.6, 1.0, 2.4)], { faceMats: { nz: 'wainscot' } });
  // Close the short south-west corner wall between z = 22.0 and z = 24.5.
  k.wall('z', 22.0, 24.2, -10.0 + T / 2, 0, MH, T, 'tanTile', [], { faceMats: { px: 'wainscot' } });
  // Snow roof slab over Wing S2 with low brick parapet rim (step_16_shot_4.png).
  k.aabb(-10.0, MH, 11.35, 5.5, MH + 0.28, 24.65, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.trim(15.5, 0.36, 0.24, 'brick', -2.25, MH + 0.28, 11.48);
  k.trim(15.5, 0.36, 0.24, 'brick', -2.25, MH + 0.28, 24.52);
  k.flatDecal(14.8, 12.3, 'floor', -2.25, 0.02, 18.0, { seg: 4 });
  // South 1F Hallway details (step_18_shot_5.png): glowing green ВЫХОД exit signs, white lockers & backlit ОСВЕЖАТЬ drink machine!
  k.aabb(-4.5, 0, 17.5, -0.8, 0.9, 18.8, 'wood');
  k.aabb(-8.2, 0, 21.5, -5.4, 1.1, 22.6, 'console', { faceMats: { py: 'steel' } });
  k.aabb(4.55, 0, 19.6, 5.5, 2.08, 21.05, 'steelLight', { faceMats: { nx: 'vending' } }); // Backlit ОСВЕЖАТЬ vending machine flush to east wall
  k.aabb(4.75, 0, 21.05, 5.5, 2.1, 23.6, 'steelLight'); // White steel lockers flush beside vending machine
  k.wallDecal(0.95, 0.36, 'exitSign', 5.48, 2.74, 17.5, -PI / 2, { uv: 'raw', seg: 1 }); // Glowing ВЫХОД above east hallway door
  k.wallDecal(0.95, 0.36, 'exitSign', -2.2, 2.74, 24.18, PI, { uv: 'raw', seg: 1 }); // Glowing ВЫХОД above south exit door
  k.light(4.0, 1.8, 20.3, [1.15, 0.98, 0.68], 5.5, 'lamp'); // Warm vending marquee glow
  k.wallDecal(1.9, 1.4, 'poster', -4.2, 1.2, 24.18, PI, { uv: 'raw', seg: 1 });
  ceilingLamp(k, -2.5, 17.8, MH, 11, true);

  // ---- Wing S3: East Two-Storey Office Overlook (x = +5.5..+16.0, z = +5.0..+24.5, step_18_shot_4.png & step_53_shot_5.png) ----
  k.wall('x', 5.5, 16.0, 5.0 + T / 2, 0, OH, T, 'tanTile', [
    door(9.5, 2.2, 2.6),
    win(12.2, 14.8, 1.0, 2.4),
    // Iconic north 2F overlook windows staring directly into North Building 2F & across Mid Truck!
    win(6.5, 10.4, 4.45, 6.35),
    win(11.5, 15.0, 4.45, 6.35),
  ], { faceMats: { pz: 'wainscot' } });
  k.wall('x', 5.5, 16.0, 24.5 - T / 2, 0, OH, T, 'tanTile', [
    door(10.0, 2.2, 2.6),
    win(6.8, 8.6, 4.6, 6.2),
    win(10.5, 13.5, 4.6, 6.2),
  ], { faceMats: { nz: 'wainscot' } });
  k.wall('z', 5.3, 24.2, 5.5 + T / 2, 0, OH, T, 'tanTile', [
    door(8.5, 2.0, 2.6),
    door(17.5, 2.4, 2.6),
    // Upper west doorway onto snow-covered West Lower Roof Terrace + window overlooking Alcove.
    door(8.5, 2.0, 2.5, U),
    win(12.5, 16.5, 4.6, 6.2),
  ], { faceMats: { px: 'wainscot' } });
  k.wall('z', 5.3, 24.2, 16.0 - T / 2, 0, OH, T, 'tanTile', [
    door(9.0, 2.0, 2.6),
    door(17.0, 2.2, 2.6),
    // Upper east overlook windows + doorway stepping directly onto snow-covered East Annex Lower Roof Terrace (step_16_shot_4.png)!
    win(6.5, 10.5, 4.55, 6.35),
    door(14.8, 2.0, 2.5, U),
    win(17.2, 21.0, 4.55, 6.35),
  ], { faceMats: { nx: 'wainscot' } });

  // Solid snow-covered roof over Wing S3 (x = +5.5..+16.15, z = +4.85..+24.65 — zero overlap with S2).
  k.aabb(5.5, OH, 4.85, 16.15, OH + 0.3, 24.65, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.aabb(7.2, OH + 0.3, 18.2, 9.6, OH + 1.25, 20.4, 'steelLight', { collide: false, faceMats: { py: 'roofSnow' } });
  k.flatDecal(9.8, 18.8, 'floor', 10.75, 0.02, 14.75, { seg: 4 });

  // Second-floor slab (inset inside walls: x = +5.8..+15.7, z = +5.3..+24.2, y = 3.35..3.60)
  // split cleanly around the SE stairwell opening (x = +13.0..+15.7, z = +15.8..+24.2).
  k.aabb(5.8, U - 0.25, 5.3, 13.0, U, 24.2, 'concrete', { faceMats: { ny: 'ceiling', py: 'floor' } });
  k.aabb(13.0, U - 0.25, 5.3, 15.7, U, 15.8, 'concrete', { faceMats: { ny: 'ceiling', py: 'floor' } });
  // Smooth staircase rising north (-z) from z = 22.0 to z = 16.0 (2.2 m clear bottom landing!).
  k.stairs(13.2, 0, 16.0, 15.5, U, 22.0, '-z', 'stairs', 16);
  railing(k, 13.0, 15.8, 13.0, 24.2, U, 1.0, true);

  // West Snow-Covered Lower Roof Parapet Terrace (y = 3.6, overlooking Alcove; open west drop edge).
  k.aabb(2.6, U - 0.25, 6.5, 5.5, U, 11.5, 'roofSnow', { faceMats: { ny: 'ceiling', nx: 'concreteDark', nz: 'concreteDark', pz: 'concreteDark' } });
  k.box(0.24, U - 0.25, 0.24, 'steelDark', 2.8, 0, 6.7);
  k.box(0.24, U - 0.25, 0.24, 'steelDark', 2.8, 0, 11.3);
  k.aabb(2.6, U, 6.5, 5.5, U + 0.5, 6.75, 'brick', { faceMats: { py: 'roofSnow' } }); // Low brick parapet (north)
  k.aabb(2.6, U, 11.25, 5.5, U + 0.5, 11.5, 'brick', { faceMats: { py: 'roofSnow' } }); // Low brick parapet (south)

  // East Annex + Walkable Snow-Covered Lower Roof Parapet Terrace (x = +16.0..+19.4, z = +13.5..+21.5, y = 3.6, step_16_shot_4.png!).
  k.wall('x', 16.0, 19.4, 13.5 + T / 2, 0, U - 0.28, T, 'tanTile', [win(16.8, 18.4, 1.0, 2.2)], { faceMats: { pz: 'wainscot' } });
  k.wall('x', 16.0, 19.4, 21.5 - T / 2, 0, U - 0.28, T, 'tanTile', [win(16.8, 18.4, 1.0, 2.2)], { faceMats: { nz: 'wainscot' } });
  k.wall('z', 13.8, 21.2, 19.4 - T / 2, 0, U - 0.28, T, 'tanTile', [door(17.5, 2.0, 2.5)], { faceMats: { nx: 'wainscot' } });
  // Lower snow roof slab flush with 2F floor (y = 3.60) + low weathered brick parapet rim (open north drop edge!).
  k.aabb(16.0, U - 0.28, 13.5, 19.4, U, 21.5, 'roofSnow', { faceMats: { ny: 'ceiling', px: 'concreteDark', pz: 'concreteDark', nz: 'concreteDark' } });
  k.aabb(19.12, U, 13.5, 19.4, U + 0.48, 21.5, 'brick', { faceMats: { py: 'roofSnow' } });
  k.aabb(16.0, U, 21.22, 19.12, U + 0.48, 21.5, 'brick', { faceMats: { py: 'roofSnow' } });
  k.flatDecal(2.8, 7.3, 'floor', 17.7, 0.02, 17.5);

  // ---- South 1F & 2F East Office Interiors (step_18_shot_4.png & step_53_shot_5.png) ----
  // 1F white lockers & desk.
  k.aabb(5.8, 0, 19.6, 6.5, 2.1, 22.8, 'steelLight');
  k.aabb(6.2, 0, 13.0, 8.8, 0.95, 14.0, 'wood');
  // 2F interior office partition (z = 11.2) with doorway + venetian-blinded interior window (step_53_shot_5.png).
  k.wall('x', 5.8, 15.7, 11.2, U, OH - U, 0.24, 'wainscot', [door(9.6, 2.4, 2.5), win(11.6, 14.8, 1.0, 2.4)]);
  k.wallDecal(3.2, 1.4, 'blinds', 13.2, U + 1.0, 11.33, 0, { uv: 'raw', seg: 1 });
  k.wallDecal(3.2, 1.4, 'blinds', 13.2, U + 1.0, 11.07, PI, { uv: 'raw', seg: 1 });
  // Wood-paneled end wall in the north executive office (step_53_shot_5.png) + upper venetian-blind valances (sightlines open!).
  k.wallDecal(2.2, OH - U - 0.1, 'woodPanel', 5.82, U, 6.4, PI / 2, { uv: 'raw', seg: 1 });
  k.wallDecal(3.9, 0.55, 'blinds', 8.45, 5.8, 5.32, 0, { uv: 'raw', seg: 1 });
  k.wallDecal(3.5, 0.55, 'blinds', 13.25, 5.8, 5.32, 0, { uv: 'raw', seg: 1 });
  k.wallDecal(3.0, 1.55, 'blinds', 12.0, 4.6, 24.16, PI, { uv: 'raw', seg: 1 });
  // Rows of Soviet office desks, cork bulletin boards & executive desk (step_18_shot_4.png).
  k.aabb(12.6, U, 6.2, 14.8, U + 0.85, 7.3, 'wood'); // North executive desk
  k.aabb(6.0, U, 13.0, 7.5, U + 0.85, 16.0, 'wood'); // Bullpen desk row 1
  k.aabb(6.0, U, 18.2, 7.5, U + 0.85, 21.2, 'wood'); // Bullpen desk row 2
  k.aabb(9.2, U, 17.2, 11.4, U + 0.85, 18.2, 'console', { faceMats: { py: 'wood' } }); // Mid office table
  k.wallDecal(2.2, 1.25, 'bulletin', 5.82, U + 1.35, 14.5, PI / 2, { uv: 'raw', seg: 1 });
  k.wallDecal(2.2, 1.25, 'bulletin', 5.82, U + 1.35, 19.7, PI / 2, { uv: 'raw', seg: 1 });
  k.wallDecal(1.8, 1.15, 'bulletin', 8.4, U + 1.4, 24.16, PI, { uv: 'raw', seg: 1 });
  ceilingLamp(k, 9.8, 10.5, U - 0.25, 9.5, true);
  ceilingLamp(k, 9.8, 19.5, U - 0.25, 9.5, false);
  ceilingLamp(k, 10.0, 8.2, OH, 11, true);
  ceilingLamp(k, 9.5, 18.5, OH, 10, true);
}

// ---------------------------------------------------------------------------------------------
// South-Central Boiler Shed (D2/D3) & West Hangar Yard / SW Spawn Bay (C1/D1/E1)
// ---------------------------------------------------------------------------------------------

function boilerShedAndWestYard(k: MapKit): void {
  // South-Central Boiler / Generator Shed (D2/D3: x = -19.5..-10.5, z = +25.5..+32.5).
  room(k, -19.5, 25.5, -10.5, 32.5, L.shedRoof, 'brick', {
    n: [door(-15.0, 2.0, 2.5), win(-18.2, -16.8, 1.1, 2.3)],
    s: [door(-15.0, 2.0, 2.5), win(-13.0, -11.4, 1.1, 2.3)],
    e: [door(29.0, 2.0, 2.5)],
    w: [win(27.0, 29.0, 1.1, 2.3)],
    inner: 'plaster',
    roof: 'roofSnow',
    floor: 'floor',
  });
  k.aabb(-18.8, 0, 29.8, -16.6, 1.7, 31.8, 'transformer');
  ceilingLamp(k, -15.0, 29.0, L.shedRoof, 8.5, true);
  // Horizontal cylindrical fuel tank flush against west wall of Boiler Shed (zero gap!).
  k.aabb(-21.6, 0, 27.6, -19.5, 0.55, 30.4, 'concreteDark');
  k.cyl(0.85, 2.6, 10, 'tank', -20.55, 1.35, 29.0, { axis: 'z' });

  // ---- WEST ARCH HANGAR & TWIN-STAR BLAST PORTAL (step_8.png, step_16_shot_3.png & step_16_shot_5.png) ----
  // Recessed walkable ribbed concrete vault tunnel (x = -42.0..-39.0, z = 6.8..11.2) flanked by angled sloped buttresses!
  k.aabb(-42.0, 0, 6.8, -41.55, 4.5, 11.2, 'steelDark'); // Armored back vault blast wall flush on x = -42.0
  k.aabb(-42.0, 0, 6.4, -39.0, 4.5, 6.8, 'concreteDark'); // North tunnel inner pier
  k.aabb(-42.0, 0, 11.2, -39.0, 4.5, 11.6, 'concreteDark'); // South tunnel inner pier
  // Curved stepped arch ceiling haunches + crown + concrete ceiling ribs (step_16_shot_3.png).
  k.aabb(-42.0, 3.5, 6.8, -39.0, 4.5, 7.45, 'concrete', { faceMats: { ny: 'concreteDark' } });
  k.aabb(-42.0, 3.5, 10.55, -39.0, 4.5, 11.2, 'concrete', { faceMats: { ny: 'concreteDark' } });
  k.aabb(-42.0, 4.5, 6.4, -39.0, 6.1, 11.6, 'concrete', { faceMats: { py: 'roofSnow', ny: 'concreteDark' } });
  for (const rx of [-41.2, -40.2, -39.2]) k.trim(0.24, 0.24, 3.1, 'steelDark', rx, 4.26, 9.0);
  // Row of 4 low dark entrance bollard stubs across the vault mouth (step_16_shot_3.png, render trim so zero snag).
  for (const bz of [7.5, 8.5, 9.5, 10.5]) k.trim(0.14, 0.44, 0.14, 'steelDark', -39.15, 0, bz);
  k.flatDecal(2.6, 4.2, 'pave', -40.3, 0.018, 9.0);
  // Flanking angled sloped concrete buttress walls bearing the twin Soviet stars (step_8.png!).
  k.aabb(-42.0, 0, 2.0, -39.2, 2.0, 6.4, 'concrete'); // North buttress base
  k.ramp(-42.0, 2.0, 2.0, -39.2, 5.5, 6.4, '+z', 'concrete', { faceMats: { py: 'roofSnow' } }); // North angled slope
  k.aabb(-42.0, 0, 11.6, -39.2, 2.0, 16.0, 'concrete'); // South buttress base
  k.ramp(-42.0, 2.0, 11.6, -39.2, 5.5, 16.0, '-z', 'concrete', { faceMats: { py: 'roofSnow' } }); // South angled slope
  // Twin dark weathered Soviet stars on the sloped buttress faces (step_8.png).
  k.wallDecal(1.65, 1.65, 'star', -39.18, 1.55, 4.3, PI / 2, { uv: 'raw', seg: 1 });
  k.wallDecal(1.65, 1.65, 'star', -39.18, 1.55, 13.7, PI / 2, { uv: 'raw', seg: 1 });
  // Snow-capped concrete cover pedestal + white wooden pallet out front (step_8.png foreground!).
  k.aabb(-37.2, 0, 12.6, -35.6, 1.02, 14.3, 'concrete', { faceMats: { py: 'roofSnow' } });
  k.trim(0.95, 0.55, 0.14, 'planks', -36.4, 1.02, 13.1);
  k.trim(0.95, 0.12, 0.55, 'planks', -36.4, 1.02, 13.5);

  // ---- TWIN HORIZONTAL WHITE FUEL TANKS (Bare Load Screen right-hand cover, C2) ----
  // Unified solid concrete cradle + inter-tank clip so players can't wedge between the tanks.
  k.aabb(-26.6, 0, 3.8, -22.4, 0.55, 7.6, 'concreteDark');
  k.cyl(0.82, 4.1, 10, 'tank', -24.5, 1.32, 4.65, { axis: 'x' });
  k.cyl(0.82, 4.1, 10, 'tank', -24.5, 1.32, 6.75, { axis: 'x' });
  k.clip(-26.5, 0.55, 4.65, -22.5, 2.15, 6.75, 'tank_gap');
  // Hazard concrete barrier in front of the tanks.
  k.aabb(-28.4, 0, 4.2, -27.7, 0.9, 7.2, 'hazard');

  // ---- TWO GREEN SOVIET UAZ-469 JEEPS (Bare Load Screen foreground!) ----
  // Jeep 1 (east-west, C1/C2):
  k.aabb(-34.0, 0.38, 9.6, -30.0, 1.15, 11.4, 'jeepGreen');
  k.aabb(-33.5, 1.15, 9.7, -31.1, 1.78, 11.3, 'jeepGreen', { faceMats: { py: 'roofSnow', px: 'glass', nx: 'glass', pz: 'glass', nz: 'glass' } });
  k.aabb(-33.8, 0, 9.7, -30.2, 0.38, 11.3, 'rubber', { players: true, bullets: false, sight: false });
  // Jeep 2 (angled NE-SW, D1):
  const jx = -35.5;
  const jz = 17.5;
  const jry = 0.72;
  k.box(3.9, 0.75, 1.75, 'jeepGreen', jx, 0.38, jz, { ry: jry, collide: false });
  k.box(2.3, 0.62, 1.65, 'jeepGreen', jx - 0.3, 1.13, jz + 0.25, { ry: jry, collide: false, faceMats: { py: 'roofSnow', px: 'glass', nx: 'glass' } });
  k.box(2.2, 1.7, 2.2, 'clip', jx, 0, jz, { noRender: true, players: true, bullets: true, sight: true });

  // ---- SW CHECKPOINT BLAST WALL & SW SPAWN BAY (Team 0 Spawn, D1/E1) ----
  k.aabb(-48.5, 0, 23.8, -39.2, 2.6, 24.4, 'concreteDark');
  k.aabb(-30.8, 0, 23.8, -28.0, 2.6, 24.4, 'concreteDark');
  // Cover crates & sandbags flush against perimeter walls in SW Spawn Bay.
  crate(k, -41.6, 33.0, 1.3);
  crate(k, -41.6, 34.4, 1.2);
  k.aabb(-29.2, 0, 27.5, -28.0, 1.1, 30.8, 'sandbag');
  k.aabb(-47.8, 0, 17.2, -45.2, 1.0, 18.0, 'sandbag');
  lampPost(k, -38.8, 22.8, 5.2, true);
  lampPost(k, -32.2, 33.0, 5.2, true);
  lampPost(k, -23.5, 29.0, 5.0, true);
}

// ---------------------------------------------------------------------------------------------
// East Alley, Wooded Sniper Field, Pripyat Monument, Guardhouses & East Gate (A4..D5)
// ---------------------------------------------------------------------------------------------

function eastWoodsAndGate(k: MapKit): void {
  const H = L.eastHill; // 1.0 m elevated East Woods & NE Spawn hillside (step_16_shot_1.png)
  // North-south concrete security retaining wall separating North Building's East Alley from East Woods (x = +13.0).
  // Three wide openings: north (-31.5..-26.5), mid (-19.5..-13.5), south (-6.5..-2.5).
  k.aabb(12.85, 0, -37.0, 13.15, 2.8, -31.5, 'concrete');
  k.aabb(12.85, 0, -26.5, 13.15, 2.8, -19.5, 'concrete');
  k.aabb(12.85, 0, -13.5, 13.15, 2.8, -6.5, 'concrete');

  // Angled white Soviet UAZ utility van seated on the elevated East Woods hillside (B4, y = 1.0).
  const vx = 19.2;
  const vz = -17.5;
  k.box(3.8, 1.55, 1.75, 'sedanGrey', vx, H + 0.38, vz, { ry: -0.72, collide: false, faceMats: { py: 'roofSnow' } });
  k.box(2.1, 1.9, 2.1, 'clip', vx, H, vz, { noRender: true, players: true, bullets: true, sight: true });

  // NE Guard Shelter flush against the north compound wall on the elevated hillside (A4: y0 = 1.0).
  room(k, 20.5, -39.0, 27.0, -35.5, 3.2, 'concrete', {
    y0: H,
    n: [],
    s: [door(23.75, 2.4, 2.5)],
    w: [door(-37.2, 1.8, 2.5)],
    e: [door(-37.2, 1.8, 2.5)],
    inner: 'plaster',
    roof: 'roofSnow',
    floor: 'floor',
  });
  ceilingLamp(k, 23.75, -37.2, H + 3.2, 8, false);

  // ICONIC CANTILEVERED T-SHAPED CONCRETE "ПРИПЯТЬ" MONUMENT WITH SOVIET STAR (step_29_shot_2.png!).
  k.aabb(21.8, 0, -5.6, 26.2, 0.34, -3.4, 'concreteDark', { hide: ['ny'] }); // Base plinth
  k.aabb(23.1, 0.34, -5.1, 24.9, 2.35, -3.9, 'concrete'); // Central pedestal column
  k.aabb(21.2, 2.35, -5.15, 26.8, 3.35, -3.85, 'concrete', { faceMats: { py: 'roofSnow' } }); // Cantilevered horizontal T-bar lintel
  k.trim(1.0, 0.45, 1.05, 'concreteDark', 22.6, 1.95, -4.5); // West cantilever haunch
  k.trim(1.0, 0.45, 1.05, 'concreteDark', 25.4, 1.95, -4.5); // East cantilever haunch
  // Bold "ПРИПЯТЬ" plaques along the cantilevered T-bar + Soviet star on the pedestal (both N & S faces!).
  k.wallDecal(4.6, 0.85, 'pripyat', 24.0, 2.42, -3.83, 0, { uv: 'raw', seg: 1 });
  k.wallDecal(4.6, 0.85, 'pripyat', 24.0, 2.42, -5.17, PI, { uv: 'raw', seg: 1 });
  k.wallDecal(1.1, 1.1, 'star', 24.0, 0.82, -3.88, 0, { uv: 'raw', seg: 1 });
  k.wallDecal(1.1, 1.1, 'star', 24.0, 0.82, -5.12, PI, { uv: 'raw', seg: 1 });

  // East Woods Guardhouse / Electrical Booth flush against the south hillside edge (x = +34.0..+38.2, z = -11.0..-5.8).
  room(k, 34.0, -11.0, 38.2, -5.8, 3.6, 'brick', {
    w: [door(-8.2, 1.8, 2.5)],
    s: [door(36.1, 1.8, 2.5)],
    n: [win(35.1, 37.1, 2.0, 3.1)], // Window rises cleanly above the y = 1.0 plateau behind it
    e: [win(-9.4, -7.2, 1.1, 2.3)],
    inner: 'plaster',
    roof: 'roofSnow',
    floor: 'floor',
  });
  ceilingLamp(k, 36.1, -8.4, 3.6, 8, true);

  // East Checkpoint Gatehouse flush against the SE spur perimeter wall (C5: x = +44.0..+48.5, z = +4.5..+8.0).
  room(k, 44.0, 4.5, 48.5, 8.0, 3.2, 'concrete', {
    n: [door(46.25, 2.0, 2.5)],
    w: [win(5.4, 7.0, 1.0, 2.2)],
    e: [win(5.4, 7.0, 1.0, 2.2)],
    s: [],
    inner: 'plaster',
    roof: 'roofSnow',
    floor: 'floor',
  });
  // Striped checkpoint barrier post at East Gate.
  k.box(0.35, 1.1, 0.35, 'hazard', 44.0, 0, 3.6);
  k.trim(0.12, 0.14, 3.4, 'hazard', 44.0, 1.65, 2.2, { ry: 0.45 });

  // Decorative RC-XD drainage pipe headwall flush against the east fence on the elevated hillside (y = 1.0).
  k.aabb(39.4, H, -25.8, 40.5, H + 1.6, -23.4, 'concreteDark');
  k.cyl(0.55, 1.4, 10, 'steelDark', 39.6, H + 0.65, -24.6, { axis: 'x', collide: false });

  // Snowy pines & natural cover rocks across the East Sniper Field (elevated NE grove on y = 1.0, SE grove on y = 0).
  const eastPines: [number, number, number][] = [
    [23.5, -28.0, 9.2],
    [28.5, -29.5, 10.4],
    [34.0, -27.0, 9.6],
    [36.5, -20.0, 10.0],
    [30.5, -17.5, 8.8],
    [22.5, -21.0, 8.5],
    [24.5, 9.5, 9.4],
    [32.0, 9.0, 10.2],
    [29.0, 17.5, 9.8],
    [33.5, 22.5, 9.0],
    [22.5, 21.5, 8.6],
  ];
  for (const [x, z, h] of eastPines) pine(k, x, z, h, hillY(x, z), true);

  // Low snow-capped boulders, crest cover & sandbag firing positions in East Woods (well spaced >= 3 m).
  k.aabb(18.5, H, -28.0, 20.8, H + 1.25, -25.8, 'concreteDark', { faceMats: { py: 'roofSnow' } });
  k.aabb(29.5, 0, 12.0, 32.0, 1.2, 14.2, 'concreteDark', { faceMats: { py: 'roofSnow' } });
  k.aabb(25.5, 0, 23.0, 28.5, 0.95, 24.0, 'sandbag');
  crate(k, 19.2, -13.0, 1.2, H);
  crate(k, 41.2, -5.8, 1.2, 0);

  lampPost(k, 25.5, -31.8, 5.2, true, H);
  lampPost(k, 27.5, -4.5, 5.2, true, 0);
  lampPost(k, 26.5, 15.0, 5.2, true, 0);
  lampPost(k, 46.5, -3.5, 5.2, true, 0);
}

// ---------------------------------------------------------------------------------------------
// Outside Scenery: Iconic Duga-1 Radar Array, Arched Hangar Roof, Pylons, Forest & Mountains
// ---------------------------------------------------------------------------------------------

function backdropAndDuga(k: MapKit): void {
  // 1. THE DUGA-1 OVER-THE-HORIZON RADAR WALL ("Russian Woodpecker") towering west of the map!
  const dugaX = -68;
  const dugaH = 44;
  for (let z = -66; z <= 66; z += 12) {
    k.wallDecal(12, dugaH, 'duga', dugaX, 0, z, PI / 2, { uv: 'raw', seg: 2 });
    // Heavy steel tower masts & dipole feed cages hanging off the front face (Bare Load Screen detail!).
    k.trim(0.8, dugaH, 0.8, 'steelDark', dugaX - 2.2, 0, z);
    k.trim(4.5, 0.5, 0.5, 'steelDark', dugaX + 1.2, 24, z);
    k.cyl(1.1, 3.2, 8, 'steelLight', dugaX + 3.2, 22.0, z, { collide: false });
    // Iconic glowing red aviation beacons along the top of the Duga array!
    k.glow(dugaX, dugaH + 0.8, z, [1, 0.16, 0.12], 2.2, 'beacon', true);
  }
  k.trim(0.7, 0.7, 140, 'steelDark', dugaX, dugaH - 0.5, 0);
  k.trim(0.5, 0.5, 140, 'steelDark', dugaX + 0.6, 28, 0);
  // High-voltage feeder cables sweeping east from Duga into the NW Transformer Compound & across the East Woods sky (step_8.png & step_16_shot_1.png).
  for (const z of [-30.2, -22.1, -12.0, 6.0, 12.0]) {
    k.trim(26, 0.08, 0.08, 'steelDark', -55, 14.5, z);
  }
  for (const z of [-28.0, -18.0]) {
    k.trim(46, 0.06, 0.06, 'steelDark', 26, 9.8, z);
  }

  // 2. MASSIVE SNOW-COVERED BARREL-VAULTED ARCH HANGAR ROOF outside the West Perimeter (Bird's Eye View).
  k.aabb(-64, 0, 1.4, -42.1, 4.6, 16.6, 'concreteDark', { collide: false, faceMats: { py: 'roofSnow' } });
  k.aabb(-63.5, 4.6, 2.8, -42.1, 6.8, 15.2, 'concrete', { collide: false, faceMats: { py: 'roofSnow' } });
  k.aabb(-63.0, 6.8, 4.8, -42.1, 8.2, 13.2, 'roofSnow', { collide: false });

  // 3. Outside Soviet ops block in the far NW (top-left of Bird's Eye View) & north transformer bay outside North Hall.
  k.aabb(-66, 0, -48, -50, 9.5, -34, 'concreteDark', { collide: false, faceMats: { py: 'roofSnow' } });
  for (let x = -11; x <= 6; x += 3.4) {
    k.aabb(x, 0, -40.5, x + 2.4, 2.8, -37.4, 'transformer', { collide: false, faceMats: { py: 'roofSnow' } });
  }

  // 4. Outside steel lattice transmission pylons (west & east corridors).
  pylon(k, -54, -26, 0, 20, 2.4);
  pylon(k, -56, -4, 0, 20, 2.4);
  pylon(k, 58, -26, 0, 20, 2.4);
  pylon(k, 62, 14, 0, 20, 2.4);

  // 5. Dense snowy Ukrainian pine forest surrounding the perimeter (outside GRID_OUTLINE).
  const ringPines: [number, number][] = [
    [-36, -42], [-22, -44], [-8, -46], [10, -45], [24, -44], [38, -44], [48, -38],
    [48, -26], [52, -16], [56, -12], [58, 10], [48, 16], [46, 26], [44, 34],
    [32, 34], [20, 34], [8, 36], [-4, 42], [-18, 44], [-34, 46], [-48, 42],
    [-54, 28], [-56, -16], [-48, -42],
    [64, -36], [66, -18], [66, 4], [62, 26], [52, 42], [28, 46], [-10, 52], [-46, -52], [16, -54], [44, -52],
  ];
  for (const [x, z] of ringPines) pine(k, x, z, 10 + hash(x, z) * 6, hillY(x, z), false);

  // 6. Distant snow-capped mountains surrounding the rural valley (closer N/E/S, farther W behind Duga).
  k.backdropRing('mountainsFar', 235, 10, 250, 62, -10, 0.25);
  k.backdropRing('mountains', 165, 11, 180, 38, -6, 0.05);
}

// ---------------------------------------------------------------------------------------------
// Map entry point
// ---------------------------------------------------------------------------------------------

export function buildGrid(): MapData {
  const k = new MapKit();
  groundAndPerimeter(k);
  transformerSubstation(k);
  pumpHouse(k);
  northBuilding(k);
  mainRoadAndTrucks(k);
  southBuilding(k);
  boilerShedAndWestYard(k);
  eastWoodsAndGate(k);
  backdropAndDuga(k);

  // ---- Spawns (all inside GRID_OUTLINE, standing on solid floor at exact y, >= 1.5 m clear) ----
  const sp = (x: number, y: number, z: number, yaw = 0): SpawnPoint => ({ x, y, z, yaw });

  // Team 0 (10 spawns): West / South-West Spawn Bay & SW Hangar Yard (facing North / North-East).
  const team0Coords: P2[] = [
    [-39.0, 35.5], [-35.0, 35.5], [-31.0, 35.5],
    [-39.0, 31.0], [-35.0, 31.0], [-31.0, 31.0],
    [-38.5, 26.8], [-31.5, 26.8],
    [-45.0, 21.0], [-39.5, 20.5],
  ];
  const team0 = team0Coords.map(([x, z]) => sp(x, 0, z, yawTo(x, z, 0, 0)));

  // Team 1 (10 spawns): East Woods Hillside (y = 1.0) & East Checkpoint Gate (y = 0, facing West / South-West; every pair > 60 m from team 0).
  const team1Coords: P2[] = [
    [49.5, -2.0], [49.5, 2.0], [45.0, -5.0], [43.0, 0.5], [40.5, -2.5],
    [37.5, -33.0], [33.5, -33.0], [37.5, -23.0], [37.5, -15.5], [30.0, -32.5],
  ];
  const team1 = team1Coords.map(([x, z]) => sp(x, hillY(x, z), z, yawTo(x, z, 0, 0)));

  // FFA (18 spawns): spread across every sector + both second-floor overlooks & elevated East Woods hillside!
  const ffaAt: [number, number, number][] = [
    [-35.0, 0, 34.0], [-44.5, 0, 21.0], [-36.5, 0, 6.0], [-40.0, 0, -10.0],
    [-37.5, 0, -26.0], [-25.5, 0, -24.0], [-16.0, 0, -27.5], [-3.0, 0, -31.0],
    [-1.0, 0, -14.0], [-3.0, L.upper, -10.5], [10.0, 0, -26.0], [21.5, L.eastHill, -32.0],
    [36.5, L.eastHill, -26.0], [46.5, 0, 0.0], [29.0, 0, 4.0], [27.5, 0, 20.5],
    [10.0, L.upper, 9.0], [-15.0, 0, 14.0],
  ];
  const ffa = ffaAt.map(([x, y, z]) => sp(x, y, z, yawTo(x, z, 0, 0)));

  // S&D spawns (8 attackers in SW Spawn Bay, 8 defenders in East Woods Hillside / East Gate).
  const attackers = team0.slice(0, 8);
  const defendersCoords: P2[] = [
    [37.5, -15.5], [37.5, -23.0], [40.5, -2.5], [45.0, -5.0],
    [49.5, 0.0], [33.5, 4.0], [33.0, 15.0], [28.0, 21.0],
  ];
  const defenders = defendersCoords.map(([x, z]) => sp(x, hillY(x, z), z, yawTo(x, z, 0, 0)));

  // ---- Objectives ----
  const P = (id: string, x: number, y: number, z: number, radius: number, team?: 0 | 1): ObjectivePoint =>
    team === undefined ? { id, x, y, z, radius } : { id, x, y, z, radius, team };

  // Domination: A in West Alley beside North Lab, B by Mid Truck (equidistant within ~5%), C on East Woods hillside above Pripyat monument.
  const dom = [
    P('A', -25.5, 0, -5.0, 3),
    P('B', 2.0, 0, 1.2, 3),
    P('C', 28.0, L.eastHill, -13.5, 3),
  ];

  // S&D: A inside North Control Ground Floor, B inside South Office Ground Floor (both > 40 m from attackers).
  const sd = [
    P('A', 0.0, 0, -15.0, 1.6, 1),
    P('B', 10.5, 0, 11.5, 1.6, 1),
  ];

  // Headquarters: 8 classic Grid rotation points across every zone.
  const hq = [
    P('hq1', 2.0, 0, 1.2, 3.0),
    P('hq2', -16.0, 0, -19.0, 3.0),
    P('hq3', 0.0, 0, -15.0, 3.0),
    P('hq4', -15.0, 0, 13.5, 3.0),
    P('hq5', 10.5, 0, 11.5, 3.0),
    P('hq6', -37.5, 0, -26.0, 3.0),
    P('hq7', 28.0, L.eastHill, -13.5, 3.5),
    P('hq8', -15.0, 0, 29.0, 2.5),
  ];

  const hot = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

  return {
    id: 'grid',
    name: 'Grid',
    bounds: GRID_BOUNDS,
    materials: MATERIALS,
    brushes: k.brushes,
    decals: k.decals,
    props: k.props,
    lights: k.lights,
    spawns: { teams: [team0, team1], ffa },
    objectives: { dom, sd, hq },
    modeSpawns: { sd: { attackers, defenders } },
    times: [
      {
        id: 'winter',
        name: 'Winter',
        clock: '16:15',
        sky: 'gr_skyWinter',
        unlit: [1, 1, 1],
        skyRot: 0,
        sunDir: unitVec(-0.78, 0.34, 0.28),
        sun: [1.06, 0.98, 0.88],
        amb: [0.46, 0.5, 0.58],
        fog: [0.74, 0.78, 0.83],
        fogNear: 38,
        fogFar: 175,
        lights: { lamp: 0.55, beacon: 1 },
        glow: 0.55,
      },
      {
        id: 'night',
        name: 'Night',
        clock: '22:40',
        sky: 'gr_skyNight',
        unlit: [0.68, 0.74, 0.86],
        skyRot: PI * 0.4,
        sunDir: unitVec(0.45, 0.42, -0.55),
        sun: [0.34, 0.42, 0.56],
        amb: [0.18, 0.22, 0.32],
        fog: [0.12, 0.16, 0.24],
        fogNear: 18,
        fogFar: 115,
        lights: { lamp: 1.15, beacon: 1.2 },
        glow: 1.15,
      },
    ],
    defaultTime: 'winter',
    hotspots: [
      hot(2.0, 0, 1.2), // Mid Truck / Dom B
      hot(-25.5, 0, -5.0), // West Alley / Dom A
      hot(28.0, L.eastHill, -13.5), // East Woods Hillside / Dom C
      hot(-37.5, 0, -26.0), // NW Transformer Substation
      hot(-35.5, 0, -12.5), // NW Pump House
      hot(-16.0, 0, -19.0), // North Lab
      hot(-3.0, 0, -31.0), // North Loading Hall
      hot(0.0, 0, -15.0), // North Control 1F
      hot(-2.0, L.upper, -10.0), // North Control 2F Overlook
      hot(8.5, L.upper, -11.5), // North East Drop Balcony
      hot(-15.0, 0, 13.5), // South Shower / Locker Hall
      hot(-2.0, 0, 16.0), // South Central Hall
      hot(10.5, 0, 11.5), // South Office 1F
      hot(10.0, L.upper, 9.0), // South Office 2F Overlook
      hot(4.2, L.upper, 8.5), // South West Lower Roof Terrace
      hot(17.7, L.upper, 17.5), // South East Annex Lower Roof Terrace
      hot(-15.0, 0, 29.0), // Boiler Shed
      hot(-35.0, 0, 31.0), // SW Spawn Bay
      hot(46.0, 0, 0.0), // East Checkpoint Gate
    ],
  };
}
