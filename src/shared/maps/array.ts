/**
 * Array (recreation of Black Ops 1's Array, `mp_array`: the snowy Soviet satellite relay and
 * numbers-broadcast station on Mount Yamantau; owner: maps-bo). Traced from the BO1 Prima-style
 * overhead with its A1..E5 grid (512 px, Map_Array_BO.png), cross-checked against the in-game
 * minimap, bird's-eye overview, loading screen and Xbox 360 BO1 Array walkthrough footage; see
 * docs/maps/array-reference.md.
 *
 * Coordinates are written in overhead pixels and converted with `px`/`pz` (0.27 m per pixel,
 * origin at overhead pixel (236, 246), the hub of the giant central parabolic radar dish).
 * Metres, +x east, +z south (north is up on the overhead), yaw 0 faces north (-z).
 *
 * Terrain elevation tiers (connected by wide smooth snow & concrete slopes, zero overlap):
 *   y = 0.0  Low Basin: SW Spawn Road, Crawler Crane, Twin C1 Fuel Tanks, Secondary Dish,
 *            West Industrial Building, Guard Cabins, East Paved Plaza & Quonset Bunkers
 *   y = 1.2  Mid Hillside Terrace: NW Operations 1F, SW Control Annex 1F, B3 Unfinished Bldg,
 *            C4 L-Office & Radio Mast, Red-Brick Barracks, and dipped Mid-North Snowy Hollow
 *   y = 2.4  High Plateaus: Central Roundhouse Concrete Plateau (with retaining walls & 4-way
 *            approach ramps) and North Sniper Watchtower Ridge (so Watchtower platform y = 6.2
 *            matches the Roundhouse Enclosed 2F Control Room y = 6.0 across the dipped hollow)
 *
 *   Roundhouse & Dish   centre (C2/C3, plateau y = 2.4): 1F red-lit concrete corridor & central
 *                       grate shaft (Dom B), Enclosed 2F Control Room (y = 6.0, acoustic tile
 *                       ceiling y = 9.4, panoramic 360° sniper windows, mainframes & consoles,
 *                       interior stairs + East scaffolding balcony + SW Annex stair bridge),
 *                       NE concrete elevator shaft, drum pedestal and colossal half-plated dish
 *   SW Control Annex    south-west of centre (C2/D2, y = 1.2): olive-green ribbed control shack
 *                       with snow roof (y = 4.8), rooftop HVAC units, south stairs & bridge up
 *                       to Roundhouse 2F
 *   Operations          north-west (B2, y = 1.2): two-storey concrete broadcast building with
 *                       overhanging upper fascia, 2F windows (y = 4.8), south sniper balcony &
 *                       solid flat snow roof (y = 8.4) below the snowy A2/B2 rocky ridge
 *   Watchtower          north ridge (A3, ground y = 2.4): elevated sniper watchtower (y = 6.2)
 *                       looking straight across the dipped hollow into Roundhouse 2F; pylon north
 *   Unfinished Bldg     north-centre (B3, y = 1.2): concrete & timber-formwork construction hull
 *                       with exposed roof rafters, partial snow roof decking & exterior scaffolding
 *   Barracks            south-east (C3/C4, y = 1.2): red-brick warehouse with snow-striped ribbed
 *                       metal roof, rooftop dish, wall ladder, bunks & wall power box (S&D B)
 *   L-Office & Mast     east-centre (C4, y = 1.2): snow-roofed comms shed & 18 m red/white mast
 *   NE & East Bunkers   east yard (B4, C4/C5, y = 0.0): sloped-side trapezoidal Quonset concrete
 *                       vehicle bunkers flanking the Snowcat plaza & Team 1 Spetsnaz spawn
 *   West Bldg & Tanks   west basin (C1/C2, y = 0.0): low-pitched snow-roofed West Industrial
 *                       Building with paired horizontal fuel tanks, Dom A, twin C1 vertical tanks
 *   SW Yard & Crane     south-west basin (D2/E1/E2, y = 0.0): secondary parabolic dish, tracked
 *                       crawler crane with angled lattice boom, Team 0 Black Ops spawn road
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

/** Key elevation tiers and structure heights (metres). */
export const ARRAY_LEVELS = {
  /** Low basin ground (SW Spawn Road, West Flank, East Bunker Plaza). */
  basin: 0.0,
  /** Mid hillside snow terrace (Operations 1F, SW Annex 1F, Unfinished Bldg, Barracks, Mid-North Hollow). */
  midTerrace: 1.2,
  /** High raised plateaus (Central Roundhouse Concrete Plateau & North Watchtower Ridge). */
  plateau: 2.4,
  /** SW Control Annex roof (1.2 + 3.6). */
  annexRoof: 4.8,
  /** Operations / Broadcast Building upper floor and south sniper balcony (1.2 + 3.6). */
  opsUpper: 4.8,
  /** Central Roundhouse Enclosed 2F Control Room & exterior scaffolding balconies (2.4 + 3.6). */
  radarDeck: 6.0,
  /** North Sniper Watchtower platform on the A3 north ridge (2.4 + 3.8, level with Roundhouse 2F). */
  watchtower: 6.2,
  /** Central Roundhouse Enclosed 2F roof slab (6.0 + 3.4). */
  roundhouseRoof: 9.4,
  /** Concrete pedestal drum top above the Roundhouse roof supporting the dish cradle. */
  pedestal: 14.5,
  /** Lower hub of the giant parabolic radar dish (soaring to ~34 m). */
  dishBase: 20.5,
} as const;
const L = ARRAY_LEVELS;
const T = 0.3;

export const ARRAY_BOUNDS = { min: { x: -58, y: -6, z: -52 }, max: { x: 74, y: 42, z: 60 } };

// ---------------------------------------------------------------------------------------------
// Terraced hillside bounds & exact ground height function
// ---------------------------------------------------------------------------------------------

const T1_X0 = -22.0;
const T1_X1 = 33.0;
const T1_Z0 = -52.0;
const T1_Z1 = 22.5;
const RAMP_OUT = 5.0; // 0.0 -> 1.2 outer hillside slope run (slope 0.24)
const RAMP_SW = 5.5; // 0.0 -> 1.2 SW road slope run (slope 0.218)

const CP_X0 = -10.5;
const CP_X1 = 10.5;
const CP_Z0 = -10.0;
const CP_Z1 = 10.0;
const RAMP_CP = 4.8; // 1.2 -> 2.4 Roundhouse approach ramp run (slope 0.25)

const NR_X0 = -3.0;
const NR_X1 = 27.0;
const NR_Z0 = -52.0;
const NR_Z1 = -36.0;
const RAMP_NR = 6.0; // 1.2 -> 2.4 North ridge snow slope run (slope 0.20)

