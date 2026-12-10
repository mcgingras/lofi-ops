/**
 * Array (recreation of Black Ops 1's Array, `mp_array`: the snowy Soviet satellite relay and
 * numbers-broadcast station on Mount Yamantau; owner: maps-bo). Traced from the BO1 Prima-style
 * overhead with its A1..E5 grid (512 px, Map_Array_BO.png), cross-checked against the in-game
 * minimap, bird's-eye overview and loading screen; see docs/maps/array-reference.md.
 *
 * Coordinates are written in overhead pixels and converted with `px`/`pz` (0.27 m per pixel,
 * origin at overhead pixel (236, 246), the hub of the giant central parabolic radar dish).
 * Metres, +x east, +z south (north is up on the overhead), yaw 0 faces north (-z).
 *
 *   Roundhouse & Dish   centre (C2/C3): octagonal-footprint concrete ground hall (Domination B,
 *                       numbers-broadcast consoles), wrap-around sniper deck (y = 3.8) reached by
 *                       east and SW-annex stairs, concrete drum and the colossal half-plated
 *                       parabolic radar dish towering overhead
 *   Operations          north-west (B2): two-storey Soviet broadcast building (upper floor 3.8 m,
 *                       interior stairs, south balcony) tucked below the snowy A2/B2 rock ridge
 *   Watchtower          north tip (A3): fenced compound with the elevated sniper tower (y = 4.4)
 *                       overlooking the northern snowfield; steel power pylon beyond the fence
 *   Unfinished Bldg     north-centre (B3): roofless concrete & timber-formwork construction hull
 *   Barracks            south-east (C3/C4): red-brick warehouse with snow-striped ribbed metal
 *                       roof, interior bunks and wall power box (S&D B)
 *   L-Office & Mast     east-centre (C4): communications shed beside the red/white radio mast
 *   NE & East Bunkers   east yard (B4, C4/C5): Soviet concrete vehicle bunkers flanking the east
 *                       plaza (tracked snowcat, horizontal fuel tanks, team 1 Spetsnaz spawn)
 *   Ruins & Fuel Tanks  west flank (C1/C2): roofless bombed-out concrete ruin, Domination A, twin
 *                       cylindrical storage tanks and the west snowy pines
 *   SW Yard & Crane     south-west (D2/E1/E2): secondary parabolic dish, SW Control Annex, tracked
 *                       crawler crane with angled lattice boom, team 0 Black Ops spawn road
 */
import type { Vec3 } from '../math';
import { MapKit, yawTo, type Hole } from './bo-kit';
import { unitVec, type Brush, type MapData, type MaterialDef, type ObjectivePoint, type SpawnPoint } from './types';

const PI = Math.PI;
type P2 = [number, number];
type BrushOpts = Partial<Omit<Brush, 'min' | 'max' | 'mat'>>;

/** Metres per pixel of the 512 px BO1 overhead the layout is traced from. */
export const ARRAY_SCALE = 0.27;
/** Overhead pixel x -> world x (metres). Origin at dish hub (236, 246). */
export const px = (x: number): number => Math.round((x - 236) * ARRAY_SCALE * 1000) / 1000;
/** Overhead pixel y -> world z (metres). Origin at dish hub (236, 246). */
export const pz = (y: number): number => Math.round((y - 246) * ARRAY_SCALE * 1000) / 1000;
const pt = (p: P2): P2 => [px(p[0]), pz(p[1])];

/** Key heights (metres). */
export const ARRAY_LEVELS = {
  /** Roundhouse wrap-around sniper deck and SW Control Annex roof. */
  radarDeck: 3.8,
  /** Operations / Broadcast Building upper floor and balcony. */
  opsUpper: 3.8,
  /** North Sniper Watchtower platform (A3). */
  watchtower: 4.4,
  /** Concrete pedestal top supporting the parabolic dish cradle. */
  pedestal: 8.6,
  /** Lower hub of the giant parabolic radar dish. */
  dishBase: 14.5,
} as const;
const L = ARRAY_LEVELS;
const T = 0.3;

export const ARRAY_BOUNDS = { min: { x: -58, y: -6, z: -52 }, max: { x: 74, y: 42, z: 60 } };

/** Playable outline in 512 px overhead coordinates, clockwise from A3 North Watchtower. */
export const ARRAY_OUTLINE_PX: P2[] = [
  // A3 North Watchtower notch
  [270, 70], [314, 70], [314, 78], [344, 78], [368, 76], [392, 84], [406, 98],
  // A4 -> B4 -> B5 east ridge & access road tip
  [416, 122], [434, 138], [450, 146], [448, 162], [436, 174], [446, 182], [482, 178],
  [478, 200], [492, 232], [482, 244], [460, 254], [438, 260],
  // C5 -> C4 -> C3 south-east ridge past East Bunker & Barracks
  [428, 306], [402, 304], [386, 318], [362, 328], [336, 326], [306, 318], [280, 318],
  [254, 324], [228, 322],
  // D3 -> D2 -> E2 diagonal SW access road flank
  [210, 344], [192, 366], [174, 392], [156, 420], [142, 442], [122, 446],
  // E1 -> D1 south-west spawn yard & western pine ridge
  [92, 446], [76, 434], [74, 404], [52, 390], [44, 366], [56, 344], [60, 322],
  [54, 294], [42, 264], [50, 242], [68, 232], [86, 214], [116, 198], [122, 184],
  // B1 -> B2 -> A2 west cabins & north-west mountain ridge
  [104, 172], [108, 152], [108, 124], [122, 104], [152, 106], [166, 88], [186, 82],
  [212, 92], [244, 96], [270, 86],
];

/** Playable outline in world metres. */
export const ARRAY_OUTLINE: P2[] = ARRAY_OUTLINE_PX.map(pt);

/** Impassable snow-capped rocky mountain ridge behind the Operations Building (A2/B2). */
const NW_ROCK_PX: P2[] = [
  [166, 98], [194, 92], [218, 102], [224, 126], [216, 140], [182, 140], [166, 128],
];
const NW_ROCK: P2[] = NW_ROCK_PX.map(pt);

const MATERIALS: Record<string, MaterialDef> = {
  snow: { texture: 'sm_snow', uvMul: [1 / 5, 1 / 5], segment: 3.5 },
  snowPath: { texture: 'sm_snowDirty', uvMul: [1 / 4, 1 / 4] },
  pave: { texture: 'sm_pave', tint: 0xe4e8ee, uvMul: [1 / 4, 1 / 4] },
  roofSnow: { texture: 'sm_snow', tint: 0xe6eaf0, uvMul: [1 / 4, 1 / 4] },
  roofRib: { texture: 'ar_roofRib', uvMul: [1 / 2.8, 1 / 2.8] },
  rock: { texture: 'sm_rock', uvMul: [1 / 5, 1 / 5] },
  cliff: { texture: 'sm_rock', tint: 0x9aa2aa, uvMul: [1 / 7, 1 / 7] },
  concrete: { texture: 'bo_concrete', tint: 0xb6bcc0, uvMul: [1 / 3, 1 / 3] },
  concreteDark: { texture: 'bo_concrete', tint: 0x848b92, uvMul: [1 / 3, 1 / 3] },
  bunker: { texture: 'ar_bunker', uvMul: [1 / 3.2, 1 / 3.2] },
  siding: { texture: 'ar_siding', uvMul: [1 / 2.6, 1 / 2.6] },
  brick: { texture: 'ar_brick', uvMul: [1 / 2.6, 1 / 2.6] },
  formwork: { texture: 'ar_formwork', uvMul: [1 / 2.6, 1 / 2.6] },
  plaster: { texture: 'nt_plaster', tint: 0xd0cab8, uvMul: [1 / 3, 1 / 3] },
  plasterGreen: { texture: 'nt_plaster', tint: 0x96a69a, uvMul: [1 / 3, 1 / 3] },
  tile: { texture: 'nt_tile', tint: 0x989a94, uvMul: [1 / 2.2, 1 / 2.2] },
  ceiling: { texture: 'bo_concrete', tint: 0x868a8c, uvMul: [1 / 3, 1 / 3] },
  planks: { texture: 'bo_planks', tint: 0xa4988c, uvMul: [1 / 2.4, 1 / 2.4] },
  wood: { texture: 'bo_wood', uvMul: [1 / 1.4, 1 / 1.4] },
  corr: { texture: 'fr_corr', tint: 0x9ca4ac, uvMul: [1 / 2.4, 1 / 2.4] },
  corrRed: { texture: 'fr_corr', tint: 0x9a4236, uvMul: [1 / 2.4, 1 / 2.4] },
  steel: { texture: 'steel', uvMul: [1 / 2.2, 1 / 2.2] },
  steelDark: { texture: 'steel', tint: 0x626a72, uvMul: [1 / 2.2, 1 / 2.2] },
  steelLight: { texture: 'steel', tint: 0xc8ced4, uvMul: [1 / 2.2, 1 / 2.2] },
  grate: { texture: 'sm_grate', uvMul: [1 / 1.8, 1 / 1.8] },
  rail: { texture: 'sm_rail', side: 'double', uvMul: [1 / 1.2, 1 / 1.1] },
  stairs: { texture: 'rust_stairs', tint: 0x98a2ac, uvMul: [1 / 1.2, 1 / 1.2] },
  dish: { texture: 'ar_dish', uvMul: [1 / 3.2, 1 / 3.2] },
  dishTruss: { texture: 'ar_dishTruss', side: 'double', uvMul: [1 / 2.6, 1 / 2.6] },
  numbers: { texture: 'ar_numbers', uvMul: [1, 1] },
  console: { texture: 'sm_console', uvMul: [1 / 2, 1 / 1] },
  screens: { texture: 'sm_screens', emissive: 0.55 },
  cabinet: { texture: 'sm_cabinet', uvMul: [1 / 1.2, 1 / 1.2] },
  glass: { texture: 'bo_glass', tint: 0xb0c4d4, emissive: 0.14 },
  crate: { texture: 'crate', uvMul: [1 / 1.2, 1 / 1.2] },
  barrel: { texture: 'barrel', tint: 0x5c6c4e, uvMul: [2, 1] },
  barrelRed: { texture: 'barrel', tint: 0xa4382c, uvMul: [2, 1] },
  hazard: { texture: 'hazard', uvMul: [1 / 1.2, 1 / 1.2] },
  tank: { texture: 'steel', tint: 0xc4bca8, uvMul: [1 / 3, 1 / 3] },
  tankGrey: { texture: 'steel', tint: 0x9aa2a8, uvMul: [1 / 3, 1 / 3] },
  snowcat: { texture: 'bo_carpaint', tint: 0xd0a244 },
  truck: { texture: 'bo_carpaint', tint: 0x56624c },
  container: { texture: 'container0', uvMul: [1 / 2.4, 1 / 2.4] },
  containerRed: { texture: 'container4', uvMul: [1 / 2.4, 1 / 2.4] },
  rubber: { texture: 'rubber', uvMul: [1 / 0.4, 1 / 0.4] },
  sandbag: { texture: 'bo_sandbag', tint: 0xd0d0cc, uvMul: [1 / 1.6, 1 / 0.9] },
  lattice: { texture: 'sm_lattice', side: 'double' },
  latticeGrey: { texture: 'sm_latticeGrey', side: 'double' },
  chain: { texture: 'fence', side: 'double' },
  sign: { texture: 'sm_sign', emissive: 0.15 },
  pine: { texture: 'sm_pine', side: 'double' },
  mountains: { texture: 'sm_mountains', side: 'double', fog: false, tint: 0xd6dce4 },
  mountainsFar: { texture: 'sm_mountains', side: 'double', fog: false, tint: 0xb4beca },
  lamp: { texture: 'lamp', emissive: 1 },
  beacon: { texture: 'lamp', tint: 0xff4c3c, emissive: 1 },
  clip: { texture: 'none' },
};

// ---------------------------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------------------------

const door = (a: number, w = 2.0, h = 2.6, y0 = 0): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0, y1: y0 + h });
const win = (a0: number, a1: number, y0 = 1.05, y1 = 2.4): Hole => ({ a0, a1, y0, y1 });

function inside(poly: P2[], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i]!;
    const [xj, zj] = poly[j]!;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** Whether world point (x, z) lies inside Array's playable outline. */
export function insideOutline(x: number, z: number): boolean {
  return inside(ARRAY_OUTLINE, x, z);
}

function edgeDist(poly: P2[], x: number, z: number): number {
  let d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j]!;
    const [bx, bz] = poly[i]!;
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return d;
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
  roofFaceNy?: string;
  eave?: number;
  floor?: string;
  t?: number;
  y0?: number;
}

/** Rectangular room: N/S walls full width, W/E walls inset by T (zero overlapping corners). */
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
  if (o.roof !== null) {
    k.aabb(x0 - e, y0 + h, z0 - e, x1 + e, y0 + h + 0.25, z1 + e, o.roof ?? 'roofSnow', {
      faceMats: { ny: o.roofFaceNy ?? 'ceiling' },
    });
  }
  if (o.floor) k.flatDecal(x1 - x0 - 2 * t, z1 - z0 - 2 * t, o.floor, (x0 + x1) / 2, y0 + 0.02, (z0 + z1) / 2, { seg: 4 });
}

function railing(k: MapKit, ax: number, az: number, bx: number, bz: number, y = 0, h = 1.0, clip = false): void {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.1) return;
  const ry = Math.atan2(-(bz - az), bx - ax);
  k.wallDecal(len, h, 'rail', (ax + bx) / 2, y + 0.02, (az + bz) / 2, ry, { seg: Math.max(1, Math.round(len / 3)) });
  if (clip) {
    k.aabb(
      Math.min(ax, bx) - 0.06,
      y,
      Math.min(az, bz) - 0.06,
      Math.max(ax, bx) + 0.06,
      y + h,
      Math.max(az, bz) + 0.06,
      'clip',
      { noRender: true, players: true, bullets: false, sight: false, tag: 'rail' },
    );
  }
}

function crate(k: MapKit, x: number, z: number, s = 1.2, y = 0): void {
  k.box(s, s, s, 'crate', x, y, z, { uv: 'raw' });
}

function barrels(k: MapKit, pts: [number, number][], mat = 'barrel'): void {
  for (const [x, z] of pts) k.cyl(0.32, 0.92, 8, mat, x, 0.46, z);
}

function lampPost(k: MapKit, x: number, z: number, h = 5.0): void {
  k.box(0.16, h, 0.16, 'steelDark', x, 0, z);
  k.trim(0.65, 0.12, 0.3, 'steel', x, h - 0.1, z);
  k.trim(0.42, 0.06, 0.2, 'lamp', x, h - 0.18, z);
  k.light(x, h - 0.45, z, [1.25, 1.15, 0.95], 13, 'lamp');
  k.glow(x, h - 0.28, z, [1, 0.9, 0.72], 1.3, 'lamp');
}

function ceilingLamp(k: MapKit, x: number, z: number, y: number, r = 9): void {
  k.trim(1.2, 0.06, 0.22, 'lamp', x, y - 0.1, z);
  k.light(x, y - 0.45, z, [1.15, 1.12, 1.0], r, 'lamp');
}

/** A snow-laden Ural spruce: crossed cards (render only) and optional colliding trunk. */
function pine(k: MapKit, x: number, z: number, h: number, y = 0, collide = false): void {
  const w = h * 0.48;
  const r = hash(x, z) * PI;
  k.wallDecal(w, h, 'pine', x, y + 0.02, z, r, { uv: 'raw', seg: 1 });
  k.wallDecal(w, h, 'pine', x, y + 0.02, z, r + PI / 2, { uv: 'raw', seg: 1 });
  if (collide) k.box(0.44, 2.2, 0.44, 'clip', x, y, z, { noRender: true });
}

/** Lattice tower mast: four alpha-cut faces round a square section. */
function mast(k: MapKit, x: number, z: number, y0: number, h: number, w: number, mat = 'lattice'): void {
  for (const [dx, dz, ry] of [[0, -w / 2, 0], [0, w / 2, PI], [-w / 2, 0, PI / 2], [w / 2, 0, -PI / 2]] as const) {
    k.wallDecal(w, h, mat, x + dx, y0 + 0.02, z + dz, ry, { uv: 'raw', seg: 2 });
  }
}

// ---------------------------------------------------------------------------------------------
// Ground, roads, perimeter clip, rocky ridges
// ---------------------------------------------------------------------------------------------