/** Exact walkable terrain elevation at world point (x, z), matching the terraced slabs & ramps. */
function groundY(x: number, z: number): number {
  // Tier 2A: Central Roundhouse Concrete Plateau (y = 2.4)
  if (x >= CP_X0 && x <= CP_X1 && z >= CP_Z0 && z <= CP_Z1) return L.plateau;
  // Tier 2B: North Watchtower Ridge (y = 2.4)
  if (x >= NR_X0 && x <= NR_X1 && z >= NR_Z0 && z <= NR_Z1) return L.plateau;

  // Tier 1 -> Tier 2A Roundhouse 4-way concrete approach ramps (1.2 -> 2.4)
  if (x >= -3.5 && x <= 2.5 && z >= CP_Z0 - RAMP_CP && z < CP_Z0) {
    return L.midTerrace + (L.plateau - L.midTerrace) * ((z - (CP_Z0 - RAMP_CP)) / RAMP_CP);
  }
  if (x >= -3.5 && x <= 2.5 && z > CP_Z1 && z <= CP_Z1 + RAMP_CP) {
    return L.midTerrace + (L.plateau - L.midTerrace) * ((CP_Z1 + RAMP_CP - z) / RAMP_CP);
  }
  if (z >= -3.0 && z <= 3.0 && x >= CP_X0 - RAMP_CP && x < CP_X0) {
    return L.midTerrace + (L.plateau - L.midTerrace) * ((x - (CP_X0 - RAMP_CP)) / RAMP_CP);
  }
  if (z >= -3.0 && z <= 3.0 && x > CP_X1 && x <= CP_X1 + RAMP_CP) {
    return L.midTerrace + (L.plateau - L.midTerrace) * ((CP_X1 + RAMP_CP - x) / RAMP_CP);
  }

  // Tier 1 -> Tier 2B North Watchtower Ridge snow slopes (1.2 -> 2.4)
  if (x >= NR_X0 && x <= NR_X1 && z > NR_Z1 && z <= NR_Z1 + RAMP_NR) {
    return L.midTerrace + (L.plateau - L.midTerrace) * ((NR_Z1 + RAMP_NR - z) / RAMP_NR);
  }
  if (z >= NR_Z0 && z <= NR_Z1 && x > NR_X1 && x <= NR_X1 + RAMP_NR) {
    return L.midTerrace + (L.plateau - L.midTerrace) * ((NR_X1 + RAMP_NR - x) / RAMP_NR);
  }

  // Tier 1: Mid Hillside Snow Terrace (y = 1.2)
  if (x >= T1_X0 && x <= T1_X1 && z >= T1_Z0 && z <= T1_Z1) return L.midTerrace;

  // Tier 0 -> Tier 1 Outer Snow Hillside Slopes (0.0 -> 1.2)
  if (x >= T1_X0 - RAMP_OUT && x < T1_X0 && z >= -46.0 && z <= T1_Z1) {
    return L.midTerrace * ((x - (T1_X0 - RAMP_OUT)) / RAMP_OUT);
  }
  if (x > T1_X1 && x <= T1_X1 + RAMP_OUT && z >= -48.0 && z <= T1_Z1) {
    return L.midTerrace * ((T1_X1 + RAMP_OUT - x) / RAMP_OUT);
  }
  if (x >= T1_X0 && x <= -3.5 && z > T1_Z1 && z <= T1_Z1 + RAMP_SW) {
    return L.midTerrace * ((T1_Z1 + RAMP_SW - z) / RAMP_SW);
  }

  return L.basin;
}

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
  snow: { texture: 'sm_snow', uvMul: [1 / 5, 1 / 5], segment: 3.5, worldUV: true },
  snowPath: { texture: 'sm_snowDirty', uvMul: [1 / 4, 1 / 4] },
  pave: { texture: 'sm_pave', tint: 0xe4e8ee, uvMul: [1 / 4, 1 / 4], worldUV: true },
  roofSnow: { texture: 'sm_snow', tint: 0xe6eaf0, uvMul: [1 / 4, 1 / 4] },
  roofRib: { texture: 'ar_roofRib', uvMul: [1 / 2.8, 1 / 2.8] },
  darkRoof: { texture: 'ar_darkRoof', uvMul: [1 / 2.8, 1 / 2.8] },
  rock: { texture: 'sm_rock', uvMul: [1 / 5, 1 / 5] },
  cliff: { texture: 'sm_rock', tint: 0x9aa2aa, uvMul: [1 / 7, 1 / 7] },
  concrete: { texture: 'bo_concrete', tint: 0xb6bcc0, uvMul: [1 / 3, 1 / 3] },
  concreteDark: { texture: 'bo_concrete', tint: 0x848b92, uvMul: [1 / 3, 1 / 3] },
  bunker: { texture: 'ar_bunker', uvMul: [1 / 3.2, 1 / 3.2] },
  siding: { texture: 'ar_siding', uvMul: [1 / 2.6, 1 / 2.6] },
  olive: { texture: 'ar_olive', uvMul: [1 / 2.6, 1 / 2.6] },
  brick: { texture: 'ar_brick', uvMul: [1 / 2.6, 1 / 2.6] },
  formwork: { texture: 'ar_formwork', uvMul: [1 / 2.6, 1 / 2.6] },
  plaster: { texture: 'nt_plaster', tint: 0xd0cab8, uvMul: [1 / 3, 1 / 3] },
  plasterGreen: { texture: 'nt_plaster', tint: 0x96a69a, uvMul: [1 / 3, 1 / 3] },
  tile: { texture: 'nt_tile', tint: 0x989a94, uvMul: [1 / 2.2, 1 / 2.2] },
  ceiling: { texture: 'bo_concrete', tint: 0x868a8c, uvMul: [1 / 3, 1 / 3] },
  ceilingTile: { texture: 'ar_ceilingTile', uvMul: [1 / 2.4, 1 / 2.4] },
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
  roofSides?: string;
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
    const side = o.roofSides;
    k.aabb(x0 - e, y0 + h, z0 - e, x1 + e, y0 + h + 0.25, z1 + e, o.roof ?? 'roofSnow', {
      faceMats: {
        ny: o.roofFaceNy ?? 'ceiling',
        ...(side ? { px: side, nx: side, pz: side, nz: side } : {}),
      },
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

function crate(k: MapKit, x: number, z: number, s = 1.2, y = groundY(x, z)): void {
  k.box(s, s, s, 'crate', x, y, z, { uv: 'raw' });
}

function barrels(k: MapKit, pts: [number, number][], mat = 'barrel'): void {
  for (const [x, z] of pts) k.cyl(0.32, 0.92, 8, mat, x, groundY(x, z) + 0.46, z);
}

function lampPost(k: MapKit, x: number, z: number, h = 5.0): void {
  const y0 = groundY(x, z);
  k.box(0.16, h, 0.16, 'steelDark', x, y0, z);
  k.trim(0.65, 0.12, 0.3, 'steel', x, y0 + h - 0.1, z);
  k.trim(0.42, 0.06, 0.2, 'lamp', x, y0 + h - 0.18, z);
  k.light(x, y0 + h - 0.45, z, [1.25, 1.15, 0.95], 13, 'lamp');
  k.glow(x, y0 + h - 0.28, z, [1, 0.9, 0.72], 1.3, 'lamp');
}

function ceilingLamp(k: MapKit, x: number, z: number, y: number, r = 9): void {
  k.trim(1.2, 0.06, 0.22, 'lamp', x, y - 0.1, z);
  k.light(x, y - 0.45, z, [1.15, 1.12, 1.0], r, 'lamp');
}

/** A snow-laden Ural spruce: crossed cards (render only) and optional colliding trunk. */
function pine(k: MapKit, x: number, z: number, h: number, y = groundY(x, z), collide = false): void {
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
// Multi-level terraced hillside terrain, ramps, roads, perimeter clip & NW rocky ridge
// ---------------------------------------------------------------------------------------------

function groundAndRoads(k: MapKit): void {
  // Strictly non-overlapping terraced snow slabs (hide ny, worldUV on snow for seamless tiling).
  // 1) Four outer Low Basin (y = 0.0) slabs surrounding [T1_X0..T1_X1] x [T1_Z0..T1_Z1]:
  k.aabb(-180, -2, -180, T1_X0, L.basin, 180, 'snow', { hide: ['ny'] });
  k.aabb(T1_X1, -2, -180, 180, L.basin, 180, 'snow', { hide: ['ny'] });
  k.aabb(T1_X0, -2, -180, T1_X1, L.basin, T1_Z0, 'snow', { hide: ['ny'] });
  k.aabb(T1_X0, -2, T1_Z1, T1_X1, L.basin, 180, 'snow', { hide: ['ny'] });

  // 2) North band (z: T1_Z0 .. NR_Z1 = -52 .. -36): NW y=1.2, North Watchtower Ridge y=2.4, NE y=1.2
  k.aabb(T1_X0, -2, T1_Z0, NR_X0, L.midTerrace, NR_Z1, 'snow', { hide: ['ny'] });
  k.aabb(NR_X0, -2, NR_Z0, NR_X1, L.plateau, NR_Z1, 'snow', { hide: ['ny'] });
  k.aabb(NR_X1, -2, T1_Z0, T1_X1, L.midTerrace, NR_Z1, 'snow', { hide: ['ny'] });

  // 3) Mid-North band (z: NR_Z1 .. CP_Z0 = -36 .. -10): dipped snowy hollow & Operations/B3 terrace (y=1.2)
  k.aabb(T1_X0, -2, NR_Z1, T1_X1, L.midTerrace, CP_Z0, 'snow', { hide: ['ny'] });

  // 4) Central band (z: CP_Z0 .. CP_Z1 = -10 .. 10): W y=1.2, Central Roundhouse Concrete Plateau y=2.4, E y=1.2
  k.aabb(T1_X0, -2, CP_Z0, CP_X0, L.midTerrace, CP_Z1, 'snow', { hide: ['ny'] });
  k.aabb(CP_X0, -2, CP_Z0, CP_X1, L.plateau, CP_Z1, 'pave', {
    hide: ['ny'],
    faceMats: { px: 'concreteDark', nx: 'concreteDark', pz: 'concreteDark', nz: 'concreteDark' },
  });
  k.aabb(CP_X1, -2, CP_Z0, T1_X1, L.midTerrace, CP_Z1, 'snow', { hide: ['ny'] });

  // 5) South band (z: CP_Z1 .. T1_Z1 = 10 .. 22.5): SW Control Annex & Red-Brick Barracks terrace (y=1.2)
  k.aabb(T1_X0, -2, CP_Z1, T1_X1, L.midTerrace, T1_Z1, 'snow', { hide: ['ny'] });

  // Smooth wide snow ramps connecting Tier 0 (y=0.0) <-> Tier 1 (y=1.2) (slope <= 0.24):
  // West hillside slope (-27..-22, z: -46..22.5, rising +x)
  k.ramp(T1_X0 - RAMP_OUT, L.basin, -46.0, T1_X0, L.midTerrace, T1_Z1, '+x', 'snow');
  // East hillside slope (33..38, z: -48..22.5, rising -x)
  k.ramp(T1_X1, L.basin, -48.0, T1_X1 + RAMP_OUT, L.midTerrace, T1_Z1, '-x', 'snow');
  // SW access road slope (-22..-3.5, z: 22.5..28.0, rising -z)
  k.ramp(T1_X0, L.basin, T1_Z1, -3.5, L.midTerrace, T1_Z1 + RAMP_SW, '-z', 'snow');

  // Smooth wide snow ramps connecting Tier 1 (y=1.2) <-> Tier 2B North Watchtower Ridge (y=2.4) (slope 0.20):
  k.ramp(NR_X0, L.midTerrace, NR_Z1, NR_X1, L.plateau, NR_Z1 + RAMP_NR, '-z', 'snow');
  k.ramp(NR_X1, L.midTerrace, NR_Z0, NR_X1 + RAMP_NR, L.plateau, NR_Z1, '-x', 'snow');

  // Four-way concrete approach ramps connecting Tier 1 (y=1.2) <-> Tier 2A Roundhouse Plateau (y=2.4) (slope 0.25):
  k.ramp(-3.5, L.midTerrace, CP_Z0 - RAMP_CP, 2.5, L.plateau, CP_Z0, '+z', 'pave');
  k.ramp(-3.5, L.midTerrace, CP_Z1, 2.5, L.plateau, CP_Z1 + RAMP_CP, '-z', 'pave');
  k.ramp(CP_X0 - RAMP_CP, L.midTerrace, -3.0, CP_X0, L.plateau, 3.0, '+x', 'pave');
  k.ramp(CP_X1, L.midTerrace, -3.0, CP_X1 + RAMP_CP, L.plateau, 3.0, '-x', 'pave');

  // Traced snowy road & paved yard decals strictly confined to flat terrace planes (zero floating decals).
  const road = (w: number, d: number, x: number, z: number, ry = 0, mat = 'snowPath', y = groundY(x, z)) =>
    k.flatDecal(w, d, mat, x, y + 0.015, z, { ry, seg: Math.max(2, Math.round(Math.max(w, d) / 5)) });

  // SW Team 0 spawn road on Low Basin (y = 0.0)
  road(5.2, 16, -30.5, 42.5, -0.42, 'snowPath', L.basin);
  road(5.0, 14, -35.0, 14.0, 0.1, 'snowPath', L.basin);
  // Central north road on Mid Terrace (y = 1.2) between Operations/B3 and Roundhouse
  road(20, 4.4, 2.0, -12.6, 0, 'snowPath', L.midTerrace);
  // Dipped mid-north hollow track on Mid Terrace (y = 1.2)
  road(22, 4.2, 12.0, -26.5, 0.08, 'snowPath', L.midTerrace);
  // South road on Mid Terrace (y = 1.2) south of Roundhouse & Barracks
  road(22, 4.2, 10.0, 17.5, 0.06, 'snowPath', L.midTerrace);
  // East paved Snowcat plaza & Team 1 access road on Low Basin (y = 0.0)
  road(14.5, 11.5, 45.8, -4.5, 0, 'pave', L.basin);
  road(13.0, 4.6, 59.0, -2.5, -0.1, 'snowPath', L.basin);
}

function edgeAndRidges(k: MapKit): void {
  const b = ARRAY_BOUNDS;
  // Airtight player clip covering every cell outside ARRAY_OUTLINE.
  for (const r of raster(b.min.x, b.min.z, b.max.x, b.max.z, 1.0, (x, z) => !insideOutline(x, z))) {
    k.clip(r.x0, b.min.y, r.z0, r.x1, 20, r.z1, 'perimeter');
  }
  k.perimeter(b, 20, 0.5);

  // Perimeter chain-link fence segments hugging terrain elevation (render only; clip is the stop).
  const P = ARRAY_OUTLINE;
  for (let i = 0; i < P.length; i++) {
    const [ax, az] = P[i]!;
    const [bx, bz] = P[(i + 1) % P.length]!;
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 1.5) continue;
    const ry = Math.atan2(-(bz - az), bx - ax);
    const n = Math.max(1, Math.ceil(len / 4.5));
    for (let s = 0; s < n; s++) {
      const t0 = s / n;
      const t1 = (s + 1) / n;
      const mx = ax + (bx - ax) * ((t0 + t1) / 2);
      const mz = az + (bz - az) * ((t0 + t1) / 2);
      k.wallDecal(len / n, 2.3, 'chain', mx, groundY(mx, mz) + 0.02, mz, ry, { seg: 1 });
    }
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
    return Math.min(7.6, Math.max(3.6, Math.round((3.4 + d * 0.78 + hash(Math.round(x / 2), Math.round(z / 2)) * 0.8) / 0.8) * 0.8));
  };
  for (const r of raster(rx0, rz0, rx1, rz1, 1.5, rockIn, rockLv)) {
    k.aabb(r.x0, 0, r.z0, r.x1, r.level, r.z1, 'rock', { hide: ['ny'], faceMats: { py: 'snow' } });
  }
  for (const r of raster(rx0, rz0, rx1, rz1, 1.5, rockIn)) {
    k.clip(r.x0, 2.2, r.z0, r.x1, 18, r.z1, 'rock');
  }
  // Spruces growing atop the A2/B2 rocky ridge (render only).
  for (const [pxx, pyy, h] of [[176, 114, 7.5], [194, 108, 8.5], [208, 122, 7.0], [186, 128, 6.5]] as const) {
    const [x, z] = pt([pxx, pyy]);
    pine(k, x, z, h, rockLv(x, z) - 0.1, false);
  }
}

// ---------------------------------------------------------------------------------------------
// Centre: Raised Roundhouse (1F Corridor + Enclosed 2F Control Room), SW Annex & Colossal Dish
// ---------------------------------------------------------------------------------------------

function roundhouseAndDish(k: MapKit): void {
  const G = L.plateau; // 2.4 m (concrete plateau floor)
  const F2 = L.radarDeck; // 6.0 m (2F Enclosed Control Room floor)
  const slabLo = F2 - 0.25; // 5.75 m
  const R = L.roundhouseRoof; // 9.4 m (2F enclosed ceiling / roof base)
  const H = R - G; // 7.0 m total wall height
  const U = F2 - G; // 3.6 m local 2F floor height above G
  const hx = -0.5;
  const hz = 0.0;

  // ---- Two-storey Roundhouse shell (x: -8.8..7.8, z: -7.8..7.8, y: 2.4..9.4) ----
  // 1F (y=2.4..5.75): red-lit concrete perimeter corridor with 4 cardinal entrances.
  // 2F (y=6.0..9.4): ENCLOSED Soviet Control Room with acoustic ceiling tiles & wide 360° sniper windows!
  room(k, -8.8, -7.8, 7.8, 7.8, H, 'bunker', {
    y0: G,
    n: [
      door(0.2, 2.6, 2.7, 0),
      win(-6.8, -3.6, 1.05, 2.4),
      win(3.0, 6.2, 1.05, 2.4),
      // 2F wide panoramic horizontal sniper windows facing Operations, Unfinished Bldg & North Watchtower!
      win(-7.4, -1.6, U + 1.05, U + 2.55),
      win(0.6, 6.4, U + 1.05, U + 2.55),
    ],
    s: [
      door(-0.5, 2.6, 2.7, 0),
      win(-6.8, -3.6, 1.05, 2.4),
      win(2.6, 5.8, 1.05, 2.4),
      // 2F wide panoramic south sniper windows overlooking SW Annex, Crane & Barracks!
      win(-7.4, -1.6, U + 1.05, U + 2.55),
      win(0.6, 6.4, U + 1.05, U + 2.55),
    ],
    w: [
      door(0.0, 2.6, 2.7, 0),
      win(-5.8, -3.0, 1.05, 2.4),
      win(3.0, 5.8, 1.05, 2.4),
      // 2F panoramic west windows + doorway onto SW Exterior Balcony & SW Control Annex bridge!
      win(-6.4, -1.0, U + 1.05, U + 2.55),
      win(0.2, 3.6, U + 1.05, U + 2.55),
      door(5.8, 2.2, 2.6, U),
    ],
    e: [
      door(0.0, 2.6, 2.7, 0),
      win(-5.8, -3.0, 1.05, 2.4),
      win(3.0, 5.8, 1.05, 2.4),
      // 2F panoramic east windows + doorway onto East Exterior Scaffolding Balcony & stairwell!
      win(-6.4, -1.2, U + 1.05, U + 2.55),
      door(1.2, 2.2, 2.6, U),
      win(3.4, 6.4, U + 1.05, U + 2.55),
    ],
    inner: 'plasterGreen',
    roof: 'roofSnow',
    roofFaceNy: 'ceilingTile',
    roofSides: 'concreteDark',
    eave: 0.25,
    floor: 'tile',
  });

  // Exterior concrete slab belt trim at 2F floor line (offset outward 0.08 m, render only).
  k.trim(16.9, 0.32, 0.14, 'concreteDark', hx, slabLo, -7.88);
  k.trim(16.9, 0.32, 0.14, 'concreteDark', hx, slabLo, 7.88);
  k.trim(0.14, 0.32, 15.8, 'concreteDark', -8.88, slabLo, hz);
  k.trim(0.14, 0.32, 15.8, 'concreteDark', 7.88, slabLo, hz);

  // ---- 1F Interior (y = 2.4 .. 5.75): central metal-grate shaft zone, 4 piers, red Soviet corridor lights ----
  k.flatDecal(5.4, 5.4, 'grate', hx, G + 0.03, hz, { seg: 2 });
  k.flatDecal(6.0, 0.28, 'hazard', hx, G + 0.035, -2.85, { seg: 2 });
  k.flatDecal(6.0, 0.28, 'hazard', hx, G + 0.035, 2.85, { seg: 2 });

  for (const [cx, cz] of [[-4.4, -3.6], [3.4, -3.6], [-4.4, 3.6], [3.4, 3.6]] as const) {
    k.aabb(cx - 0.5, G, cz - 0.5, cx + 0.5, slabLo, cz + 0.5, 'concreteDark');
  }
  // Numbers-station tape racks & consoles flush against piers (zero gap = zero traps).
  k.aabb(-3.9, G, -4.1, -3.1, G + 2.0, -3.1, 'numbers', { uv: 'raw' });
  k.aabb(2.1, G, -4.1, 2.9, G + 2.0, -3.1, 'numbers', { uv: 'raw' });
  k.aabb(-3.9, G, 3.1, -3.1, G + 1.05, 4.1, 'console', { faceMats: { py: 'steel' } });
  k.aabb(2.1, G, 3.1, 2.9, G + 1.05, 4.1, 'console', { faceMats: { py: 'steel' } });
  k.wallDecal(2.6, 1.4, 'screens', -6.6, G + 1.2, 7.48, PI, { uv: 'raw', seg: 1 });
  k.wallDecal(2.6, 1.4, 'screens', 5.4, G + 1.2, 7.48, PI, { uv: 'raw', seg: 1 });

  // Red-lit Soviet emergency perimeter corridor lighting + central hall lamps (step_23_shot_7.png).
  k.trim(0.9, 0.08, 0.18, 'beacon', -6.0, slabLo - 0.12, -5.2);
  k.light(-6.0, slabLo - 0.45, -5.2, [1.3, 0.34, 0.26], 9, 'lamp');
  k.trim(0.9, 0.08, 0.18, 'beacon', 5.0, slabLo - 0.12, 5.2);
  k.light(5.0, slabLo - 0.45, 5.2, [1.3, 0.34, 0.26], 9, 'lamp');
  ceilingLamp(k, hx, -1.6, slabLo, 10);
  ceilingLamp(k, hx, 2.2, slabLo, 10);

  // ---- Interior 1F -> 2F Staircase (NW bay: rising +x from x=-7.2 to x=-2.0 along z=-7.5..-5.6) ----
  k.stairs(-7.2, G, -7.5, -2.0, F2, -5.6, '+x', 'stairs', 18);

  // ---- 2F Control Room Floor Slab (y = 5.75..6.00), strictly inset inside walls around stairwell cutout ----
  k.aabb(-8.5, slabLo, -5.5, 7.5, F2, 7.5, 'concrete', { faceMats: { ny: 'ceiling', py: 'tile' } });
  k.aabb(-2.0, slabLo, -7.5, 7.5, F2, -5.5, 'concrete', { faceMats: { ny: 'ceiling', py: 'tile' } });
  railing(k, -8.5, -5.5, -2.0, -5.5, F2, 1.0, true);

  // ---- 2F Enclosed Control Room Interior (y = 6.0..9.4, step_114_shot_6.png & step_25_shot_1.png) ----
  // Central dish support drum rising through the middle of the 2F Control Room (r = 2.4 m; > 4.5 m clear all sides).
  k.cyl(2.4, R - F2, 16, 'concreteDark', hx, (F2 + R) / 2, hz);
  // Metal grate walkway & hazard-stripe safety collar encircling the central shaft!
  k.flatDecal(6.6, 1.2, 'grate', hx, F2 + 0.02, -3.2, { seg: 2 });
  k.flatDecal(6.6, 1.2, 'grate', hx, F2 + 0.02, 3.2, { seg: 2 });
  k.flatDecal(6.6, 0.24, 'hazard', hx, F2 + 0.025, -3.9, { seg: 2 });
  k.flatDecal(6.6, 0.24, 'hazard', hx, F2 + 0.025, 3.9, { seg: 2 });

  // Mainframe server racks, radar consoles & control room table (flush to shaft or >= 2.2 m clear).
  k.aabb(-2.0, F2, -3.1, 1.0, F2 + 2.1, -2.3, 'numbers', { uv: 'raw' });
  k.aabb(-2.0, F2, 2.3, 1.0, F2 + 1.05, 3.2, 'console', { faceMats: { py: 'steel' } });
  k.aabb(-3.6, F2, -1.2, -2.8, F2 + 2.0, 1.2, 'cabinet');
  k.aabb(1.8, F2, -1.2, 2.6, F2 + 1.05, 1.2, 'console', { faceMats: { py: 'steel' } });
  // Control room desk/table (step_114_shot_6.png, clear on all sides >= 2.1 m).
  k.aabb(3.8, F2, -5.2, 5.4, F2 + 0.88, -4.0, 'steelDark', { faceMats: { py: 'plasterGreen' } });

  // Bright fluorescent ceiling strips mounted on the acoustic drop ceiling (y = 9.4).
  for (const [lx, lz] of [[-5.6, -2.5], [4.6, -2.5], [-5.6, 4.2], [4.6, 4.2]] as const) {
    ceilingLamp(k, lx, lz, R, 10);
  }

  // ---- East Exterior Steel Stairwell + Scaffolding Balcony (x: 7.8..9.8, rising +z from 2.4 to 6.0) ----
  k.stairs(7.8, G, -7.2, 9.8, F2, -1.2, '+z', 'stairs', 18);
  k.aabb(7.8, slabLo, -1.2, 9.8, F2, 4.2, 'grate', { faceMats: { ny: 'steelDark' } });
  railing(k, 9.8, -1.2, 9.8, 1.4, F2, 1.0, false);
  railing(k, 7.8, 4.2, 9.8, 4.2, F2, 1.0, false);
  // Two slim corner support posts from plateau y = 2.4 up to balcony underside y = 5.75.
  k.box(0.22, slabLo - G, 0.22, 'steelDark', 9.65, G, 4.05);
  k.box(0.22, slabLo - G, 0.22, 'steelDark', 9.65, G, -1.05);

  // ---- SW Control Annex (x: -20.0..-11.5, z: 11.5..18.5, sitting on Mid Terrace y = 1.2!) ----
  // Olive-green ribbed walls, solid flat snow roof (y = 4.8) with HVAC units (step_272_shot_1.png).
  const AY0 = L.midTerrace; // 1.2 m
  const AR = L.annexRoof; // 4.8 m
  const aSlabLo = AR - 0.25; // 4.55 m
  room(k, -20.0, 11.5, -11.5, 18.5, aSlabLo - AY0, 'olive', {
    y0: AY0,
    n: [win(-18.2, -15.4, 1.05, 2.3)],
    s: [door(-15.8, 2.2, 2.6), win(-19.0, -17.4, 1.05, 2.3)],
    w: [door(15.0, 2.2, 2.6), win(12.2, 13.4, 1.05, 2.3)],
    e: [door(15.0, 2.2, 2.6)],
    inner: 'plaster',
    roof: null,
    floor: 'tile',
  });
  k.aabb(-20.0, aSlabLo, 11.5, -11.5, AR, 18.5, 'roofSnow', {
    faceMats: { ny: 'ceiling', px: 'concreteDark', nx: 'concreteDark', pz: 'concreteDark', nz: 'concreteDark' },
  });
  k.aabb(-19.7, AY0, 11.8, -16.8, AY0 + 1.0, 12.7, 'console', { faceMats: { py: 'steel' } });
  ceilingLamp(k, -15.8, 15.0, aSlabLo, 9);
  // Paired rooftop HVAC units on SW Control Annex (matching step_272_shot_1.png, clear of walkways).
  k.aabb(-19.0, AR, 12.4, -17.4, AR + 1.1, 14.0, 'steelLight', { faceMats: { py: 'roofSnow' } });
  k.aabb(-19.0, AR, 14.4, -17.4, AR + 1.1, 16.0, 'steelLight', { faceMats: { py: 'roofSnow' } });

  // South exterior stairs on SW Control Annex (y = 1.2 -> 4.8, rising +x along z: 18.5..20.5).
  k.stairs(-19.5, AY0, 18.5, -13.5, AR, 20.5, '+x', 'stairs', 18);
  k.aabb(-13.5, aSlabLo, 18.5, -11.5, AR, 20.5, 'grate', { faceMats: { ny: 'steelDark' } });
  railing(k, -13.5, 20.5, -11.5, 20.5, AR, 1.0, false);
  railing(k, -11.5, 18.5, -11.5, 20.5, AR, 1.0, false);

  // Overhead stair bridge climbing from SW Control Annex roof (y = 4.8) to Roundhouse 2F SW Balcony (y = 6.0)!
  k.stairs(-13.5, AR, 8.0, -11.5, F2, 11.5, '-z', 'stairs', 7);
  k.aabb(-13.5, slabLo, 4.5, -8.8, F2, 8.0, 'grate', { faceMats: { ny: 'steelDark' } });
  railing(k, -13.5, 4.5, -13.5, 8.0, F2, 1.0, false);
  railing(k, -13.5, 4.5, -10.8, 4.5, F2, 1.0, false);
  k.box(0.22, slabLo - AY0, 0.22, 'steelDark', -13.35, AY0, 4.65);
  k.box(0.22, slabLo - AY0, 0.22, 'steelDark', -13.35, AY0, 7.85);

  // ---- Above 2F Roof (y = 9.65 .. 35.5): Pedestal Drum, NE Elevator Shaft & Colossal Parabolic Dish ----
  const RT = R + 0.25; // 9.65 m top of 2F roof slab
  // Rooftop mechanical/HVAC boxes on the 2F roof (Overview Array BO.png, render only).
  k.trim(2.0, 1.2, 2.4, 'steelLight', -6.8, RT, 4.6, { faceMats: { py: 'roofSnow' } });
  k.trim(2.0, 1.2, 2.4, 'steelLight', 5.6, RT, -5.2, { faceMats: { py: 'roofSnow' } });

  // Cylindrical Concrete Pedestal Drum (y = 9.65 .. 14.5, r = 4.4, collide: false above roof).
  k.cyl(4.4, L.pedestal - RT, 16, 'concreteDark', hx, (RT + L.pedestal) / 2, hz, { collide: false });
  k.cyl(4.6, 0.45, 16, 'concrete', hx, L.pedestal + 0.25, hz, { collide: false });
  k.cyl(3.6, 1.2, 14, 'steelDark', hx, L.pedestal + 1.1, hz, { collide: false });

  // Tall Vertical Concrete Elevator / Stair Shaft Tower on the NE flank (Overview Array BO.png, step_272_shot_1.png).
  k.aabb(4.6, G, -9.8, 6.6, 21.5, -7.8, 'concreteDark');
  k.aabb(4.5, 21.5, -9.9, 6.7, 22.2, -7.7, 'steelDark', { collide: false });

  // Steel A-Frame Trunnion & Cradle (y = 15.6 .. 21.2, collide: false).
  for (const sx of [-2.4, 2.4]) {
    for (const sz of [-1.8, 1.8]) {
      k.trim(0.55, 5.8, 0.55, 'steelDark', hx + sx, 15.6, hz + sz);
    }
  }
  k.trim(5.4, 0.65, 0.65, 'steelDark', hx, 18.2, hz - 1.8);
  k.trim(5.4, 0.65, 0.65, 'steelDark', hx, 18.2, hz + 1.8);
  k.trim(5.6, 0.75, 4.2, 'steelDark', hx, 20.2, hz);
  k.cyl(3.8, 0.5, 14, 'steel', hx, 19.4, hz, { axis: 'x', collide: false });

  // Colossal Half-Plated Open-Lattice Parabolic Radar Dish (y = 20.5 .. 34.5, ~28 m diameter, collide: false).
  const DB = L.dishBase; // 20.5 m
  k.cyl(4.6, 0.55, 16, 'dish', hx, DB + 0.8, hz, { collide: false });
  const openSectors = new Set([1, 4, 7, 10]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    const isOpen = openSectors.has(i);
    // Mid parabolic tier (r = 7.2 m)
    const mx = hx + Math.cos(a) * 7.2;
    const mz = hz + Math.sin(a) * 7.2;
    if (isOpen) {
      k.wallDecal(4.0, 2.4, 'dishTruss', mx, DB + 1.7, mz, -a + PI / 2, { seg: 1 });
    } else {
      k.trim(4.2, 0.42, 4.4, 'dish', mx, DB + 2.0, mz, { ry: -a, uv: 'raw' });
    }
    // Outer parabolic rim tier (r = 11.8 m)
    const ox = hx + Math.cos(a) * 11.8;
    const oz = hz + Math.sin(a) * 11.8;
    if (isOpen) {
      k.wallDecal(6.2, 3.6, 'dishTruss', ox, DB + 4.7, oz, -a + PI / 2, { seg: 1 });
    } else {
      k.trim(4.6, 0.48, 5.8, 'dish', ox, DB + 4.8, oz, { ry: -a, uv: 'raw' });
      k.wallDecal(6.2, 3.4, 'dishTruss', hx + Math.cos(a) * 13.9, DB + 5.3, hz + Math.sin(a) * 13.9, -a + PI / 2, { seg: 1 });
    }
    // Radial steel rib girder from hub to rim
    k.trim(10.0, 0.35, 0.35, 'steelDark', hx + Math.cos(a) * 8.6, DB + 3.3, hz + Math.sin(a) * 8.6, { ry: -a });
  }

  // Central feed-horn tripod & aviation warning beacon atop the dish (reaches y = 35.8 < 42 bounds).
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2 + 0.3;
    k.trim(0.32, 9.6, 0.32, 'steel', hx + Math.cos(a) * 3.0, DB + 1.1, hz + Math.sin(a) * 3.0);
    k.trim(2.8, 0.28, 0.28, 'steel', hx + Math.cos(a) * 1.6, DB + 10.5, hz + Math.sin(a) * 1.6, { ry: -a });
  }
  k.cyl(0.85, 2.2, 10, 'steelLight', hx, DB + 11.7, hz, { collide: false });
  k.cyl(0.2, 2.4, 6, 'corrRed', hx, DB + 13.9, hz, { collide: false });
  k.glow(hx, DB + 15.3, hz, [1, 0.22, 0.16], 2.4, 'beacon', true);
  k.light(hx, DB + 14.3, hz, [1.2, 0.25, 0.18], 10, 'beacon');
}

// ---------------------------------------------------------------------------------------------
// North-West: Two-Storey Operations / Broadcast Building (y=1.2) & Wooden Guard Cabins (y=0.0)
// ---------------------------------------------------------------------------------------------

function operationsAndCabins(k: MapKit): void {
  const Y0 = L.midTerrace; // 1.2 m
  const U = L.opsUpper; // 4.8 m
  const LU = U - Y0; // 3.6 m local 2F height
  const H = 7.2; // roof at y = 8.4 m

  // B2 Two-Storey Concrete Operations / Broadcast Building (x: -20.0..-4.5, z: -25.0..-15.5, step_48_shot_4.png).
  room(k, -20.0, -25.0, -4.5, -15.5, H, 'concrete', {
    y0: Y0,
    n: [
      door(-12.2, 2.2, 2.6, 0),
      win(-18.2, -15.4, 1.05, 2.4),
      win(-9.2, -6.2, 1.05, 2.4),
      win(-18.4, -14.8, LU + 1.0, LU + 2.45),
      win(-10.2, -6.0, LU + 1.0, LU + 2.45),
    ],
    s: [
      door(-16.0, 2.2, 2.6, 0),
      door(-8.5, 2.2, 2.6, 0),
      win(-13.6, -11.0, 1.05, 2.4),
      win(-18.6, -15.0, LU + 1.0, LU + 2.45),
      win(-13.8, -11.0, LU + 1.0, LU + 2.45),
      door(-8.5, 2.2, 2.6, LU), // Upper door onto South Sniper Balcony!
    ],
    w: [
      door(-20.2, 2.0, 2.6, 0),
      win(-17.8, -16.2, 1.05, 2.4),
      win(-23.4, -20.4, LU + 1.0, LU + 2.45),
      win(-18.8, -16.4, LU + 1.0, LU + 2.45),
    ],
    e: [
      door(-20.2, 2.0, 2.6, 0),
      win(-23.6, -21.8, 1.05, 2.4),
      win(-23.4, -20.4, LU + 1.0, LU + 2.45),
      win(-18.8, -16.4, LU + 1.0, LU + 2.45),
    ],
    inner: 'plaster',
    roof: 'roofSnow',
    roofSides: 'concreteDark',
    eave: 0.25,
    floor: 'tile',
  });

  // Overhanging upper-storey concrete cornice fascia & roof parapet trim (step_48_shot_4.png, render only).
  k.trim(16.1, 0.35, 0.32, 'concreteDark', -12.25, U - 0.3, -15.32);
  k.trim(16.1, 0.35, 0.32, 'concreteDark', -12.25, U - 0.3, -25.18);
  k.trim(0.32, 0.35, 9.7, 'concreteDark', -20.18, U - 0.3, -20.25);
  k.trim(0.32, 0.35, 9.7, 'concreteDark', -4.32, U - 0.3, -20.25);

  // Interior upper floor slabs (y = 4.55..4.80), strictly inset inside walls, leaving stairwell cutout.
  k.aabb(-19.7, U - 0.25, -22.5, -4.8, U, -15.8, 'concrete', { faceMats: { ny: 'ceiling', py: 'planks' } });
  k.aabb(-11.8, U - 0.25, -24.7, -4.8, U, -22.5, 'concrete', { faceMats: { ny: 'ceiling', py: 'planks' } });
  // Interior stairs rising +x from (-17.8, 1.2) to (-11.8, 4.8).
  k.stairs(-17.8, Y0, -24.7, -11.8, U, -22.7, '+x', 'stairs', 18);
  railing(k, -18.0, -22.5, -11.8, -22.5, U, 1.0, true);

  // Exterior South Sniper Balcony (y = 4.55..4.80, open 3.6 m drop onto Mid Terrace snow road).
  k.aabb(-11.2, U - 0.25, -15.5, -5.8, U, -13.5, 'grate', { faceMats: { ny: 'steelDark' } });
  railing(k, -11.2, -15.5, -11.2, -13.5, U, 1.0, false);
  railing(k, -5.8, -15.5, -5.8, -13.5, U, 1.0, false);
  k.box(0.22, U - 0.25 - Y0, 0.22, 'steelDark', -11.0, Y0, -13.7);
  k.box(0.22, U - 0.25 - Y0, 0.22, 'steelDark', -6.0, Y0, -13.7);

  // Interior Soviet broadcast consoles & tape racks (flush against walls).
  k.aabb(-12.0, Y0, -16.6, -10.2, Y0 + 2.0, -15.8, 'numbers', { uv: 'raw' });
  k.aabb(-6.2, Y0, -24.7, -4.8, Y0 + 1.0, -21.9, 'console', { faceMats: { py: 'steel' } });
  k.aabb(-19.5, U, -16.7, -16.8, U + 1.0, -15.8, 'console', { faceMats: { py: 'steel' } });
  k.aabb(-6.2, U, -19.7, -4.8, U + 1.9, -17.1, 'cabinet');

  // Solid flat snow roof HVAC units, small dish & red aviation beacon (render only).
  const RT = Y0 + H + 0.25; // 8.65 m
  k.trim(1.6, 1.0, 1.6, 'steelLight', -16.8, RT, -20.5, { faceMats: { py: 'roofSnow' } });
  k.trim(1.4, 0.85, 1.2, 'steelLight', -14.2, RT, -20.5, { faceMats: { py: 'roofSnow' } });
  k.cyl(0.2, 2.6, 6, 'steel', -7.2, RT + 1.3, -21.8, { collide: false });
  k.cyl(1.1, 0.25, 10, 'dish', -7.2, RT + 2.5, -21.6, { axis: 'z', collide: false });
  k.glow(-7.2, RT + 3.0, -21.8, [1, 0.24, 0.18], 1.1, 'beacon', true);

  ceilingLamp(k, -16.0, -19.0, U - 0.25, 9);
  ceilingLamp(k, -8.5, -19.0, U - 0.25, 9);
  ceilingLamp(k, -15.5, -19.0, Y0 + H, 9);
  ceilingLamp(k, -8.5, -19.0, Y0 + H, 9);

  // A2/B1 Two Wooden Guard Cabins on Low Basin (y = 0.0, clear west of West Hillside Ramp x=-27).
  room(k, -33.5, -34.2, -28.5, -29.8, 3.0, 'planks', {
    y0: L.basin,
    e: [door(-32.0, 1.8, 2.5)],
    s: [door(-31.0, 1.8, 2.5)],
    w: [win(-33.0, -31.0, 1.0, 2.2)],
    inner: 'wood',
    roof: 'roofSnow',
    roofSides: 'wood',
    floor: 'planks',
  });
  room(k, -33.5, -27.6, -28.5, -23.2, 3.0, 'planks', {
    y0: L.basin,
    e: [door(-25.4, 1.8, 2.5)],
    n: [door(-31.0, 1.8, 2.5)],
    w: [win(-26.4, -24.4, 1.0, 2.2)],
    inner: 'wood',
    roof: 'roofSnow',
    roofSides: 'wood',
    floor: 'planks',
  });
}

// ---------------------------------------------------------------------------------------------
// North: Sniper Watchtower Compound on the y = 2.4 North Ridge & Power Pylon (A3)
// ---------------------------------------------------------------------------------------------

function northWatchtower(k: MapKit): void {
  const G = L.plateau; // 2.4 m north ridge elevation
  const W = L.watchtower; // 6.2 m (level with Roundhouse 2F Control Room at 6.0 m!)

  // Concrete pad atop the A3 North Watchtower Ridge (y = 2.4).
  k.flatDecal(10.0, 8.2, 'pave', 15.1, G + 0.015, -42.8, { seg: 3 });

  // Low sandbag perimeter cover walls on the compound corners (wide 3+ m openings everywhere).
  k.aabb(10.0, G, -46.8, 12.6, G + 0.95, -46.2, 'sandbag');
  k.aabb(17.8, G, -46.8, 20.4, G + 0.95, -46.2, 'sandbag');
  k.aabb(10.0, G, -42.2, 10.6, G + 0.95, -39.2, 'sandbag');
  k.aabb(19.8, G, -42.2, 20.4, G + 0.95, -39.2, 'sandbag');

  // Sniper Watchtower Platform (x: 13.0..17.2, z: -46.2..-42.0, y = 5.95..6.20, step_48_shot_7.png).
  k.aabb(13.0, W - 0.25, -46.2, 17.2, W, -42.0, 'grate', { faceMats: { ny: 'steelDark' } });
  // Four corner structural steel legs (wide 3.6 m walk-through underneath!).
  for (const [lx, lz] of [[13.15, -46.05], [17.05, -46.05], [13.15, -42.15], [17.05, -42.15]] as const) {
    k.box(0.28, W - 0.25 - G, 0.28, 'steelDark', lx, G, lz);
  }
  // Snow-covered canopy roof on four slim corner posts (y = 9.2).
  for (const [lx, lz] of [[13.15, -46.05], [17.05, -46.05], [13.15, -42.15], [17.05, -42.15]] as const) {
    k.trim(0.18, 3.0, 0.18, 'steelDark', lx, W, lz);
  }
  k.aabb(12.8, W + 3.0, -46.4, 17.4, W + 3.25, -41.8, 'roofSnow', { faceMats: { ny: 'steelDark' }, collide: false });

  // Waist-high sniper parapet on N and W sides; open 3.8 m drop gap on E side (NavGrid drop!).
  k.aabb(13.0, W, -46.2, 17.2, W + 0.95, -45.9, 'sandbag');
  k.aabb(13.0, W, -45.9, 13.3, W + 0.95, -42.0, 'sandbag');
  railing(k, 13.0, -42.0, 14.2, -42.0, W, 1.0, false);
  railing(k, 16.0, -42.0, 17.2, -42.0, W, 1.0, false);

  // Straight wide exterior staircase rising north (-z) from z=-36.2 (y=2.4) to z=-42.0 (y=6.2).
  k.stairs(14.2, G, -42.0, 16.0, W, -36.2, '-z', 'stairs', 18);

  k.light(15.1, W + 2.5, -44.1, [1.2, 1.1, 0.9], 10, 'lamp');
  k.glow(15.1, W + 2.8, -44.1, [1, 0.9, 0.72], 1.1, 'lamp');

  // Towering Steel Power Pylon north of the compound outside the fence (A3, Overview Array BO.png).
  mast(k, 15.5, -57.5, L.basin, 28, 3.2, 'latticeGrey');
  k.trim(12.0, 0.35, 0.35, 'steelDark', 15.5, 21.5, -57.5);
  k.trim(9.6, 0.35, 0.35, 'steelDark', 15.5, 26.0, -57.5);
  for (const [y, z] of [[21.5, -57.5], [26.0, -57.5], [21.5, -55.0]] as const) {
    k.trim(160, 0.08, 0.08, 'steelDark', 15.5, y, z);
  }
}

// ---------------------------------------------------------------------------------------------
// East Half: B3 Unfinished Bldg (y=1.2), L-Office (y=1.2), Barracks (y=1.2), Quonset Bunkers (y=0)
// ---------------------------------------------------------------------------------------------

function eastBuildings(k: MapKit): void {
  const M = L.midTerrace; // 1.2 m

  // ---- B3 Unfinished Construction Building (x: 9.5..22.5, z: -22.5..-15.0, y0 = 1.2, step_25_shot_4.png) ----
  // Authentic timber-formwork concrete hull with exposed roof rafters, partial snow roof decking & exterior scaffolding!
  room(k, 9.5, -22.5, 22.5, -15.0, 3.6, 'formwork', {
    y0: M,
    n: [door(16.0, 2.4, 2.6), win(11.2, 13.8, 1.0, 2.4), win(18.2, 20.8, 1.0, 2.4)],
    s: [door(16.0, 2.4, 2.6), win(11.2, 13.8, 1.0, 2.4), win(18.2, 20.8, 1.0, 2.4)],
    w: [door(-18.8, 2.4, 2.6)],
    e: [door(-18.8, 2.4, 2.6)],
    inner: 'concreteDark',
    roof: null,
    floor: 'concrete',
  });
  // Partial snow-dusted roof decking across the western half (x: 9.4..16.2) + exposed wooden roof rafters across the east half!
  k.aabb(9.4, M + 3.6, -22.6, 16.2, M + 3.85, -14.9, 'roofSnow', {
    faceMats: { ny: 'planks', px: 'wood', nx: 'wood', pz: 'wood', nz: 'wood' },
  });
  for (const x of [17.4, 19.2, 21.0]) {
    k.trim(0.24, 0.28, 7.6, 'wood', x, M + 3.62, -18.75);
  }
  k.trim(6.2, 0.22, 0.22, 'wood', 19.3, M + 3.88, -16.8);
  k.trim(6.2, 0.22, 0.22, 'wood', 19.3, M + 3.88, -20.7);
  // Exterior steel & timber construction scaffolding along the south facade (render only, step_25_shot_4.png).
  for (const sx of [10.0, 12.6, 18.8, 21.6]) {
    k.trim(0.1, 3.8, 0.1, 'steelDark', sx, M, -14.55);
  }
  k.trim(3.0, 0.12, 0.55, 'planks', 11.3, M + 2.3, -14.72);
  k.trim(3.2, 0.12, 0.55, 'planks', 20.2, M + 2.3, -14.72);
  crate(k, 11.4, -21.2, 1.1, M);
  crate(k, 20.8, -16.3, 1.1, M);

  // ---- C4 L-Office / Comms Workshop & 18 m Red/White Radio Mast (x: 24.0..31.5, z: -9.5..-2.5, y0 = 1.2) ----
  room(k, 24.0, -9.5, 31.5, -2.5, 3.6, 'siding', {
    y0: M,
    n: [door(27.8, 2.0, 2.6)],
    s: [door(27.8, 2.0, 2.6), win(25.0, 26.4, 1.05, 2.3)],
    w: [door(-6.0, 2.0, 2.6)],
    e: [door(-6.0, 2.0, 2.6)],
    inner: 'plasterGreen',
    roof: 'roofSnow',
    roofSides: 'concreteDark',
    floor: 'tile',
  });
  k.trim(1.1, 0.7, 1.1, 'steelLight', 29.5, M + 3.85, -7.2, { faceMats: { py: 'roofSnow' } });
  k.aabb(24.3, M, -9.2, 26.6, M + 1.0, -8.3, 'console', { faceMats: { py: 'steel' } });
  ceilingLamp(k, 27.8, -6.0, M + 3.6, 8);

  // Iconic Red/White Lattice Radio Mast beside the L-Office (Bare Load Screen Array BO.jpg).
  k.aabb(20.6, M, -3.4, 22.4, M + 0.45, -1.6, 'concreteDark');
  mast(k, 21.5, -2.5, M + 0.45, 18.0, 1.2, 'lattice');
  k.glow(21.5, M + 18.8, -2.5, [1, 0.2, 0.15], 1.6, 'beacon', true);
  k.light(21.5, M + 18.2, -2.5, [1.2, 0.25, 0.18], 7, 'beacon');

  // ---- C3/C4 Red-Brick Barracks / Warehouse (x: 16.5..31.5, z: 6.5..15.5, y0 = 1.2, step_25_shot_2.png) ----
  room(k, 16.5, 6.5, 31.5, 15.5, 4.2, 'brick', {
    y0: M,
    n: [door(20.8, 2.2, 2.6), door(28.5, 2.2, 2.6), win(23.2, 26.0, 1.1, 2.4)],
    s: [door(24.0, 2.4, 2.6), win(18.4, 21.2, 1.1, 2.4), win(26.8, 29.6, 1.1, 2.4)],
    w: [door(11.0, 2.2, 2.6), win(7.6, 9.2, 1.1, 2.4), win(12.8, 14.4, 1.1, 2.4)],
    e: [door(11.0, 2.2, 2.6), win(7.6, 9.2, 1.1, 2.4), win(12.8, 14.4, 1.1, 2.4)],
    inner: 'plaster',
    roof: 'roofRib',
    roofSides: 'steelDark',
    eave: 0.2,
    floor: 'planks',
  });
  // Small rooftop parabolic comm dish & decorative exterior wall ladder (step_25_shot_2.png, render only).
  k.cyl(0.16, 1.6, 6, 'steel', 18.4, M + 5.25, 8.2, { collide: false });
  k.cyl(0.95, 0.22, 10, 'dish', 18.4, M + 6.1, 8.0, { axis: 'z', collide: false });
  k.trim(0.08, 4.2, 0.08, 'steelDark', 26.4, M, 6.38);
  k.trim(0.08, 4.2, 0.08, 'steelDark', 27.0, M, 6.38);
  // Interior Soviet bunk beds, table, lockers & Easter-egg wall power box (flush against walls).
  for (const x of [17.9, 30.1]) {
    k.box(0.95, 1.35, 2.1, 'steelDark', x, M, 8.1);
  }
  k.box(2.2, 0.85, 1.0, 'wood', 24.0, M, 7.7);
  k.aabb(16.8, M, 13.3, 19.1, M + 1.9, 15.2, 'cabinet');
  k.trim(0.55, 0.7, 0.12, 'hazard', 27.2, M + 1.3, 15.12);
  ceilingLamp(k, 20.8, 11.0, M + 4.2, 10);
  ceilingLamp(k, 27.4, 11.0, M + 4.2, 10);

  // ---- B4 North-East Sloped Quonset Concrete Bunker Garage (x: 40.0..49.0, z: -20.0..-13.0, y0 = 0.0) ----
  // Iconic trapezoidal concrete missile/vehicle bunker with sloped flanks & snow roof (Bare Load Screen, step_48_shot_1).
  room(k, 40.0, -20.0, 49.0, -13.0, 3.6, 'bunker', {
    y0: L.basin,
    n: [door(44.5, 2.8, 2.6)],
    s: [door(44.5, 3.8, 2.8)], // Wide garage roll-up bay facing East Plaza!
    w: [],
    e: [],
    inner: 'concrete',
    roof: 'roofSnow',
    roofSides: 'bunker',
    eave: 0.0,
    floor: 'concreteDark',
  });
  // Sloped concrete Quonset flanks hugging West and East walls (opposed normals -> zero z-fighting!).
  k.ramp(38.9, L.basin, -20.0, 40.0, 3.6, -13.0, '+x', 'bunker');
  k.ramp(49.0, L.basin, -20.0, 50.1, 3.6, -13.0, '-x', 'bunker');
  // Corrugated roll-up door header & exhaust chimney stack (render only).
  k.trim(3.8, 0.55, 0.14, 'corr', 44.5, 2.82, -12.92);
  k.cyl(0.22, 1.8, 8, 'steelDark', 41.8, 4.75, -14.5, { collide: false });
  k.aabb(40.3, L.basin, -19.7, 42.3, 1.0, -18.7, 'wood');
  barrels(k, [[47.8, -18.9], [48.4, -18.4]], 'barrelRed');
  ceilingLamp(k, 44.5, -16.5, 3.6, 10);

  // ---- C4/C5 East Spawn Sloped Quonset Concrete Bunker Garage (x: 43.0..49.5, z: 2.5..14.0, y0 = 0.0) ----
  room(k, 43.0, 2.5, 49.5, 14.0, 3.8, 'bunker', {
    y0: L.basin,
    n: [door(46.2, 3.4, 2.8)], // Open vehicle bay facing Snowcat plaza
    s: [door(46.2, 2.4, 2.6)],
    w: [door(8.5, 2.6, 2.6)],
    e: [],
    inner: 'concrete',
    roof: 'roofSnow',
    roofSides: 'bunker',
    eave: 0.0,
    floor: 'concreteDark',
  });
  // Sloped Quonset concrete flanks (East full length, West flanking the doorway cleanly).
  k.ramp(49.5, L.basin, 2.5, 50.6, 3.8, 14.0, '-x', 'bunker');
  k.ramp(41.9, L.basin, 2.5, 43.0, 3.8, 7.0, '+x', 'bunker');
  k.ramp(41.9, L.basin, 10.0, 43.0, 3.8, 14.0, '+x', 'bunker');
  k.trim(3.4, 0.55, 0.14, 'corr', 46.2, 2.82, 2.42);
  k.cyl(0.22, 1.8, 8, 'steelDark', 44.5, 4.95, 4.0, { collide: false });
  k.aabb(47.8, L.basin, 2.8, 49.2, 1.1, 5.4, 'crate', { uv: 'raw' });
  ceilingLamp(k, 46.2, 6.0, 3.8, 10);
  ceilingLamp(k, 46.2, 11.0, 3.8, 10);
}

// ---------------------------------------------------------------------------------------------
// West Basin (y = 0.0): Roofed West Industrial Bldg, Twin Fuel Tanks, Secondary Dish & Crane
// ---------------------------------------------------------------------------------------------

function westLandmarks(k: MapKit): void {
  // ---- C1/C2 West Industrial Building (x: -39.5..-28.5, z: -6.5..1.5, y0 = 0.0, step_48_shot_2/5.png) ----
  // Solid low-pitched dark snow-dusted roof, concrete walls & paired horizontal fuel tanks outside!
  room(k, -39.5, -6.5, -28.5, 1.5, 3.6, 'concreteDark', {
    y0: L.basin,
    n: [door(-34.0, 2.4, 2.6), win(-38.0, -35.8, 1.1, 2.4), win(-32.2, -30.0, 1.1, 2.4)],
    s: [door(-36.2, 2.4, 2.6), win(-33.4, -30.4, 1.1, 2.4)],
    w: [door(-2.5, 2.2, 2.6)],
    e: [door(-2.5, 2.4, 2.6)],
    inner: 'concrete',
    roof: 'darkRoof',
    roofSides: 'steelDark',
    eave: 0.2,
    floor: 'tile',
  });
  // Crisp low-pitched gable snow-dusted roof ridge atop the flat ceiling slab (y = 3.85..4.65).
  k.ramp(-39.6, 3.85, -6.6, -28.4, 4.65, -2.5, '+z', 'darkRoof');
  k.ramp(-39.6, 3.85, -2.5, -28.4, 4.65, 1.6, '-z', 'darkRoof');
  // Interior partition wall with wide pass-through doorway + crates + lighting.
  k.wall('z', -6.2, 1.2, -33.8, 0, 3.6, 0.25, 'concrete', [door(-2.5, 2.6, 2.8)]);
  crate(k, -38.3, -5.3, 1.1, L.basin);
  crate(k, -29.7, 0.3, 1.1, L.basin);
  ceilingLamp(k, -36.6, -2.5, 3.6, 9);
  ceilingLamp(k, -31.2, -2.5, 3.6, 9);

  // Paired horizontal fuel tanks tucked cleanly flush against the south-east exterior wall (step_48_shot_2.png).
  k.aabb(-33.8, 0, 1.5, -29.2, 0.35, 3.1, 'concreteDark');
  k.cyl(0.62, 2.0, 10, 'tankGrey', -32.6, 0.98, 2.3, { axis: 'x' });
  k.cyl(0.62, 2.0, 10, 'tankGrey', -30.4, 0.98, 2.3, { axis: 'x' });

  // ---- C1 Twin Cylindrical Storage Fuel Tanks (px (86, 276) & (86, 312), y0 = 0.0) ----
  for (const [cx, cz] of [[-40.5, 8.2], [-40.5, 17.6]] as const) {
    k.cyl(3.0, 5.2, 16, 'tank', cx, 2.6, cz);
    k.cyl(2.85, 0.35, 16, 'roofSnow', cx, 5.38, cz, { collide: false });
    k.cyl(3.15, 0.25, 16, 'concreteDark', cx, 0.125, cz, { collide: false });
  }
  k.cyl(0.24, 9.4, 8, 'steel', -40.5, 4.4, 12.9, { axis: 'z', collide: false });

  // ---- C2/D2 Secondary Tilted Parabolic Radar Dish (-30.0, 17.5, clear west of West Ramp x=-27) ----
  const dx = -30.0;
  const dz = 17.5;
  k.aabb(dx - 2.0, 0, dz - 2.0, dx + 2.0, 1.1, dz + 2.0, 'concreteDark', { faceMats: { py: 'roofSnow' } });
  k.cyl(0.65, 2.4, 10, 'steelDark', dx, 2.3, dz);
  k.cyl(3.1, 0.35, 14, 'dish', dx, 4.6, dz, { axis: 'z', collide: false });
  k.cyl(0.25, 2.0, 6, 'steel', dx, 4.6, dz + 1.0, { axis: 'z', collide: false });
  k.trim(0.4, 2.6, 0.4, 'steelDark', dx, 3.2, dz - 0.5);

  // ---- D2 Yellow Tracked Crawler Crane (-23.5, 33.6, clear south of SW Road Ramp z=28.0) ----
  const cx = -23.5;
  const cz = 33.6;
  k.aabb(cx - 2.6, 0, cz - 3.5, cx + 2.6, 1.1, cz + 3.5, 'rubber');
  k.aabb(cx - 2.2, 1.1, cz - 2.8, cx + 2.2, 3.1, cz + 2.6, 'snowcat');
  k.aabb(cx - 1.9, 1.6, cz - 2.85, cx + 1.9, 2.7, cz - 2.8, 'glass', { collide: false });
  k.aabb(cx - 2.0, 1.1, cz + 2.6, cx + 2.0, 2.4, cz + 3.4, 'steelDark');
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    k.trim(1.1, 1.1, 2.4, 'steelDark', cx + 1.4 + t * 7.0, 3.2 + t * 9.5, cz - 2.6 - t * 9.5, { ry: -0.62 });
  }
  k.cyl(0.08, 7.5, 6, 'steel', cx + 8.4, 8.8, cz - 12.1, { collide: false });
}