function groundAndRoads(k: MapKit): void {
  // Single seamless snowy plateau extending far beyond the perimeter (zero seam z-fighting).
  k.aabb(-180, -2, -180, 180, 0, 180, 'snow', { hide: ['ny'] });

  // Traced snowy access roads & concrete yards (non-overlapping decals strictly outside buildings).
  const road = (w: number, d: number, x: number, z: number, ry = 0, mat = 'snowPath') =>
    k.flatDecal(w, d, mat, x, 0.012, z, { ry, seg: Math.max(2, Math.round(Math.max(w, d) / 5)) });

  // South-west Team 0 spawn access road sweeping up past the Crane & Secondary Dish
  road(5.2, 18, -30, 44, -0.45);
  road(5.0, 14, -18, 26, -0.58);
  // West loop road between Twin Fuel Tanks, Secondary Dish and Ruined Building
  road(4.8, 18, -33.5, 12, 0.12);
  road(4.6, 14, -22.5, -1.5, -0.42);
  // Central road north of Roundhouse (between Roundhouse and Operations)
  road(28, 4.6, -2.0, -12.0, 0);
  // Northern ridge track past Watchtower toward NE Bunker
  road(32, 4.4, 15.0, -29.5, 0.14);
  road(20, 4.2, 40.0, -24.0, 0.28);
  // South-center road south of Roundhouse & Barracks
  road(28, 4.4, 7.0, 14.5, 0.1);
  road(22, 4.4, 30.0, 18.8, -0.15);
  // East paved plaza around Snowcat, horizontal fuel tanks & Bunkers
  road(18, 11.5, 44.5, -4.5, 0, 'pave');
  // East access road heading out to Team 1 spawn tip (C5)
  road(14, 4.6, 58.0, -2.5, -0.12);
}

function edgeAndRidges(k: MapKit): void {
  const b = ARRAY_BOUNDS;
  // Airtight player clip covering every cell outside ARRAY_OUTLINE.
  for (const r of raster(b.min.x, b.min.z, b.max.x, b.max.z, 1.0, (x, z) => !insideOutline(x, z))) {
    k.clip(r.x0, b.min.y, r.z0, r.x1, 18, r.z1, 'perimeter');
  }
  k.perimeter(b, 18, 0.5);

  // Perimeter chain-link fence segments along the boundary (render only; clip is the real stop).
  const P = ARRAY_OUTLINE;
  for (let i = 0; i < P.length; i++) {
    const [ax, az] = P[i]!;
    const [bx, bz] = P[(i + 1) % P.length]!;
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 1.5) continue;
    const ry = Math.atan2(-(bz - az), bx - ax);
    k.wallDecal(len, 2.3, 'chain', (ax + bx) / 2, 0.02, (az + bz) / 2, ry, { seg: Math.max(1, Math.round(len / 4)) });
  }

  // A2/B2 snow-capped rocky mountain ridge behind the Operations Building (solid + clip above).
  const xs = NW_ROCK.map((p) => p[0]);
  const zs = NW_ROCK.map((p) => p[1]);
  const rx0 = Math.floor(Math.min(...xs));
  const rx1 = Math.ceil(Math.max(...xs));
  const rz0 = Math.floor(Math.min(...zs));
  const rz1 = Math.ceil(Math.max(...zs));
  const rockIn = (x: number, z: number) => inside(NW_ROCK, x, z);
  const rockLv = (x: number, z: number) => {
    const d = edgeDist(NW_ROCK, x, z);
    return Math.min(6.0, Math.max(2.4, Math.round((2.2 + d * 0.75 + hash(Math.round(x / 2), Math.round(z / 2)) * 0.8) / 0.8) * 0.8));
  };
  for (const r of raster(rx0, rz0, rx1, rz1, 1.5, rockIn, rockLv)) {
    k.aabb(r.x0, 0, r.z0, r.x1, r.level, r.z1, 'rock', { hide: ['ny'], faceMats: { py: 'snow' } });
  }
  for (const r of raster(rx0, rz0, rx1, rz1, 1.5, rockIn)) {
    k.clip(r.x0, 1.2, r.z0, r.x1, 16, r.z1, 'rock');
  }
  // Spruces growing atop the A2/B2 rocky ridge (render only).
  for (const [pxx, pyy, h] of [[176, 114, 7.5], [194, 108, 8.5], [208, 122, 7.0], [186, 128, 6.5]] as const) {
    const [x, z] = pt([pxx, pyy]);
    pine(k, x, z, h, rockLv(x, z) - 0.1, false);
  }
}

// ---------------------------------------------------------------------------------------------
// Centre: Roundhouse, SW Control Annex & Colossal Parabolic Radar Dish
// ---------------------------------------------------------------------------------------------

function roundhouseAndDish(k: MapKit): void {
  const D = L.radarDeck; // 3.8 m
  const slabLo = D - 0.25; // 3.55 m

  // Ground-floor Roundhouse hall (x: -9.5..8.5, z: -9.0..9.0), walls up to underside of deck (3.55).
  room(k, -9.5, -9.0, 8.5, 9.0, slabLo, 'bunker', {
    n: [door(-0.5, 2.6, 2.7), win(-7.4, -4.0, 1.1, 2.5), win(3.0, 6.4, 1.1, 2.5)],
    s: [door(-0.5, 2.6, 2.7), win(-7.4, -4.0, 1.1, 2.5), win(3.0, 6.4, 1.1, 2.5)],
    w: [door(0, 2.4, 2.7), win(-6.8, -3.4, 1.1, 2.5), win(3.4, 6.8, 1.1, 2.5)],
    e: [door(0, 2.4, 2.7), win(-6.8, -3.4, 1.1, 2.5), win(3.4, 6.8, 1.1, 2.5)],
    inner: 'plasterGreen',
    roof: null,
    floor: 'tile',
  });

  // Four structural piers inside the Roundhouse hall with Soviet numbers-broadcast consoles flush against them.
  for (const [cx, cz] of [[-4.8, -4.4], [3.8, -4.4], [-4.8, 4.4], [3.8, 4.4]] as const) {
    k.aabb(cx - 0.55, 0, cz - 0.55, cx + 0.55, slabLo, cz + 0.55, 'concreteDark');
  }
  // Numbers-station tape racks & tactical consoles flush to the piers (0 m gap: zero traps!).
  k.aabb(-4.25, 0, -5.0, -3.45, 2.1, -3.8, 'numbers', { uv: 'raw' });
  k.aabb(2.45, 0, -5.0, 3.25, 2.1, -3.8, 'numbers', { uv: 'raw' });
  k.aabb(-4.25, 0, 3.8, -3.45, 1.05, 5.0, 'console', { faceMats: { py: 'steel' } });
  k.aabb(2.45, 0, 3.8, 3.25, 1.05, 5.0, 'console', { faceMats: { py: 'steel' } });
  // Glowing tactical screens on the inner north-west & south-east corner walls.
  k.wallDecal(2.6, 1.4, 'screens', -6.8, 1.2, -8.68, 0, { uv: 'raw', seg: 1 });
  k.wallDecal(2.6, 1.4, 'screens', 5.8, 1.2, 8.68, PI, { uv: 'raw', seg: 1 });

  for (const [lx, lz] of [[-5.5, 0], [4.5, 0], [-0.5, -5.2], [-0.5, 5.2]] as const) {
    ceilingLamp(k, lx, lz, slabLo, 10);
  }

  // Upper Radar Deck (y = 3.55..3.80): full 18 x 18 m snow-dusted sniper deck around the central pedestal.
  k.aabb(-9.5, slabLo, -9.0, 8.5, D, 9.0, 'roofSnow', { faceMats: { ny: 'ceiling', px: 'concreteDark', nx: 'concreteDark', pz: 'concreteDark', nz: 'concreteDark' } });

  // Low corner parapets on the Radar Deck with wide open drop edges on N, S, W, E (NavGrid drops).
  k.aabb(-9.5, D, -9.0, -5.5, D + 0.95, -8.7, 'concreteDark');
  k.aabb(4.5, D, -9.0, 8.5, D + 0.95, -8.7, 'concreteDark');
  k.aabb(-9.5, D, 8.7, -5.5, D + 0.95, 9.0, 'concreteDark');
  k.aabb(4.5, D, 8.7, 8.5, D + 0.95, 9.0, 'concreteDark');
  k.aabb(-9.5, D, -8.7, -9.2, D + 0.95, -5.0, 'concreteDark');
  k.aabb(8.2, D, 4.5, 8.5, D + 0.95, 8.7, 'concreteDark');

  // Rooftop HVAC units on the Radar Deck (matching Overview Array BO.png; >= 2.0 m clear on all sides).
  k.aabb(-8.2, D, 1.2, -6.4, D + 1.25, 3.6, 'steelLight', { faceMats: { py: 'roofSnow' } });
  k.aabb(5.4, D, -7.2, 7.2, D + 1.25, -4.8, 'steelLight', { faceMats: { py: 'roofSnow' } });

  // East Exterior Steel Stairwell up to the Radar Deck (x: 8.5..10.5, rising +z from z=-8.8 to -2.8).
  k.stairs(8.5, 0, -8.8, 10.5, D, -2.8, '+z', 'stairs', 18);
  k.aabb(8.5, slabLo, -2.8, 10.5, D, -0.6, 'grate', { faceMats: { ny: 'steelDark' } });
  railing(k, 10.5, -2.8, 10.5, -0.6, D, 1.0, false);
  railing(k, 8.5, -0.6, 10.5, -0.6, D, 1.0, false);

  // SW Control Annex (x: -18.5..-9.5, z: 9.0..17.0, roof flush with Radar Deck at y = 3.8).
  room(k, -18.5, 9.0, -9.5, 17.0, slabLo, 'siding', {
    n: [win(-16.8, -14.0, 1.05, 2.3)],
    s: [door(-14.0, 2.2, 2.6), win(-17.4, -15.6, 1.05, 2.3)],
    w: [door(13.0, 2.2, 2.6), win(9.8, 11.4, 1.05, 2.3)],
    e: [door(13.0, 2.2, 2.6)],
    inner: 'plaster',
    roof: null,
    floor: 'tile',
  });
  k.aabb(-18.5, slabLo, 9.0, -9.5, D, 17.0, 'roofSnow', { faceMats: { ny: 'ceiling', px: 'concrete', nx: 'concrete', pz: 'concrete', nz: 'concrete' } });
  // Annex interior console & lighting.
  k.aabb(-18.2, 0, 9.3, -15.4, 1.0, 10.2, 'console', { faceMats: { py: 'steel' } });
  ceilingLamp(k, -14.0, 13.0, slabLo, 9);
  // Roof HVAC unit on Annex (clear of walkways).
  k.aabb(-17.2, D, 10.2, -15.4, D + 1.1, 12.2, 'steelLight', { faceMats: { py: 'roofSnow' } });

  // Upper Deck Bridge linking SW Control Annex roof directly to the Roundhouse Deck.
  k.aabb(-12.5, slabLo, 5.6, -9.5, D, 9.0, 'grate', { faceMats: { ny: 'steelDark' } });
  railing(k, -12.5, 5.6, -12.5, 9.0, D, 1.0, false);

  // Exterior Stairs on south wall of SW Control Annex (x: -18.5..-12.5, z: 17.0..19.0, rising +x).
  k.stairs(-18.5, 0, 17.0, -12.5, D, 19.0, '+x', 'stairs', 18);
  k.aabb(-12.5, slabLo, 17.0, -9.5, D, 19.0, 'grate', { faceMats: { ny: 'steelDark' } });
  railing(k, -12.5, 19.0, -9.5, 19.0, D, 1.0, false);
  railing(k, -9.5, 17.0, -9.5, 19.0, D, 1.0, false);

  // ---- Central Concrete Pedestal Drum (y = 3.8 .. 8.6, r = 4.4) ----
  const hx = -0.5;
  const hz = 0;
  k.cyl(4.3, L.pedestal - D, 16, 'concreteDark', hx, (D + L.pedestal) / 2, hz);
  // Top cap ring & steel turntable collar (render only, well above player reach).
  k.cyl(4.5, 0.45, 16, 'concrete', hx, L.pedestal + 0.25, hz, { collide: false });
  k.cyl(3.6, 1.1, 14, 'steelDark', hx, L.pedestal + 1.05, hz, { collide: false });

  // Tall elevator / stair shaft tower rising beside the NE quadrant of the pedestal (Overview Array BO.png).
  k.aabb(3.8, D, -5.0, 5.8, 16.4, -3.0, 'concreteDark');
  k.aabb(3.7, 16.4, -5.1, 5.9, 17.0, -2.9, 'steelDark', { collide: false });

  // ---- Steel A-Frame Trunnion & Cradle (y = 9.5 .. 15.0, collide: false) ----
  for (const sx of [-2.4, 2.4]) {
    for (const sz of [-1.8, 1.8]) {
      k.trim(0.55, 5.8, 0.55, 'steelDark', hx + sx, 9.6, hz + sz);
    }
  }
  // Cross beams & semicircular elevation gear housing.
  k.trim(5.4, 0.65, 0.65, 'steelDark', hx, 12.2, hz - 1.8);
  k.trim(5.4, 0.65, 0.65, 'steelDark', hx, 12.2, hz + 1.8);
  k.trim(5.6, 0.75, 4.2, 'steelDark', hx, 14.2, hz);
  k.cyl(3.8, 0.5, 14, 'steel', hx, 13.4, hz, { axis: 'x', collide: false });

  // ---- The Colossal Parabolic Radar Dish (y = 14.5 .. 28.5, ~28 m diameter, collide: false) ----
  // Central hub dish base (y = 15.0 .. 15.6).
  k.cyl(4.6, 0.55, 16, 'dish', hx, 15.3, hz, { collide: false });
  // 12 radial parabolic sectors in two stepped concentric tiers: 8 plated white/red panels,
  // 4 open steel lattice truss bays (faithful to BO1 Array's under-construction dish!).
  const openSectors = new Set([1, 4, 7, 10]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    const isOpen = openSectors.has(i);
    // Mid parabolic tier (r = 7.2 m, y = 16.4 .. 18.2)
    const mx = hx + Math.cos(a) * 7.2;
    const mz = hz + Math.sin(a) * 7.2;
    if (isOpen) {
      k.wallDecal(4.0, 2.4, 'dishTruss', mx, 16.2, mz, -a + PI / 2, { seg: 1 });
    } else {
      k.trim(4.2, 0.42, 4.4, 'dish', mx, 16.5, mz, { ry: -a, uv: 'raw' });
    }
    // Outer parabolic rim tier (r = 11.8 m, y = 19.2 .. 22.8)
    const ox = hx + Math.cos(a) * 11.8;
    const oz = hz + Math.sin(a) * 11.8;
    if (isOpen) {
      k.wallDecal(6.2, 3.6, 'dishTruss', ox, 19.2, oz, -a + PI / 2, { seg: 1 });
    } else {
      k.trim(4.6, 0.48, 5.8, 'dish', ox, 19.3, oz, { ry: -a, uv: 'raw' });
      // Upright rim truss ring framing the dish perimeter
      k.wallDecal(6.2, 3.4, 'dishTruss', hx + Math.cos(a) * 13.9, 19.8, hz + Math.sin(a) * 13.9, -a + PI / 2, { seg: 1 });
    }
    // Radial steel rib girder from hub to rim
    const rx = hx + Math.cos(a) * 8.6;
    const rz = hz + Math.sin(a) * 8.6;
    k.trim(10.0, 0.35, 0.35, 'steelDark', rx, 17.8, rz, { ry: -a });
  }

  // Central feed-horn tripod & aviation warning beacon atop the dish.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2 + 0.3;
    const sx = hx + Math.cos(a) * 3.0;
    const sz = hz + Math.sin(a) * 3.0;
    k.trim(0.32, 9.6, 0.32, 'steel', sx, 15.6, sz);
    k.trim(2.8, 0.28, 0.28, 'steel', hx + Math.cos(a) * 1.6, 25.0, hz + Math.sin(a) * 1.6, { ry: -a });
  }
  k.cyl(0.85, 2.2, 10, 'steelLight', hx, 26.2, hz, { collide: false });
  k.cyl(0.2, 2.4, 6, 'corrRed', hx, 28.4, hz, { collide: false });
  k.glow(hx, 29.8, hz, [1, 0.22, 0.16], 2.4, 'beacon', true);
  k.light(hx, 28.8, hz, [1.2, 0.25, 0.18], 10, 'beacon');

  // Deck lights so the sniper walkway glows nicely at dusk.
  k.light(hx - 6.8, D + 2.6, hz - 6.4, [1.15, 1.05, 0.9], 10, 'lamp');
  k.light(hx + 6.4, D + 2.6, hz + 6.2, [1.15, 1.05, 0.9], 10, 'lamp');
}