// ---------------------------------------------------------------------------------------------
// Yard Props, Vehicles, Cover, Pines, Lighting & Mountain Backdrop
// ---------------------------------------------------------------------------------------------

function yardPropsAndBackdrop(k: MapKit): void {
  // ---- Iconic East Plaza Tracked Snowcat & Horizontal Fuel Tanks (y = 0.0, Bare Load Screen Array BO.jpg) ----
  const sx = 46.2;
  const sz = -4.5;
  k.aabb(sx - 2.4, 0, sz - 1.2, sx + 2.4, 0.9, sz + 1.2, 'rubber');
  k.aabb(sx - 2.1, 0.9, sz - 1.05, sx - 0.1, 2.15, sz + 1.05, 'snowcat');
  k.aabb(sx - 0.1, 0.9, sz - 1.05, sx + 2.3, 1.65, sz + 1.05, 'planks');
  k.aabb(sx - 2.15, 1.25, sz - 0.85, sx - 2.1, 1.95, sz + 0.85, 'glass', { collide: false });

  // Twin horizontal grey fuel tanks on concrete plinth (west of Snowcat, east of East Ramp toe x=38.0).
  k.aabb(39.4, 0, -6.4, 42.4, 0.3, -3.4, 'concreteDark');
  k.cyl(0.68, 2.8, 10, 'tankGrey', 40.9, 1.0, -5.6, { axis: 'x' });
  k.cyl(0.68, 2.8, 10, 'tankGrey', 40.9, 1.0, -4.1, { axis: 'x' });

  // Military cargo containers & tactical cover across open lanes (all strictly on flat terraces, >= 2.2 m clear).
  k.aabb(10.8, L.midTerrace, 13.8, 13.2, L.midTerrace + 2.4, 18.8, 'container', { faceMats: { py: 'roofSnow' } });
  k.aabb(-19.6, L.midTerrace, -3.6, -17.2, L.midTerrace + 2.4, 1.6, 'containerRed', { faceMats: { py: 'roofSnow' } });

  // Sandbag & crate cover clusters sitting accurately at groundY(x, z).
  const sand = (x0: number, z0: number, x1: number, z1: number) => {
    const y0 = groundY((x0 + x1) / 2, (z0 + z1) / 2);
    k.aabb(x0, y0, z0, x1, y0 + 0.95, z1, 'sandbag');
  };
  sand(-2.2, -27.5, 2.2, -26.7);
  sand(24.0, -28.0, 28.4, -27.2);
  sand(39.0, 4.5, 39.8, 7.2);
  sand(-31.5, 10.6, -28.0, 11.4);
  sand(-8.2, 16.5, -4.6, 17.3);

  crate(k, 5.2, -12.6, 1.2);
  crate(k, 16.2, -6.0, 1.2);
  crate(k, 14.2, 4.2, 1.2);
  crate(k, -20.0, 4.5, 1.2);
  crate(k, -33.2, 27.6, 1.2);
  crate(k, -29.4, 41.2, 1.2);
  crate(k, 53.5, -6.4, 1.2);
  barrels(k, [[5.6, 12.0], [6.4, 12.4]]);
  barrels(k, [[27.4, 1.2], [28.1, 1.6]], 'barrelRed');
  barrels(k, [[-17.2, -10.4], [-16.4, -10.2]]);

  // Outdoor street & yard lamp posts (10 posts -> total map lights <= 36).
  for (const [lx, lz] of [
    [-26.0, 44.0],
    [-34.5, 24.0],
    [-29.0, 5.5],
    [-20.5, -12.2],
    [2.0, -25.5],
    [26.5, -24.0],
    [14.2, 11.2],
    [39.5, 14.5],
    [51.5, -10.5],
    [57.0, -1.0],
  ] as const) {
    lampPost(k, lx, lz, 5.0);
  }

  // Playable-area snow-laden spruces sitting at groundY(x, z) (>= 3.2 m clear of walls/outline).
  // Includes the iconic snowy pine cover west of the A3 North Watchtower on the y = 2.4 ridge (step_48_shot_7.png)!
  for (const [tx, tz, h] of [
    [4.2, -39.5, 8.5],
    [7.2, -37.2, 7.5],
    [2.5, -36.5, 8.0],
    [24.5, -39.0, 8.5],
    [30.5, -34.5, 8.0],
    [39.5, -30.5, 7.5],
    [-35.5, -17.5, 8.5],
    [-44.5, 0.5, 8.0],
    [-45.0, 26.5, 8.5],
    [-38.5, 36.0, 8.0],
    [-37.5, 45.5, 7.5],
    [-19.5, 42.0, 8.0],
    [56.0, -11.5, 8.0],
    [61.5, -5.5, 7.5],
  ] as const) {
    pine(k, tx, tz, h, groundY(tx, tz), true);
  }

  // Outer pine forest & Mount Yamantau snow-capped backdrop (render only, outside outline).
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * PI * 2;
    const r = 68 + 16 * Math.sin(i * 2.3) + 8 * Math.cos(i * 5.1);
    const x = Math.cos(a) * r * 1.08 + 6;
    const z = Math.sin(a) * r * 0.96 + 2;
    if (insideOutline(x, z)) continue;
    pine(k, x, z, 9 + 5 * hash(i, 7), groundY(x, z), false);
  }
  for (let i = 0; i < ARRAY_OUTLINE.length; i += 2) {
    const [ax, az] = ARRAY_OUTLINE[i]!;
    const len = Math.hypot(ax, az) || 1;
    const ox = ax + (ax / len) * (5.5 + 4 * hash(ax, az));
    const oz = az + (az / len) * (5.5 + 4 * hash(az, ax));
    if (!insideOutline(ox, oz)) pine(k, ox, oz, 8 + 4 * hash(i, 3), groundY(ox, oz), false);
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

  // Team 0 (Black Ops): South-West access road & snowy pine yard (D1/E1/E2, Low Basin y = 0.0).
  const team0Pts: P2[] = [
    [-33.0, 48.0], [-29.0, 49.0], [-25.0, 46.5], [-34.5, 43.0], [-26.5, 42.0],
    [-32.5, 38.0], [-28.5, 37.0], [-36.5, 33.5], [-32.0, 32.5], [-24.0, 39.5],
  ];
  const team0 = team0Pts.map(([x, z]) => sp(x, groundY(x, z), z, yawTo(x, z, -0.5, 0)));

  // Team 1 (Spetsnaz): East Yard & access road (B4/B5/C5, Low Basin y = 0.0).
  const team1Pts: P2[] = [
    [52.5, -1.5], [56.5, -2.5], [60.5, -1.0], [53.0, 2.5], [56.5, 2.0],
    [51.5, -6.0], [55.5, -7.5], [52.0, -11.0], [54.0, -14.0], [50.0, -2.5],
  ];
  const team1 = team1Pts.map(([x, z]) => sp(x, groundY(x, z), z, yawTo(x, z, -0.5, 0)));

  // 18 FFA spawns across every elevation tier & upper vantage (Roundhouse 2F, Operations 2F, Watchtower).
  const ffaPts: [number, number, number][] = [
    [-30.0, groundY(-30.0, 46.0), 46.0],
    [-36.0, groundY(-36.0, 24.0), 24.0],
    [-46.0, groundY(-46.0, 12.0), 12.0],
    [-31.5, groundY(-31.5, -10.5), -10.5],
    [-21.0, groundY(-21.0, -28.0), -28.0],
    [-12.5, groundY(-12.5, -20.0), -20.0],
    [-12.5, L.opsUpper, -18.5],
    [5.5, groundY(5.5, -29.0), -29.0],
    [15.1, L.watchtower, -44.1],
    [32.0, groundY(32.0, -27.0), -27.0],
    [16.0, groundY(16.0, -18.8), -18.8],
    [44.5, groundY(44.5, -16.5), -16.5],
    [54.5, groundY(54.5, -3.0), -3.0],
    [46.2, groundY(46.2, 8.5), 8.5],
    [24.0, groundY(24.0, 11.0), 11.0],
    [6.0, groundY(6.0, 17.0), 17.0],
    [-15.8, groundY(-15.8, 15.0), 15.0],
    [-5.8, L.radarDeck, 5.2],
  ];
  const ffa = ffaPts.map(([x, y, z]) => sp(x, y, z, yawTo(x, z, -0.5, 0)));

  // ---- objectives ----
  const P = (id: string, x: number, y: number, z: number, radius: number, team?: 0 | 1): ObjectivePoint =>
    team === undefined ? { id, x, y, z, radius } : { id, x, y, z, radius, team };

  // Domination: A west basin near West Bldg & Fuel Tanks, B inside central Roundhouse (y=2.4), C east yard (y=0).
  const dom = [
    P('A', -32.5, groundY(-32.5, 6.0), 6.0, 3),
    P('B', -0.5, groundY(-0.5, 0), 0, 3),
    P('C', 40.5, groundY(40.5, 8.5), 8.5, 3),
  ];

  // Search & Destroy: A north plaza on Mid Terrace (y=1.2), B inside Red-Brick Barracks (y=1.2).
  const sd = [
    P('A', 2.0, groundY(2.0, -21.5), -21.5, 1.6, 1),
    P('B', 24.0, groundY(24.0, 11.0), 11.0, 1.6, 1),
  ];

  // 8 Headquarters points rotating through every iconic Array landmark across all 3 terrain tiers.
  const hq = [
    P('hq1', -0.5, groundY(-0.5, 0), 0, 3.0),
    P('hq2', -12.5, groundY(-12.5, -20.0), -20.0, 2.8),
    P('hq3', 24.0, groundY(24.0, 11.0), 11.0, 3.0),
    P('hq4', 16.0, groundY(16.0, -18.8), -18.8, 3.0),
    P('hq5', -36.0, groundY(-36.0, -2.5), -2.5, 2.6),
    P('hq6', 44.5, groundY(44.5, -16.5), -16.5, 2.8),
    P('hq7', 15.1, groundY(15.1, -44.1), -44.1, 2.8),
    P('hq8', -15.8, groundY(-15.8, 15.0), 15.0, 2.8),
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
      hot(-0.5, L.plateau, 0),
      hot(-5.8, L.radarDeck, 5.2),
      hot(5.2, L.radarDeck, 5.2),
      hot(-15.5, L.annexRoof, 15.5),
      hot(-15.8, L.midTerrace, 15.0),
      hot(-12.5, L.midTerrace, -20.0),
      hot(-12.5, L.opsUpper, -18.5),
      hot(-8.5, L.opsUpper, -14.5),
      hot(15.1, L.watchtower, -44.1),
      hot(16.0, L.midTerrace, -18.8),
      hot(27.8, L.midTerrace, -6.0),
      hot(24.0, L.midTerrace, 11.0),
      hot(44.5, L.basin, -16.5),
      hot(46.2, L.basin, 8.5),
      hot(40.5, L.basin, 8.5),
      hot(-32.5, L.basin, 6.0),
      hot(-36.0, L.basin, -2.5),
      hot(-28.0, L.basin, 38.0),
    ],
  };
}