// ---------------------------------------------------------------------------------------------
// North-West: Two-Storey Operations / Broadcast Building & Wooden Guard Cabins (A2/B1/B2)
// ---------------------------------------------------------------------------------------------

function operationsAndCabins(k: MapKit): void {
  const U = L.opsUpper; // 3.8 m
  const H = 7.4;

  // B2 Two-Storey Operations / Broadcast Building (x: -20.5..-4.5, z: -24.5..-15.0).
  room(k, -20.5, -24.5, -4.5, -15.0, H, 'siding', {
    n: [
      door(-12.5, 2.2, 2.6),
      win(-18.6, -15.8, 1.05, 2.4),
      win(-9.4, -6.4, 1.05, 2.4),
      win(-18.6, -15.4, U + 1.0, U + 2.4),
      win(-10.0, -6.2, U + 1.0, U + 2.4),
    ],
    s: [
      door(-16.0, 2.2, 2.6),
      door(-8.5, 2.2, 2.6),
      win(-13.6, -11.0, 1.05, 2.4),
      win(-18.8, -15.6, U + 1.0, U + 2.4),
      win(-14.0, -11.2, U + 1.0, U + 2.4),
      door(-8.5, 2.2, 2.6, U), // Upper door onto South Sniper Balcony!
    ],
    w: [
      door(-19.8, 2.0, 2.6),
      win(-17.4, -15.8, 1.05, 2.4),
      win(-22.8, -20.0, U + 1.0, U + 2.4),
      win(-18.4, -16.0, U + 1.0, U + 2.4),
    ],
    e: [
      door(-19.8, 2.0, 2.6),
      win(-23.2, -21.4, 1.05, 2.4),
      win(-23.0, -20.2, U + 1.0, U + 2.4),
      win(-18.4, -16.0, U + 1.0, U + 2.4),
    ],
    inner: 'plaster',
    roof: 'roofSnow',
    floor: 'tile',
  });

  // Interior upper floor slabs (y = 3.55..3.80), strictly inset inside walls, leaving stairwell cutout.
  // Stairwell occupies x: -18.2..-12.2, z: -24.2..-22.0.
  k.aabb(-20.2, U - 0.25, -22.0, -4.8, U, -15.3, 'concrete', { faceMats: { ny: 'ceiling', py: 'planks' } });
  k.aabb(-12.2, U - 0.25, -24.2, -4.8, U, -22.0, 'concrete', { faceMats: { ny: 'ceiling', py: 'planks' } });
  // Interior stairs rising +x from (-18.2, 0) to (-12.2, 3.8).
  k.stairs(-18.2, 0, -24.2, -12.2, U, -22.2, '+x', 'stairs', 18);
  railing(k, -18.4, -22.0, -12.2, -22.0, U, 1.0, true);

  // Exterior South Sniper Balcony (y = 3.55..3.80, open drop edge facing south onto clean snow).
  k.aabb(-11.2, U - 0.25, -15.0, -5.8, U, -13.0, 'grate', { faceMats: { ny: 'steelDark' } });
  railing(k, -11.2, -15.0, -11.2, -13.0, U, 1.0, false);
  railing(k, -5.8, -15.0, -5.8, -13.0, U, 1.0, false);
  // Two steel posts supporting the balcony corners.
  k.box(0.22, U - 0.25, 0.22, 'steelDark', -11.0, 0, -13.2);
  k.box(0.22, U - 0.25, 0.22, 'steelDark', -6.0, 0, -13.2);

  // Interior furniture: Soviet broadcast consoles & tape racks (flush against walls).
  k.aabb(-12.0, 0, -16.1, -10.2, 2.0, -15.3, 'numbers', { uv: 'raw' });
  k.aabb(-6.2, 0, -24.2, -4.8, 1.0, -21.4, 'console', { faceMats: { py: 'steel' } });
  k.aabb(-19.8, U, -16.2, -17.0, U + 1.0, -15.3, 'console', { faceMats: { py: 'steel' } });
  k.aabb(-6.2, U, -19.2, -4.8, U + 1.9, -16.6, 'cabinet');

  // Roof vent & small comm dish (render only).
  k.trim(1.4, 0.9, 1.4, 'steelLight', -16.5, H + 0.25, -20.0);
  k.cyl(0.2, 2.6, 6, 'steel', -7.2, H + 1.55, -21.6, { collide: false });
  k.cyl(1.1, 0.25, 10, 'dish', -7.2, H + 2.8, -21.4, { axis: 'z', collide: false });

  ceilingLamp(k, -16.0, -18.5, U - 0.25, 9);
  ceilingLamp(k, -8.5, -18.5, U - 0.25, 9);
  ceilingLamp(k, -15.5, -18.5, H, 9);
  ceilingLamp(k, -8.5, -18.5, H, 9);

  // A2/B1 Two Wooden Guard Cabins (traced at px 118..140, 114..148 -> world x: -31.5..-26.0, z: -34.5..-24.0).
  room(k, -31.2, -34.2, -26.0, -29.8, 3.0, 'planks', {
    e: [door(-32.0, 1.8, 2.5)],
    s: [door(-28.6, 1.8, 2.5)],
    w: [win(-33.0, -31.0, 1.0, 2.2)],
    inner: 'wood',
    roof: 'roofSnow',
    floor: 'planks',
  });
  room(k, -31.2, -27.6, -26.0, -23.2, 3.0, 'planks', {
    e: [door(-25.4, 1.8, 2.5)],
    n: [door(-28.6, 1.8, 2.5)],
    w: [win(-26.4, -24.4, 1.0, 2.2)],
    inner: 'wood',
    roof: 'roofSnow',
    floor: 'planks',
  });
}

// ---------------------------------------------------------------------------------------------
// North: Sniper Watchtower Compound & Power Pylon (A3)
// ---------------------------------------------------------------------------------------------

function northWatchtower(k: MapKit): void {
  const W = L.watchtower; // 4.4 m

  // Concrete pad under the A3 Watchtower compound (px 270..314, 70..104 -> x: 9.8..20.4, z: -46.8..-38.4).
  k.flatDecal(10.0, 8.0, 'pave', 15.1, 0.015, -42.6, { seg: 3 });

  // Low concrete & sandbag perimeter cover walls on the compound corners (wide 3 m openings everywhere).
  k.aabb(10.0, 0, -46.6, 12.6, 0.95, -46.0, 'sandbag');
  k.aabb(17.8, 0, -46.6, 20.4, 0.95, -46.0, 'sandbag');
  k.aabb(10.0, 0, -42.0, 10.6, 0.95, -39.0, 'sandbag');
  k.aabb(19.8, 0, -42.0, 20.4, 0.95, -39.0, 'sandbag');

  // Sniper Watchtower Platform (x: 13.0..17.2, z: -45.4..-41.2, y = 4.15..4.40).
  k.aabb(13.0, W - 0.25, -45.4, 17.2, W, -41.2, 'grate', { faceMats: { ny: 'steelDark' } });
  // Four corner structural steel legs (wide 3.6 m walk-through underneath!).
  for (const [lx, lz] of [[13.15, -45.25], [17.05, -45.25], [13.15, -41.35], [17.05, -41.35]] as const) {
    k.box(0.28, W - 0.25, 0.28, 'steelDark', lx, 0, lz);
  }
  // Roof canopy on four slim corner posts (y = 7.4).
  for (const [lx, lz] of [[13.15, -45.25], [17.05, -45.25], [13.15, -41.35], [17.05, -41.35]] as const) {
    k.trim(0.18, 3.0, 0.18, 'steelDark', lx, W, lz);
  }
  k.aabb(12.8, W + 3.0, -45.6, 17.4, W + 3.25, -41.0, 'roofSnow', { faceMats: { ny: 'steelDark' }, collide: false });

  // Waist-high sniper parapet on N and W sides; open drop gap on E side (NavGrid drop!).
  k.aabb(13.0, W, -45.4, 17.2, W + 0.95, -45.1, 'sandbag');
  k.aabb(13.0, W, -45.1, 13.3, W + 0.95, -41.2, 'sandbag');
  railing(k, 13.0, -41.2, 14.2, -41.2, W, 1.0, false);
  railing(k, 16.0, -41.2, 17.2, -41.2, W, 1.0, false);

  // Straight wide exterior staircase rising north (-z) from z = -34.4 (y=0) to z = -41.2 (y=4.4).
  k.stairs(14.2, 0, -41.2, 16.0, W, -34.4, '-z', 'stairs', 20);

  k.light(15.1, W + 2.5, -43.3, [1.2, 1.1, 0.9], 10, 'lamp');
  k.glow(15.1, W + 2.8, -43.3, [1, 0.9, 0.72], 1.1, 'lamp');

  // Towering Steel Power Pylon north of the compound outside the fence (A3, Overview Array BO.png).
  mast(k, 15.5, -57.5, 0, 26, 3.2, 'latticeGrey');
  k.trim(12.0, 0.35, 0.35, 'steelDark', 15.5, 19.5, -57.5);
  k.trim(9.6, 0.35, 0.35, 'steelDark', 15.5, 24.0, -57.5);
  // Overhead power cables stretching east-west across the northern mountainside.
  for (const [y, z] of [[19.5, -57.5], [24.0, -57.5], [19.5, -55.0]] as const) {
    k.trim(160, 0.08, 0.08, 'steelDark', 15.5, y, z);
  }
}

// ---------------------------------------------------------------------------------------------
// East Half: Unfinished Bldg (B3), L-Office & Mast (C4), Red-Brick Barracks (C3/C4), Bunkers
// ---------------------------------------------------------------------------------------------

function eastBuildings(k: MapKit): void {
  // ---- B3 Unfinished Roofless Concrete & Formwork Building (x: 9.5..23.5, z: -21.5..-14.5) ----
  room(k, 9.5, -21.5, 23.5, -14.5, 3.5, 'formwork', {
    n: [door(16.5, 2.4, 2.6), win(11.2, 14.0, 1.0, 2.4), win(19.0, 21.8, 1.0, 2.4)],
    s: [door(16.5, 2.4, 2.6), win(11.2, 14.0, 1.0, 2.4), win(19.0, 21.8, 1.0, 2.4)],
    w: [door(-18.0, 2.4, 2.6)],
    e: [door(-18.0, 2.4, 2.6)],
    inner: 'concreteDark',
    roof: null,
    floor: 'concrete',
  });
  // Overhead exposed construction joists (render only).
  for (const x of [11.5, 14.5, 17.5, 20.5]) {
    k.trim(0.24, 0.28, 7.2, 'wood', x, 3.52, -18.0);
  }
  crate(k, 11.4, -20.2, 1.1);
  crate(k, 21.6, -15.8, 1.1);

  // ---- C4 L-Office / Comms Workshop & Red/White Radio Mast (x: 25.0..33.0, z: -9.5..-2.5) ----
  room(k, 25.0, -9.5, 33.0, -2.5, 3.6, 'siding', {
    n: [door(29.0, 2.0, 2.6)],
    s: [door(29.0, 2.0, 2.6), win(26.0, 27.4, 1.05, 2.3)],
    w: [door(-6.0, 2.0, 2.6)],
    e: [door(-6.0, 2.0, 2.6)],
    inner: 'plasterGreen',
    roof: 'roofSnow',
    floor: 'tile',
  });
  k.aabb(25.3, 0, -9.2, 27.6, 1.0, -8.3, 'console', { faceMats: { py: 'steel' } });
  ceilingLamp(k, 29.0, -6.0, 3.6, 8);

  // Iconic Red/White Lattice Radio Mast beside the L-Office (Bare Load Screen Array BO.jpg).
  k.aabb(21.4, 0, -3.4, 23.2, 0.45, -1.6, 'concreteDark');
  mast(k, 22.3, -2.5, 0.45, 18.0, 1.2, 'lattice');
  k.glow(22.3, 18.8, -2.5, [1, 0.2, 0.15], 1.6, 'beacon', true);
  k.light(22.3, 18.2, -2.5, [1.2, 0.25, 0.18], 7, 'beacon');

  // ---- C3/C4 Red-Brick Barracks / Warehouse (x: 18.0..34.0, z: 6.0..15.2) ----
  room(k, 18.0, 6.0, 34.0, 15.2, 4.6, 'brick', {
    n: [door(22.5, 2.2, 2.6), door(30.5, 2.2, 2.6), win(25.2, 28.0, 1.1, 2.4)],
    s: [door(26.0, 2.4, 2.6), win(20.0, 23.0, 1.1, 2.4), win(29.0, 32.0, 1.1, 2.4)],
    w: [door(10.6, 2.2, 2.6), win(7.2, 8.8, 1.1, 2.4), win(12.4, 14.0, 1.1, 2.4)],
    e: [door(10.6, 2.2, 2.6), win(7.2, 8.8, 1.1, 2.4), win(12.4, 14.0, 1.1, 2.4)],
    inner: 'plaster',
    roof: 'roofRib',
    floor: 'planks',
  });
  // Interior Soviet bunk beds, table, lockers & Easter-egg wall power box (flush against walls).
  for (const x of [19.4, 32.6]) {
    k.box(0.95, 1.35, 2.1, 'steelDark', x, 0, 7.6);
  }
  k.box(2.2, 0.85, 1.0, 'wood', 26.0, 0, 7.2);
  k.aabb(18.3, 0, 13.0, 20.6, 1.9, 14.9, 'cabinet');
  k.trim(0.55, 0.7, 0.12, 'hazard', 29.0, 1.3, 14.82); // wall power box!
  ceilingLamp(k, 22.5, 10.6, 4.6, 10);
  ceilingLamp(k, 29.5, 10.6, 4.6, 10);

  // ---- B4 North-East Sloped Concrete Bunker Garage (x: 32.5..45.0, z: -19.5..-12.5) ----
  room(k, 32.5, -19.5, 45.0, -12.5, 3.8, 'bunker', {
    n: [win(35.0, 38.0, 1.2, 2.3), win(40.0, 42.5, 1.2, 2.3)],
    s: [door(38.8, 3.8, 2.8)], // Wide garage roll-up bay facing East Plaza!
    w: [door(-16.0, 2.2, 2.6)],
    e: [door(-16.0, 2.2, 2.6)],
    inner: 'concrete',
    roof: 'roofSnow',
    floor: 'concreteDark',
  });
  // Chimney stack & decorative concrete flank buttresses (render only, zero trap pockets).
  k.cyl(0.22, 1.8, 8, 'steelDark', 34.4, 4.95, -14.0, { collide: false });
  k.aabb(32.8, 0, -19.2, 34.8, 1.0, -18.2, 'wood');
  barrels(k, [[43.6, -18.4], [44.2, -18.0]], 'barrelRed');
  ceilingLamp(k, 38.8, -16.0, 3.8, 10);

  // ---- C4/C5 East Spawn Concrete Bunker Garage (x: 40.5..48.5, z: 2.0..14.8) ----
  room(k, 40.5, 2.0, 48.5, 14.8, 4.0, 'bunker', {
    n: [door(44.5, 3.4, 2.8)], // Open vehicle bay facing Snowcat plaza (Bare Load Screen Array BO.jpg)
    s: [door(44.5, 2.2, 2.6)],
    w: [door(6.2, 3.2, 2.8), door(12.2, 2.2, 2.6)],
    e: [door(8.4, 2.2, 2.6)],
    inner: 'concrete',
    roof: 'roofSnow',
    floor: 'concreteDark',
  });
  k.cyl(0.22, 1.8, 8, 'steelDark', 42.2, 5.15, 3.6, { collide: false });
  k.aabb(46.8, 0, 2.4, 48.2, 1.1, 5.2, 'crate', { uv: 'raw' });
  ceilingLamp(k, 44.5, 5.8, 4.0, 10);
  ceilingLamp(k, 44.5, 11.4, 4.0, 10);
}

// ---------------------------------------------------------------------------------------------
// West Half: Ruined Building (C1/C2), Twin Fuel Tanks (C1), Secondary Dish & Crawler Crane (D2)
// ---------------------------------------------------------------------------------------------

function westLandmarks(k: MapKit): void {
  // ---- C1/C2 Bombed-Out Roofless Concrete Ruin (x: -38.0..-26.0, z: -7.0..1.0) ----
  room(k, -38.0, -7.0, -26.0, 1.0, 3.2, 'concreteDark', {
    n: [door(-32.0, 2.4, 2.6), win(-36.5, -34.2, 1.0, 2.5), win(-29.8, -27.5, 1.0, 2.5)],
    s: [door(-32.0, 2.4, 2.6), win(-36.5, -34.2, 1.0, 2.5), win(-29.8, -27.5, 1.0, 2.5)],
    w: [door(-3.0, 2.2, 2.6)],
    e: [door(-3.0, 2.4, 2.6)],
    inner: 'concrete',
    roof: null,
    floor: 'snowPath',
  });
  // Broken stepped ruin parapets on two walls + interior partition wall with wide gap.
  k.aabb(-38.0, 3.2, -7.0, -33.2, 3.9, -6.7, 'concreteDark');
  k.aabb(-26.3, 3.2, -7.0, -26.0, 3.8, -4.0, 'concreteDark');
  k.wall('z', -6.7, 0.7, -32.2, 0, 2.9, 0.25, 'concrete', [door(-3.0, 2.6, 2.9)]);
  crate(k, -36.8, -5.8, 1.1);
  crate(k, -27.2, -0.2, 1.1);

  // ---- C1 Twin Cylindrical Storage Fuel Tanks (px (86, 276) & (86, 312)) ----
  for (const [cx, cz] of [[-40.5, 8.2], [-40.5, 17.6]] as const) {
    k.cyl(3.0, 5.2, 16, 'tank', cx, 2.6, cz);
    k.cyl(2.85, 0.35, 16, 'roofSnow', cx, 5.38, cz, { collide: false });
    k.cyl(3.15, 0.25, 16, 'concreteDark', cx, 0.125, cz, { collide: false });
  }
  // Overhead steel transfer pipe linking the twin fuel tanks (high above player heads).
  k.cyl(0.24, 9.4, 8, 'steel', -40.5, 4.4, 12.9, { axis: 'z', collide: false });

  // ---- C2/D2 Secondary Tilted Parabolic Radar Dish (px (138, 306) -> (-26.5, 16.5)) ----
  const dx = -26.5;
  const dz = 16.5;
  k.aabb(dx - 2.0, 0, dz - 2.0, dx + 2.0, 1.1, dz + 2.0, 'concreteDark', { faceMats: { py: 'roofSnow' } });
  k.cyl(0.65, 2.4, 10, 'steelDark', dx, 2.3, dz);
  // Elevated parabolic dish assembly (render only above 3.2 m).
  k.cyl(3.1, 0.35, 14, 'dish', dx, 4.6, dz, { axis: 'z', collide: false });
  k.cyl(0.25, 2.0, 6, 'steel', dx, 4.6, dz + 1.0, { axis: 'z', collide: false });
  k.trim(0.4, 2.6, 0.4, 'steelDark', dx, 3.2, dz - 0.5);

  // ---- D2 Yellow Tracked Crawler Crane (px 134..166, 352..392 -> (-23.5, 32.6)) ----
  const cx = -23.5;
  const cz = 32.6;
  // Clean solid chassis & cab footprint (5.2 x 7.0 m, height 3.2 m — zero side pockets).
  k.aabb(cx - 2.6, 0, cz - 3.5, cx + 2.6, 1.1, cz + 3.5, 'rubber');
  k.aabb(cx - 2.2, 1.1, cz - 2.8, cx + 2.2, 3.1, cz + 2.6, 'snowcat');
  k.aabb(cx - 1.9, 1.6, cz - 2.85, cx + 1.9, 2.7, cz - 2.8, 'glass', { collide: false });
  k.aabb(cx - 2.0, 1.1, cz + 2.6, cx + 2.0, 2.4, cz + 3.4, 'steelDark');
  // Dramatic rising lattice crane boom pointing NE toward the main dish (collide: false).
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const bx = cx + 1.4 + t * 7.0;
    const by = 3.2 + t * 9.5;
    const bz = cz - 2.6 - t * 9.5;
    k.trim(1.1, 1.1, 2.4, 'steelDark', bx, by, bz, { ry: -0.62 });
  }
  k.cyl(0.08, 7.5, 6, 'steel', cx + 8.4, 8.8, cz - 12.1, { collide: false });
}

// ---------------------------------------------------------------------------------------------
// Yard Props, Vehicles, Cover, Pines, Lighting & Mountain Backdrop
// ---------------------------------------------------------------------------------------------

function yardPropsAndBackdrop(k: MapKit): void {
  // ---- Iconic East Plaza Tracked Snowcat & Horizontal Fuel Tanks (Bare Load Screen Array BO.jpg) ----
  const sx = 44.5;
  const sz = -4.5;
  k.aabb(sx - 2.4, 0, sz - 1.2, sx + 2.4, 0.9, sz + 1.2, 'rubber');
  k.aabb(sx - 2.1, 0.9, sz - 1.05, sx - 0.1, 2.15, sz + 1.05, 'snowcat');
  k.aabb(sx - 0.1, 0.9, sz - 1.05, sx + 2.3, 1.65, sz + 1.05, 'planks');
  k.aabb(sx - 2.15, 1.25, sz - 0.85, sx - 2.1, 1.95, sz + 0.85, 'glass', { collide: false });

  // Twin horizontal grey fuel tanks on concrete plinth (west of Snowcat, >= 3.2 m clear on all sides).
  k.aabb(35.6, 0, -6.4, 38.6, 0.3, -3.4, 'concreteDark');
  k.cyl(0.68, 2.8, 10, 'tankGrey', 37.1, 1.0, -5.6, { axis: 'x' });
  k.cyl(0.68, 2.8, 10, 'tankGrey', 37.1, 1.0, -4.1, { axis: 'x' });

  // Military cargo container & tactical cover across open lanes (all >= 2.2 m clear on every side!).
  k.aabb(12.0, 0, 14.2, 14.4, 2.4, 19.6, 'container', { faceMats: { py: 'roofSnow' } });
  k.aabb(-14.2, 0, -3.6, -11.8, 2.4, 1.6, 'containerRed', { faceMats: { py: 'roofSnow' } });

  // Sandbag & crate cover clusters in key firefights (zero traps).
  k.aabb(-2.2, 0, -28.0, 2.2, 0.95, -27.2, 'sandbag');
  k.aabb(24.0, 0, -28.5, 28.4, 0.95, -27.7, 'sandbag');
  k.aabb(35.5, 0, 5.2, 36.3, 0.95, 8.8, 'sandbag');
  k.aabb(-26.0, 0, 6.0, -22.4, 0.95, 6.8, 'sandbag');
  k.aabb(-10.5, 0, 20.6, -6.5, 0.95, 21.4, 'sandbag');

  crate(k, 3.6, -12.6, 1.2);
  crate(k, 14.2, -6.0, 1.2);
  crate(k, 14.2, 2.8, 1.2);
  crate(k, -20.0, 2.5, 1.2);
  crate(k, -32.8, 27.6, 1.2);
  crate(k, -29.4, 41.2, 1.2);
  crate(k, 53.0, -6.4, 1.2);
  barrels(k, [[2.6, 11.4], [3.4, 11.8]]);
  barrels(k, [[28.4, 1.2], [29.1, 1.6]], 'barrelRed');
  barrels(k, [[-17.2, -9.8], [-16.4, -9.6]]);

  // Outdoor street & yard lamp posts (budgeted: 10 outdoor posts -> total lights <= 32).
  for (const [lx, lz] of [
    [-26.0, 44.0],
    [-33.0, 24.0],
    [-22.0, 6.0],
    [-22.5, -12.2],
    [2.0, -26.0],
    [26.5, -24.0],
    [14.5, 11.0],
    [36.5, 14.5],
    [49.0, -10.5],
    [56.0, -1.0],
  ] as const) {
    lampPost(k, lx, lz, 5.0);
  }

  // Playable-area snow-laden spruces (colliding trunks placed >= 3.2 m clear of walls/outline).
  // Includes the vegetated sniper cover west of the A3 North Watchtower noted in BO1 wiki!
  for (const [tx, tz, h] of [
    [4.2, -39.5, 8.5],
    [7.2, -36.0, 7.5],
    [2.5, -34.2, 8.0],
    [25.5, -38.0, 8.5],
    [31.5, -34.5, 8.0],
    [39.0, -30.5, 7.5],
    [-35.0, -17.5, 8.5],
    [-44.5, 0.5, 8.0],
    [-45.0, 26.5, 8.5],
    [-38.5, 36.0, 8.0],
    [-37.5, 45.5, 7.5],
    [-19.5, 42.0, 8.0],
    [56.0, -11.5, 8.0],
    [61.5, -5.5, 7.5],
  ] as const) {
    pine(k, tx, tz, h, 0, true);
  }

  // Outer pine forest & Mount Yamantau snow-capped backdrop (render only, outside outline).
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * PI * 2;
    const r = 68 + 16 * Math.sin(i * 2.3) + 8 * Math.cos(i * 5.1);
    const x = Math.cos(a) * r * 1.08 + 6;
    const z = Math.sin(a) * r * 0.96 + 2;
    if (insideOutline(x, z)) continue;
    pine(k, x, z, 9 + 5 * hash(i, 7), 0, false);
  }
  // Closer spruces tucked just outside the boundary fence for dense mountain framing.
  for (let i = 0; i < ARRAY_OUTLINE.length; i += 2) {
    const [ax, az] = ARRAY_OUTLINE[i]!;
    const len = Math.hypot(ax, az) || 1;
    const ox = ax + (ax / len) * (5.5 + 4 * hash(ax, az));
    const oz = az + (az / len) * (5.5 + 4 * hash(az, ax));
    if (!insideOutline(ox, oz)) pine(k, ox, oz, 8 + 4 * hash(i, 3), 0, false);
  }

  // Distant Mount Yamantau snowy peaks ringing the horizon.
  k.backdropRing('mountainsFar', 260, 10, 280, 88, -16, 0.35);
  k.backdropRing('mountains', 185, 12, 200, 58, -12, 0.1);
}

// ---------------------------------------------------------------------------------------------
// MapData assembly
// ---------------------------------------------------------------------------------------------

export function buildArray(): MapData {
  const k = new MapKit();
  groundAndRoads(k);
  edgeAndRidges(k);
  roundhouseAndDish(k);
  operationsAndCabins(k);
  northWatchtower(k);
  eastBuildings(k);
  westLandmarks(k);
  yardPropsAndBackdrop(k);

  // ---- spawns ----
  const sp = (x: number, y: number, z: number, yaw = 0): SpawnPoint => ({ x, y, z, yaw });

  // Team 0 (Black Ops): South-West access road & snowy pine yard (D1/E1/E2), facing NE toward Dish.
  const team0Pts: P2[] = [
    [-33.0, 48.0], [-29.0, 49.0], [-25.0, 46.5], [-34.5, 43.0], [-26.5, 42.0],
    [-32.5, 38.0], [-28.5, 37.0], [-36.5, 33.5], [-32.0, 32.5], [-24.0, 38.0],
  ];
  const team0 = team0Pts.map(([x, z]) => sp(x, 0, z, yawTo(x, z, -0.5, 0)));

  // Team 1 (Spetsnaz): East Yard & access road (B4/B5/C5), facing W toward Dish.
  const team1Pts: P2[] = [
    [52.0, -1.5], [56.0, -2.5], [60.0, -1.0], [52.5, 2.5], [56.5, 2.0],
    [51.0, -6.0], [55.5, -7.5], [49.5, -10.5], [53.5, -12.0], [48.5, -2.5],
  ];
  const team1 = team1Pts.map(([x, z]) => sp(x, 0, z, yawTo(x, z, -0.5, 0)));

  // 18 FFA spawns across every quadrant & upper vantage (Radar Deck, Operations 2F, Watchtower).
  const ffaPts: [number, number, number][] = [
    [-30.0, 0, 46.0],
    [-36.0, 0, 24.0],
    [-46.0, 0, 12.0],
    [-32.0, 0, -12.0],
    [-23.5, 0, -28.0],
    [-12.5, 0, -20.0],
    [-12.5, L.opsUpper, -18.0],
    [5.5, 0, -32.0],
    [15.1, L.watchtower, -43.3],
    [32.0, 0, -27.0],
    [16.5, 0, -18.0],
    [38.8, 0, -16.0],
    [54.0, 0, -3.0],
    [44.5, 0, 8.4],
    [26.0, 0, 10.6],
    [6.0, 0, 15.0],
    [-14.0, 0, 13.0],
    [-6.8, L.radarDeck, -6.5],
  ];
  const ffa = ffaPts.map(([x, y, z]) => sp(x, y, z, yawTo(x, z, -0.5, 0)));

  // ---- objectives ----
  const P = (id: string, x: number, y: number, z: number, radius: number, team?: 0 | 1): ObjectivePoint =>
    team === undefined ? { id, x, y, z, radius } : { id, x, y, z, radius, team };

  // Domination: A west yard near Ruins/Fuel Tanks, B inside central Roundhouse under the Dish, C east yard.
  const dom = [
    P('A', -31.0, 0, 5.0, 3),
    P('B', -0.5, 0, 0, 3),
    P('C', 37.2, 0, 9.2, 3),
  ];

  // Search & Destroy: A north of Roundhouse by Operations/Unfinished plaza, B inside Red-Brick Barracks.
  const sd = [
    P('A', 2.0, 0, -21.5, 1.6, 1),
    P('B', 26.0, 0, 10.6, 1.6, 1),
  ];

  // 8 Headquarters points rotating through every iconic Array landmark.
  const hq = [
    P('hq1', -0.5, 0, 0, 3.0),
    P('hq2', -12.5, 0, -19.5, 2.8),
    P('hq3', 26.0, 0, 10.6, 3.0),
    P('hq4', 16.5, 0, -18.0, 3.0),
    P('hq5', -34.5, 0, -3.0, 2.6),
    P('hq6', 38.8, 0, -16.0, 2.8),
    P('hq7', 15.1, 0, -43.3, 2.8),
    P('hq8', -14.0, 0, 13.0, 2.8),
  ];

  // S&D spawns: 8 Attackers at SW Spawn Road, 8 Defenders at East Yard.
  const attackers = team0.slice(0, 8);
  const defenders = team1.slice(0, 8);

  const hot = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

  return {
    id: 'array',
    name: 'Array',
    bounds: ARRAY_BOUNDS,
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
        id: 'day',
        name: 'Winter Overcast',
        clock: '11:40',
        sky: 'ar_skySnow',
        unlit: [1, 1, 1],
        skyRot: 0.25,
        sunDir: unitVec(-0.42, 0.58, 0.56),
        sun: [1.08, 1.06, 1.02],
        amb: [0.52, 0.56, 0.64],
        fog: [0.82, 0.86, 0.91],
        fogNear: 52,
        fogFar: 210,
        lights: { lamp: 0.35, beacon: 1 },
        glow: 0.4,
      },
      {
        id: 'dusk',
        name: 'Arctic Twilight',
        clock: '18:10',
        sky: 'ar_skyDusk',
        unlit: [0.88, 0.9, 0.98],
        skyRot: PI * 0.55,
        sunDir: unitVec(0.68, 0.2, -0.45),
        sun: [0.58, 0.52, 0.64],
        amb: [0.34, 0.37, 0.48],
        fog: [0.46, 0.48, 0.58],
        fogNear: 24,
        fogFar: 135,
        lights: { lamp: 1, beacon: 1 },
        glow: 1,
      },
    ],
    defaultTime: 'day',
    hotspots: [
      hot(-0.5, 0, 0),
      hot(-6.8, L.radarDeck, -6.5),
      hot(6.5, L.radarDeck, 6.2),
      hot(-14.0, L.radarDeck, 14.0),
      hot(-14.0, 0, 13.0),
      hot(-12.5, 0, -19.5),
      hot(-12.5, L.opsUpper, -18.0),
      hot(-8.5, L.opsUpper, -14.0),
      hot(15.1, L.watchtower, -43.3),
      hot(16.5, 0, -18.0),
      hot(29.0, 0, -6.0),
      hot(26.0, 0, 10.6),
      hot(38.8, 0, -16.0),
      hot(44.5, 0, 8.4),
      hot(37.2, 0, 9.2),
      hot(-31.0, 0, 5.0),
      hot(-34.5, 0, -3.0),
      hot(-28.0, 0, 38.0),
    ],
  };
}
