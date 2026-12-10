/**
 * Crisis (recreation of Black Ops 1's Crisis, `mp_crisis`: the hidden Cuban coastal missile
 * facility from 1961; owner: maps-bo). Traced from the BO1 Prima-style A1..E5 colour overhead
 * (512 px, Map_Crisis_BO.png), BO1 minimap, aerial overview screenshot, loading screen, and
 * Xbox 360 in-game walkthrough captures; see docs/maps/crisis-reference.md.
 *
 * Coordinates are traced in overhead pixels and converted with `px`/`pz` (0.26 m per pixel,
 * origin at overhead pixel (250, 256)). Metres, +x east, +z south (north is up on the overhead),
 * yaw 0 faces north (-z).
 *
 *   North Beach      A2/A3 coastal landing zone: shallow wadeable Caribbean turquoise surf
 *                    (y -0.60..-0.30, water -0.22), timber dock, two olive-drab amphibious
 *                    landing craft with white military stars; team 0 (Op 40) spawn
 *   Coastal Ascent   Wide sandy uphill ramps (z -35..-27, y 0 -> 1.6 m) climbing from the beach
 *                    through the natural dark limestone Rock Arch onto the elevated inland plateau,
 *                    flanked on the west by the elevated sandbagged Coastal Cliff Overlook (y 1.6)
 *   Jungle Canyon    A2..B4 dark coastal limestone cliffs topped with palms, west tunnel arch
 *                    under suspended overhead camo netting, splitting the north into three lanes
 *   West Compound    B2/C2/D2 west lane: camo-netted guard shed and long supply barracks, west
 *                    coastal watch-post, pitched-roof terracotta Cuban Villa (bookshelf Easter
 *                    egg), parked tan jeep & courtyard wall
 *   Central Bunker   C3/C4 massive brutalist coastal concrete bunker on the y 1.6 m plateau:
 *                    heavy steel vault door, angled concrete blast-arch exits with yellow-black
 *                    hazard stripes, wire-mesh barred bays with yellow hazard signs, curved analog
 *                    control consoles under concrete ceiling beams, open nuclear warhead room
 *                    (Domination B), broad stairs up to the elevated concrete roof deck (y 5.2 m)
 *                    with sandbag cover, firing parapets and coastal radar dish
 *   Main HQ          D2/D3 two-storey terracotta-roofed Cuban headquarters (y 1.6 -> 2F 5.2 m):
 *                    cracked terracotta floors, timber ceiling joists, arched windows,
 *                    "REVOLUCION SI" stucco graffiti, wooden 2F veranda, raftered roof skylights
 *   Rocket Hangar    D3/E3 weathered concrete/corrugated warehouse with pitched gable roof,
 *                    exposed upper gable roof trusses, industrial grid windows, concrete loading
 *                    steps, Cuban flag by the door and rocket nosecone cradled inside
 *   Convoy Road      D3/E3 central dirt road lined with olive military cargo trucks, a tan jeep,
 *                    the coopered-wood Water Silo with iron hoops, and a horizontal fuel tank with
 *                    red steel service stairs
 *   East Hangar      D4/E4 industrial missile assembly hall with steep pitched corrugated gable
 *                    roof, front concrete loading steps with wing walls, arched bay windows, and
 *                    interior steel catwalk (y 5.0 m) opening directly onto the covered 360-degree
 *                    steel balcony wrapping the towering brick Chimney
 *   South Compound   E3/E4 south staging road and curved blast wall; team 1 (Tropas) spawn
 */
import type { Vec3 } from '../math';
import { MapKit, yawTo, type Hole } from './bo-kit';
import { unitVec, type Brush, type MapData, type MaterialDef, type ObjectivePoint, type SpawnPoint } from './types';

const PI = Math.PI;
type P2 = [number, number];
type BrushOpts = Partial<Omit<Brush, 'min' | 'max' | 'mat'>>;

/** Metres per pixel of the 512 px BO1 overhead the layout is traced from. */
export const CRISIS_SCALE = 0.26;
/** Overhead pixel x -> world x (metres). */
export const px = (x: number): number => Math.round((x - 250) * CRISIS_SCALE * 1000) / 1000;
/** Overhead pixel y -> world z (metres). */
export const pz = (y: number): number => Math.round((y - 256) * CRISIS_SCALE * 1000) / 1000;
const pt = (p: P2): P2 => [px(p[0]), pz(p[1])];
const poly = (ps: P2[]): P2[] => ps.map(pt);

/** Key heights (metres). */
export const CRISIS_LEVELS = {
  /** Deep wadeable shallows seabed (0.30 m steps up to dry beach: well under stepHeight 0.45 m). */
  seabed: -0.6,
  /** Ankle-deep wet shoreline terrace. */
  shallows: -0.3,
  /** Caribbean turquoise water surface (render only). */
  water: -0.22,
  /** Dry North Beach sand level (z = -50..-35). */
  beach: 0,
  /** Elevated inland Jungle & Missile Compound Plateau (z >= -27). */
  plateau: 1.6,
  /** Main compound ground level (plateau height). */
  ground: 1.6,
  /** East Hangar catwalk and Covered Brick Chimney Balcony height (1.6 + 3.4 = 5.0 m). */
  catwalk: 5.0,
  /** Central Bunker Roof Deck and Main HQ 2nd floor height (1.6 + 3.6 = 5.2 m). */
  upper: 5.2,
  /** Main HQ terracotta roof height (5.2 + 3.8 = 9.0 m). */
  hqRoof: 9.0,
} as const;
const L = CRISIS_LEVELS;
const P: number = L.plateau; // 1.6 m inland plateau base
const T = 0.35;

export const CRISIS_BOUNDS = { min: { x: -36, y: -6, z: -65 }, max: { x: 34, y: 30, z: 62 } };

/** The playable outline in overhead pixels, clockwise on the overhead (traced from Map Crisis BO.png). */
export const CRISIS_OUTLINE_PX: P2[] = [
  [158, 36], [174, 30], [192, 34], [210, 26], [232, 24], [256, 22], [282, 22], [296, 20], [312, 32],
  [314, 58], [320, 74], [316, 84], [322, 92], [314, 114], [316, 134], [322, 148], [318, 162],
  [338, 158], [354, 162], [362, 174], [362, 194], [354, 208], [342, 210], [334, 206],
  [348, 222], [354, 236], [354, 276], [332, 276], [332, 314], [348, 314], [356, 324], [356, 350],
  [368, 352], [368, 428], [358, 434], [360, 448], [358, 462], [342, 474], [322, 480], [288, 482],
  [256, 482], [238, 470], [238, 448], [232, 448], [232, 422], [204, 422], [196, 408], [184, 392],
  [176, 376], [170, 354], [164, 332], [142, 326], [132, 312], [132, 258], [124, 258], [124, 184],
  [136, 184], [136, 168], [132, 152], [138, 122], [144, 92], [150, 62],
];

/** The playable outline in world metres. */
export const CRISIS_OUTLINE: P2[] = poly(CRISIS_OUTLINE_PX);

const MATERIALS: Record<string, MaterialDef> = {
  sand: { texture: 'cs_sand', uvMul: [1 / 5, 1 / 5] },
  wetSand: { texture: 'cs_wetSand', uvMul: [1 / 4, 1 / 4] },
  water: { texture: 'cs_water', uvMul: [1 / 8, 1 / 8], emissive: 0.16 },
  dirt: { texture: 'fr_dirt', tint: 0xb8a280, uvMul: [1 / 4, 1 / 4] },
  dirtRoad: { texture: 'cs_dirtRoad', uvMul: [1 / 4, 1 / 4] },
  grass: { texture: 'fr_grass', tint: 0x8ea06e, uvMul: [1 / 4, 1 / 4] },
  jungleFloor: { texture: 'fr_grass', tint: 0x6c7c52, uvMul: [1 / 5, 1 / 5] },
  rock: { texture: 'bo_rock', tint: 0x8e8a7c, uvMul: [1 / 4, 1 / 4] },
  rockDark: { texture: 'bo_rock', tint: 0x6c685e, uvMul: [1 / 4, 1 / 4] },
  rockTop: { texture: 'fr_grass', tint: 0x76885c, uvMul: [1 / 4, 1 / 4] },
  bunker: { texture: 'cs_bunker', uvMul: [1 / 3.2, 1 / 3.2] },
  bunkerDark: { texture: 'cs_bunker', tint: 0x80847e, uvMul: [1 / 3.2, 1 / 3.2] },
  bunkerFloor: { texture: 'cs_bunkerFloor', uvMul: [1 / 3.5, 1 / 3.5] },
  concrete: { texture: 'bo_concrete', tint: 0xbab6aa, uvMul: [1 / 3, 1 / 3] },
  plaster: { texture: 'cs_plaster', uvMul: [1 / 3, 1 / 3] },
  plasterInner: { texture: 'cs_plaster', tint: 0xc2b8a4, uvMul: [1 / 3, 1 / 3] },
  tiles: { texture: 'cs_tiles', uvMul: [1 / 2.2, 1 / 2.2] },
  terracottaFloor: { texture: 'cs_terracottaFloor', uvMul: [1 / 2.6, 1 / 2.6] },
  brick: { texture: 'cs_brick', uvMul: [1 / 2.4, 1 / 2.4] },
  woodSilo: { texture: 'cs_woodSilo', uvMul: [2, 1 / 3.2] },
  fuelTank: { texture: 'cs_fuelTank', uvMul: [1, 1 / 2] },
  corr: { texture: 'fr_corr', tint: 0x9ca098, uvMul: [1 / 2.6, 1 / 2.6] },
  corrRust: { texture: 'fr_corr', tint: 0x967058, uvMul: [1 / 2.6, 1 / 2.6] },
  tin: { texture: 'fr_tin', tint: 0xa4a69e, uvMul: [1 / 2.6, 1 / 2.6] },
  planks: { texture: 'bo_planks', tint: 0xa08c74, uvMul: [1 / 2.2, 1 / 2.2] },
  wood: { texture: 'bo_wood', uvMul: [1 / 1.4, 1 / 1.4] },
  woodDark: { texture: 'bo_wood', tint: 0x6e5a46, uvMul: [1 / 1.4, 1 / 1.4] },
  sandbag: { texture: 'bo_sandbag', tint: 0xc8ba9c, uvMul: [1 / 1.6, 1 / 0.9] },
  camoNet: { texture: 'cs_camoNet', side: 'double' },
  steel: { texture: 'steel', uvMul: [1 / 2, 1 / 2] },
  steelDark: { texture: 'steel', tint: 0x5c6266, uvMul: [1 / 2, 1 / 2] },
  redSteel: { texture: 'steel', tint: 0xb63c2c, uvMul: [1 / 1.6, 1 / 1.6] },
  grate: { texture: 'sm_grate', uvMul: [1 / 1.6, 1 / 1.6] },
  rail: { texture: 'sm_rail', side: 'double', uvMul: [1 / 1.2, 1 / 1.1] },
  stairs: { texture: 'rust_stairs', tint: 0x9ea29e, uvMul: [1 / 1.2, 1 / 1.2] },
  console: { texture: 'sm_console', uvMul: [1 / 2, 1 / 1] },
  screens: { texture: 'sm_screens', emissive: 0.55 },
  glass: { texture: 'bo_glass', tint: 0x9cb4be, emissive: 0.14 },
  gridWindow: { texture: 'cs_gridWindow', side: 'double' },
  fence: { texture: 'fence', side: 'double' },
  crate: { texture: 'crate', uvMul: [1 / 1.2, 1 / 1.2] },
  barrel: { texture: 'barrel', tint: 0x5c6a4a, uvMul: [2, 1] },
  barrelRed: { texture: 'barrel', tint: 0xa03c2e, uvMul: [2, 1] },
  hazard: { texture: 'hazard', uvMul: [1 / 1.2, 1 / 1.2] },
  hazardSign: { texture: 'cs_hazardSign', side: 'double' },
  containerGreen: { texture: 'container0', uvMul: [1 / 3, 1 / 2.5] },
  containerRed: { texture: 'container2', uvMul: [1 / 3, 1 / 2.5] },
  hull: { texture: 'bo_carpaint', tint: 0x566446 },
  hullDark: { texture: 'bo_carpaint', tint: 0x3c4834 },
  whiteStar: { texture: 'cs_whiteStar', side: 'double' },
  graffiti: { texture: 'cs_graffiti', side: 'double' },
  truckOlive: { texture: 'bo_carpaint', tint: 0x5a6448 },
  truckCanvas: { texture: 'bo_sandbag', tint: 0x7c8264, uvMul: [1 / 2, 1 / 1.5] },
  jeepTan: { texture: 'bo_carpaint', tint: 0xc2b89c },
  warhead: { texture: 'bo_carpaint', tint: 0x525e48 },
  warheadTip: { texture: 'bo_carpaint', tint: 0xb8382c },
  dish: { texture: 'bo_carpaint', tint: 0xd8d6cc },
  rubber: { texture: 'rubber', uvMul: [1 / 0.4, 1 / 0.4] },
  bark: { texture: 'fr_bark', uvMul: [1, 1 / 2] },
  foliage: { texture: 'fr_foliage', tint: 0x8ea474, uvMul: [1 / 3, 1 / 3] },
  frondTop: { texture: 'fr_frondTop', side: 'double' },
  frondSide: { texture: 'fr_frondSide', side: 'double' },
  bush: { texture: 'fr_bush', side: 'double' },
  flag: { texture: 'cs_flag', side: 'double' },
  hills: { texture: 'cs_hills', side: 'double', fog: false },
  lamp: { texture: 'lamp', emissive: 1 },
  beacon: { texture: 'lamp', tint: 0xff4838, emissive: 1 },
  clip: { texture: 'none' },
};

// ---------------------------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------------------------

const door = (a: number, w = 2.0, h = 2.6, y0 = 0): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0, y1: y0 + h });
const win = (a0: number, a1: number, y0 = 1.05, y1 = 2.25): Hole => ({ a0, a1, y0, y1 });

function inside(P2s: P2[], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = P2s.length - 1; i < P2s.length; j = i++) {
    const [xi, zi] = P2s[i]!;
    const [xj, zj] = P2s[j]!;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** True when (x, z) lies inside the traced BO1 Crisis playable outline. */
export const insideOutline = (x: number, z: number): boolean => inside(CRISIS_OUTLINE, x, z);

interface Cell {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  level: number;
}

/** Cells (size `cell`) where `want` holds, merged into non-overlapping rectangles of equal `level`. */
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
  roofH?: number;
  eave?: number;
  floor?: string;
  t?: number;
  y0?: number;
}

/** A rectangular room with zero overlapping wall corners (W/E walls inset by `t` from N/S walls). */
function room(k: MapKit, x0: number, z0: number, x1: number, z1: number, h: number, mat: string, o: RoomOpts = {}): void {
  const t = o.t ?? T;
  const y0 = o.y0 ?? P;
  const za = o.n === null ? z0 : z0 + t;
  const zb = o.s === null ? z1 : z1 - t;
  const fm = (f: 'px' | 'nx' | 'pz' | 'nz'): BrushOpts => (o.inner ? { faceMats: { [f]: o.inner } } : {});
  if (o.n !== null) k.wall('x', x0, x1, z0 + t / 2, y0, h, t, mat, o.n ?? [], fm('pz'));
  if (o.s !== null) k.wall('x', x0, x1, z1 - t / 2, y0, h, t, mat, o.s ?? [], fm('nz'));
  if (o.w !== null) k.wall('z', za, zb, x0 + t / 2, y0, h, t, mat, o.w ?? [], fm('px'));
  if (o.e !== null) k.wall('z', za, zb, x1 - t / 2, y0, h, t, mat, o.e ?? [], fm('nx'));
  const e = o.eave ?? 0.15;
  const rh = o.roofH ?? 0.28;
  if (o.roof !== null) k.aabb(x0 - e, y0 + h, z0 - e, x1 + e, y0 + h + rh, z1 + e, o.roof ?? 'tiles', { faceMats: { ny: 'concrete' } });
  if (o.floor) k.flatDecal(x1 - x0 - 2 * t, z1 - z0 - 2 * t, o.floor, (x0 + x1) / 2, y0 + 0.02, (z0 + z1) / 2);
}

/**
 * True pitched gable roof made from two opposing `k.ramp` halves meeting cleanly along the ridge,
 * seated atop a thin eave ceiling plate (zero coplanar z-fighting!).
 */
function pitchedGableRoof(
  k: MapKit,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  yEave: number,
  ridgeRise: number,
  mat: string,
  ridgeAxis: 'z' | 'x' = 'z',
  eave = 0.22,
  ceilMat = 'steelDark',
): void {
  const plateH = 0.22;
  k.aabb(x0 - eave, yEave, z0 - eave, x1 + eave, yEave + plateH, z1 + eave, ceilMat, { faceMats: { ny: ceilMat } });
  const ry0 = yEave + plateH;
  const ry1 = ry0 + ridgeRise;
  if (ridgeAxis === 'z') {
    const xm = (x0 + x1) / 2;
    k.ramp(x0 - eave, ry0, z0 - eave, xm, ry1, z1 + eave, '+x', mat);
    k.ramp(xm, ry0, z0 - eave, x1 + eave, ry1, z1 + eave, '-x', mat);
  } else {
    const zm = (z0 + z1) / 2;
    k.ramp(x0 - eave, ry0, z0 - eave, x1 + eave, ry1, zm, '+z', mat);
    k.ramp(x0 - eave, ry0, zm, x1 + eave, ry1, z1 + eave, '-z', mat);
  }
}

function railing(k: MapKit, ax: number, az: number, bx: number, bz: number, y = P, h = 1.0, clip = false): void {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.1) return;
  const ry = Math.atan2(-(bz - az), bx - ax);
  k.wallDecal(len, h, 'rail', (ax + bx) / 2, y, (az + bz) / 2, ry, { seg: Math.max(1, Math.round(len / 3)) });
  if (clip) k.aabb(Math.min(ax, bx) - 0.06, y, Math.min(az, bz) - 0.06, Math.max(ax, bx) + 0.06, y + h, Math.max(az, bz) + 0.06, 'clip', { noRender: true, players: true, bullets: false, sight: false, tag: 'rail' });
}

function crate(k: MapKit, x: number, z: number, s = 1.15, y = P): void {
  k.box(s, s, s, 'crate', x, y, z, { uv: 'raw' });
}

function sandbag(k: MapKit, x0: number, z0: number, x1: number, z1: number, y = P, h = 1.05): void {
  k.aabb(x0, y, z0, x1, y + h, z1, 'sandbag');
}

function ceilingLamp(k: MapKit, x: number, z: number, y: number, r = 9, color: [number, number, number] = [1.2, 1.08, 0.85]): void {
  k.trim(1.0, 0.06, 0.22, 'lamp', x, y - 0.08, z);
  k.light(x, y - 0.35, z, color, r, 'lamp');
}

function lampPost(k: MapKit, x: number, z: number, y = P, h = 4.6): void {
  k.box(0.14, h, 0.14, 'steelDark', x, y, z, { collide: false });
  k.trim(0.55, 0.1, 0.28, 'steelDark', x, y + h - 0.08, z);
  k.trim(0.36, 0.06, 0.18, 'lamp', x, y + h - 0.14, z);
  k.light(x, y + h - 0.4, z, [1.3, 1.1, 0.82], 12, 'lamp');
  k.glow(x, y + h - 0.22, z, [1.0, 0.88, 0.65], 1.1, 'lamp');
}

/** Tropical palm tree: curved-looking trunk + crossed frond crown (render-only canopy). */
function palm(k: MapKit, x: number, z: number, h = 8.0, y = P, collide = false): void {
  k.cyl(0.22, h, 6, 'bark', x, y + h / 2, z, { collide });
  const r = hash(x, z) * PI;
  const cw = h * 0.52;
  k.flatDecal(cw, cw, 'frondTop', x, y + h + 0.06, z, { ry: r, uv: 'raw', seg: 1 });
  k.wallDecal(cw, 2.2, 'frondSide', x, y + h - 1.4, z, r, { uv: 'raw', seg: 1 });
  k.wallDecal(cw, 2.2, 'frondSide', x, y + h - 1.4, z, r + PI / 2, { uv: 'raw', seg: 1 });
}

/** Military cargo truck facing +z or -z (`dir = 1` faces south, `-1` faces north), seated at `y`. */
function cargoTruck(k: MapKit, cx: number, cz: number, dir: 1 | -1, y = P): void {
  const bedZ0 = dir === 1 ? cz - 2.6 : cz - 0.9;
  const bedZ1 = dir === 1 ? cz + 0.9 : cz + 2.6;
  const cabZ0 = dir === 1 ? cz + 0.9 : cz - 2.6;
  const cabZ1 = dir === 1 ? cz + 2.5 : cz - 0.9;
  k.aabb(cx - 1.15, y + 0.45, bedZ0, cx + 1.15, y + 1.35, bedZ1, 'truckOlive');
  k.aabb(cx - 1.1, y + 1.35, bedZ0 + 0.05, cx + 1.1, y + 2.5, bedZ1 - 0.05, 'truckCanvas');
  k.aabb(cx - 1.05, y + 0.45, cabZ0, cx + 1.05, y + 1.35, cabZ1, 'truckOlive');
  const windZ0 = dir === 1 ? cabZ0 : cabZ0 + 0.55;
  const windZ1 = dir === 1 ? cabZ1 - 0.55 : cabZ1;
  k.aabb(cx - 0.98, y + 1.35, windZ0, cx + 0.98, y + 2.25, windZ1, 'truckOlive', { faceMats: { pz: 'glass', nz: 'glass' } });
  k.aabb(cx - 1.05, y, cz - 2.4, cx + 1.05, y + 0.45, cz + 2.4, 'rubber');
}

/** Light Cuban military jeep (`w = 1.9, d = 3.8`), seated at `y`. */
function jeep(k: MapKit, cx: number, cz: number, mat = 'jeepTan', y = P): void {
  k.aabb(cx - 0.9, y, cz - 1.7, cx + 0.9, y + 0.42, cz + 1.7, 'rubber');
  k.aabb(cx - 0.95, y + 0.42, cz - 1.85, cx + 0.95, y + 1.15, cz + 1.85, mat);
  k.aabb(cx - 0.88, y + 1.15, cz - 0.95, cx + 0.88, y + 1.82, cz + 0.65, mat, { faceMats: { pz: 'glass', nz: 'glass' } });
}

/** Nuclear warhead / rocket nosecone resting horizontally on a steel cradle (icon of Crisis). */
function warheadProp(k: MapKit, cx: number, cz: number, y = P, axis: 'x' | 'z' = 'z', collide = true): void {
  if (axis === 'z') {
    k.aabb(cx - 0.75, y, cz - 1.9, cx + 0.75, y + 0.55, cz + 1.9, 'steelDark', { collide });
    k.cyl(0.55, 3.0, 10, 'warhead', cx, y + 1.1, cz - 0.2, { axis: 'z', collide });
    k.cyl(0.36, 0.85, 10, 'warheadTip', cx, y + 1.1, cz + 1.7, { axis: 'z', collide });
  } else {
    k.aabb(cx - 1.9, y, cz - 0.75, cx + 1.9, y + 0.55, cz + 0.75, 'steelDark', { collide });
    k.cyl(0.55, 3.0, 10, 'warhead', cx - 0.2, y + 1.1, cz, { axis: 'x', collide });
    k.cyl(0.36, 0.85, 10, 'warheadTip', cx + 1.7, y + 1.1, cz, { axis: 'x', collide });
  }
}

// ---------------------------------------------------------------------------------------------
// Ground: Caribbean Beach Shallows -> Uphill Coastal Ramps -> Elevated Missile Base Plateau
// ---------------------------------------------------------------------------------------------

/** Gently curving Cuban north shoreline (world z where dry beach meets wet shallows). */
function shoreZ(x: number): number {
  return -48.5 + 2.0 * Math.sin((x + 6) * 0.085);
}

/**
 * Ground surface height at (x, z):
 *  - z < -35: stepped seabed (-0.60) -> wet shallows (-0.30) -> dry beach sand (0.0)
 *  - z in [-35, -27]: West & Center coastal uphill ramps (0.0 -> 1.6 m), flanked by the elevated
 *    West Coastal Cliff Overlook & rock cliff plateaus (1.6 m)
 *  - z >= -27: elevated inland Jungle & Missile Compound Plateau (1.6 m)
 */
export function crisisGroundLevel(x: number, z: number): number {
  if (z >= -27) return P;
  if (z >= -35) {
    const inWestRamp = x >= -25.5 && x <= -17.2;
    const inCenterRamp = x >= -5.8 && x <= 7.4;
    if (inWestRamp || inCenterRamp) {
      const t = (z - -35) / 8;
      return Math.round(P * t * 1000) / 1000;
    }
    return P;
  }
  const s = shoreZ(x);
  if (z < s - 5.0) return L.seabed;
  if (z < s) return L.shallows;
  return L.beach;
}
const groundY = crisisGroundLevel;

function ground(k: MapKit): void {
  const b = CRISIS_BOUNDS;
  const x0 = b.min.x; // -36
  const x1 = b.max.x; // +34
  const z0 = b.min.z; // -65
  const z1 = b.max.z; // +62

  // Out-of-bounds surrounding Caribbean ocean (north, NW, NE) & elevated coastal Cuban jungle (E, S, SW).
  // Strictly partitioned around [x0, x1] x [z0, z1] so zero slabs ever overlap.
  k.aabb(-260, -2.5, -260, 260, L.water, z0, 'water', { collide: false, hide: ['ny'] });
  k.aabb(-260, -2.5, z0, x0, L.water, -35, 'water', { collide: false, hide: ['ny'] });
  k.aabb(-260, -2.5, -35, x0, P, z1, 'jungleFloor', { collide: false, hide: ['ny'] });
  k.aabb(x1, -2.5, z0, 260, L.water, -35, 'water', { collide: false, hide: ['ny'] });
  k.aabb(x1, -2.5, -35, 260, P, z1, 'jungleFloor', { collide: false, hide: ['ny'] });
  k.aabb(-260, -2.5, z1, 260, P, 260, 'jungleFloor', { collide: false, hide: ['ny'] });

  // 1) North Beach & Shallows (z = -65..-35, exact 30 m span -> 2 m raster cells).
  const beachCells = raster(x0, z0, x1, -35, 2.0, () => true, (x, z) => groundY(x, z));
  for (const r of beachCells) {
    const mat = r.level < 0 ? 'wetSand' : 'sand';
    k.aabb(r.x0, -2.5, r.z0, r.x1, r.level, r.z1, mat, { hide: ['ny'] });
  }
  // Render-only turquoise Caribbean water sheet strictly over submerged cells (y = -0.22 > -0.30).
  const wet = raster(x0, z0, x1, -35, 2.0, (x, z) => groundY(x, z) < 0);
  for (const r of wet) k.aabb(r.x0, L.water - 0.015, r.z0, r.x1, L.water, r.z1, 'water', { collide: false, hide: ['ny', 'px', 'nx', 'pz', 'nz'] });

  // 2) Coastal Uphill Slope Band (z = -35..-27): 5 strictly non-overlapping x-slices across [-36..34].
  //   a) West Coastal Cliff Overlook (x -36..-25.5, y = 1.6) overlooking the landing craft & beach!
  k.aabb(x0, -2.5, -35, -25.5, P, -27, 'sand', { hide: ['ny'], faceMats: { px: 'rock', nz: 'rock' } });
  //   b) West Beach Coastal Ramp (x -25.5..-17.2, smoothly climbing 0.0 -> 1.6 m, slope 20%)
  k.aabb(-25.5, -2.5, -35, -17.2, 0, -27, 'sand', { hide: ['ny'] });
  k.ramp(-25.5, 0, -35, -17.2, P, -27, '+z', 'sand');
  //   c) Base under B2/B3 West-Center Rock Outcrop (x -17.2..-5.8, y = 1.6)
  k.aabb(-17.2, -2.5, -35, -5.8, P, -27, 'rock', { hide: ['ny'], faceMats: { py: 'sand' } });
  //   d) Center Canyon Sandy Ramp (x -5.8..+7.4, smoothly climbing 0.0 -> 1.6 m under the Rock Arch!)
  k.aabb(-5.8, -2.5, -35, 7.4, 0, -27, 'sand', { hide: ['ny'] });
  k.ramp(-5.8, 0, -35, 7.4, P, -27, '+z', 'sand');
  //   e) Base under B3 East Ridge (x +7.4..+34, y = 1.6)
  k.aabb(7.4, -2.5, -35, x1, P, -27, 'rock', { hide: ['ny'], faceMats: { py: 'dirt' } });

  // 3) Elevated Inland Jungle & Missile Base Plateau (z = -27..62, y = 1.6 m).
  k.aabb(x0, -2.5, -27, x1, P, -20, 'sand', { hide: ['ny'], faceMats: { nz: 'rock' } });
  k.aabb(x0, -2.5, -20, x1, P, z1, 'dirt', { hide: ['ny'] });

  // Non-overlapping exterior ground detail decals strictly on the flat y = 1.6 m plateau.
  k.flatDecal(13.0, 44.0, 'dirtRoad', 11.0, P + 0.012, 36.0, { seg: 8 });
  k.flatDecal(10.0, 10.0, 'grass', 22.0, P + 0.012, -18.5, { seg: 3 });
  k.flatDecal(10.0, 9.6, 'bunkerFloor', -23.0, P + 0.012, 15.2, { seg: 3 });
  k.flatDecal(14.0, 6.0, 'dirtRoad', 12.0, P + 0.012, 11.0, { seg: 4 });
}

/** Airtight perimeter clip outside CRISIS_OUTLINE + outer bounds box. */
function perimeter(k: MapKit): void {
  const b = CRISIS_BOUNDS;
  for (const r of raster(b.min.x, b.min.z, b.max.x, b.max.z, 1.0, (x, z) => !insideOutline(x, z))) {
    k.clip(r.x0, b.min.y, r.z0, r.x1, 20, r.z1, 'perimeter');
  }
  k.perimeter(b, 20, 0.5);
}

// ---------------------------------------------------------------------------------------------
// North Beach: Olive-Drab Landing Craft w/ White Stars, Timber Dock & West Cliff Overlook
// ---------------------------------------------------------------------------------------------

/**
 * Olive-drab amphibious landing craft (BO1 Crisis North Beach) with sloped armored north prow,
 * crisp white 5-point military star stencils on both hull flanks, open troop well & south ramp.
 */
function landingCraft(k: MapKit, cx: number, cz: number, floorY: number): void {
  const hw = 1.8;
  const hd = 3.5;
  const t = 0.26;
  const wh = 1.25;
  // Solid dark olive lower hull from seabed up to troop well floor.
  k.aabb(cx - hw, -1.2, cz - hd, cx + hw, floorY, cz + hd, 'hullDark');
  // Sloped armored north prow rising smoothly from water to stern bulkhead (walkable up into well).
  k.aabb(cx - hw, -1.2, cz - hd - 1.15, cx + hw, floorY - 0.12, cz - hd, 'hullDark');
  k.ramp(cx - hw, floorY - 0.12, cz - hd - 1.15, cx + hw, floorY + wh, cz - hd, '+z', 'hull');
  // North bulkhead & West/East armored gunwale walls (non-overlapping corners).
  k.aabb(cx - hw, floorY, cz - hd, cx + hw, floorY + wh, cz - hd + t, 'hull');
  k.aabb(cx - hw, floorY, cz - hd + t, cx - hw + t, floorY + wh, cz + hd, 'hull');
  k.aabb(cx + hw - t, floorY, cz - hd + t, cx + hw, floorY + wh, cz + hd, 'hull');
  // Lowered steel bow ramp on south end (+z), flush with beach sand so players walk right in/out.
  k.aabb(cx - hw + t, floorY - 0.12, cz + hd, cx + hw - t, floorY, cz + hd + 1.25, 'steelDark');
  // Crisp weathered white military star stencils on both outer olive-drab flanks!
  k.wallDecal(1.05, 1.05, 'whiteStar', cx - hw - 0.03, floorY + 0.12, cz + 0.4, -PI / 2, { uv: 'raw', seg: 1 });
  k.wallDecal(1.05, 1.05, 'whiteStar', cx + hw + 0.03, floorY + 0.12, cz + 0.4, PI / 2, { uv: 'raw', seg: 1 });
}

function northBeach(k: MapKit): void {
  // West beached amphibious landing craft (A2), >= 2.8 m clear north of the West Ramp (z = -35).
  landingCraft(k, -22.2, -42.5, 0.22);
  // North-Center amphibious landing craft in shallow surf (A3).
  landingCraft(k, -4.5, -50.2, 0.05);

  // Wooden coastal dock/pier jutting north into the turquoise shallows (A2).
  k.aabb(-19.8, -0.1, -55.4, -16.2, 0.12, -47.2, 'planks', { faceMats: { ny: 'wood' } });
  for (const x of [-19.5, -16.5]) {
    for (const z of [-55.0, -51.5, -48.0]) k.cyl(0.14, 1.4, 6, 'wood', x, -0.45, z, { collide: false });
  }

  // Beach sandbag lines & crate cover facing south toward the uphill coastal canyon.
  sandbag(k, 6.0, -44.2, 10.2, -43.4, 0, 1.0);
  sandbag(k, -14.5, -45.4, -10.5, -44.6, 0, 1.0);
  crate(k, 10.6, -49.5, 1.1, L.shallows);

  // Elevated West Coastal Cliff Overlook (B2, y = 1.6 m): sandbagged firing nest overlooking the
  // beached landing craft and Caribbean surf below!
  sandbag(k, -28.6, -34.5, -25.8, -33.7, P, 1.0);
  crate(k, -28.0, -31.8, 1.05, P);

  // Beach palms (well clear in open sand).
  palm(k, -14.5, -50.0, 7.5, L.shallows, false);
  palm(k, 12.2, -41.5, 8.2, 0, false);
  palm(k, 1.2, -40.5, 7.8, 0, false);
}

// ---------------------------------------------------------------------------------------------
// Tropical Limestone Cliffs, Natural Beach Rock Arch & West Tunnel Arch w/ Camo Netting
// ---------------------------------------------------------------------------------------------

interface RockDef {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  baseY: number;
  h: number;
  palms?: [number, number, number][];
}

/**
 * Tiered dark coastal limestone outcrop with player clip above (no standing on rock tops,
 * zero tight crevices, zero coplanar overlaps with ground slabs).
 */
function rockMass(k: MapKit, r: RockDef): void {
  const { x0, z0, x1, z1, baseY, h } = r;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const w = x1 - x0;
  const d = z1 - z0;
  const midY = baseY + h * 0.62;
  const topY = baseY + h;
  k.aabb(x0, baseY, z0, x1, midY, z1, 'rock', { hide: ['ny'], faceMats: { py: 'rockTop' } });
  if (w > 2.6 && d > 2.6) {
    const ix = Math.min(1.0, w * 0.22);
    const iz = Math.min(1.0, d * 0.22);
    k.aabb(x0 + ix, midY, z0 + iz, x1 - ix, topY, z1 - iz, 'rockDark', { hide: ['ny'], faceMats: { py: 'rockTop' } });
  }
  k.clip(x0, baseY + 0.4, z0, x1, 18, z1, 'rock');
  for (const [px0, pz0, ph] of r.palms ?? []) palm(k, cx + px0, cz + pz0, ph, topY, false);
}

function rockOutcrops(k: MapKit): void {
  const rocks: RockDef[] = [
    // A2/B2 North beach outcrop (sits on dry beach sand y = 0)
    { x0: -14.6, z0: -43.0, x1: -6.8, z1: -37.2, baseY: 0, h: 4.4, palms: [[-1.2, 0.4, 7.5], [1.4, -0.5, 6.8]] },
    // B2/B3 Large West-Center cliff mass (flush atop the [-17.2..-5.8, -35..-27] plateau slab!)
    { x0: -17.2, z0: -35.0, x1: -5.8, z1: -27.0, baseY: P, h: 5.4, palms: [[-2.0, 0.2, 8.2], [2.2, -0.4, 7.4]] },
    // B2 West Coastal Knoll (on plateau y = 1.6; 3.8 m clear from west outline, frames West Tunnel Arch)
    { x0: -25.8, z0: -26.0, x1: -22.6, z1: -22.2, baseY: P, h: 3.8, palms: [[0, 0, 7.2]] },
    // B3 East Ridge (flush atop [7.4..34, -35..-27] plateau & fused into east outline)
    { x0: 7.4, z0: -35.0, x1: 19.0, z1: -25.2, baseY: P, h: 5.6, palms: [[-2.4, 0.8, 8.6], [1.8, -0.6, 7.8]] },
    // B2/B3 Center-West Mass (gap to B2 Barracks -16.6 is 2.6 m)
    { x0: -14.0, z0: -24.4, x1: -5.2, z1: -15.4, baseY: P, h: 5.6, palms: [[-1.5, 1.0, 8.4], [1.8, -1.2, 7.6]] },
    // B3/C3 East-Center Crag (divides Center Canyon from East B4 Cove)
    { x0: 4.2, z0: -15.6, x1: 12.2, z1: -9.4, baseY: P, h: 5.0, palms: [[0.5, 0.2, 8.0]] },
    // C2/C3 Central Spine ("Sniper Rock Wall" between West Villa and Central Bunker)
    { x0: -12.6, z0: -10.8, x1: -6.6, z1: 8.6, baseY: P, h: 6.2, palms: [[0, -4.0, 8.5], [0.4, 3.2, 7.8]] },
  ];
  for (const r of rocks) rockMass(k, r);

  // --- ICONIC NATURAL LIMESTONE ROCK ARCH BRIDGING THE SANDY CENTER CANYON ASCENT ---
  // East limestone arch pier rising out of the Center Canyon ramp (6.4 m tunnel west, 5.0 m ramp east!)
  k.aabb(0.6, 0, -31.6, 2.4, 4.8, -28.6, 'rock', { hide: ['ny'] });
  k.clip(0.6, 0.4, -31.6, 2.4, 18, -28.6, 'rock');
  // Overhead sculpted limestone arch bridge spanning from West-Center cliff (-5.8) to East Pier (+2.4)
  // Clear headroom >= 3.5 m above the sandy ramp surface (ramp y <= 1.2 at z = -29).
  k.aabb(-5.8, 4.8, -31.8, 2.4, 6.4, -28.4, 'rockDark', { faceMats: { py: 'rockTop', ny: 'rockDark' } });
  k.aabb(-5.0, 6.4, -31.2, 1.6, 7.2, -29.0, 'rock', { hide: ['ny'], faceMats: { py: 'rockTop' } });
  // Natural angled underside corbel shoulders giving the unmistakable jagged arch opening silhouette!
  k.trim(0.85, 0.9, 3.1, 'rockDark', -5.35, 3.9, -30.1);
  k.trim(0.85, 0.9, 3.1, 'rockDark', 0.15, 3.9, -30.1);
  k.clip(-5.8, 4.8, -31.8, 2.4, 18, -28.4, 'rock');
  palm(k, -2.6, -30.1, 7.8, 7.2, false);
  palm(k, 1.2, -30.0, 7.0, 7.2, false);

  // --- WEST CANYON TUNNEL ARCH & OVERHEAD SUSPENDED CAMO NETTING (B2) ---
  // Limestone/concrete tunnel arch spanning between West Coastal Knoll (-22.6) and Center-West Mass (-14.0)
  // at z = -24.4..-22.4 (clear headroom 3.2 m above y = 1.6 m, wide 8.6 m span!).
  k.aabb(-22.6, P + 3.2, -24.4, -14.0, P + 4.8, -22.4, 'rockDark', { faceMats: { py: 'rockTop', ny: 'bunkerDark' } });
  k.trim(0.9, 0.85, 1.85, 'rock', -22.15, P + 2.35, -23.4);
  k.trim(0.9, 0.85, 1.85, 'rock', -14.45, P + 2.35, -23.4);
  k.clip(-22.6, P + 3.2, -24.4, -14.0, 18, -22.4, 'rock');
  // Crate tucked cleanly beside the west tunnel mouth.
  crate(k, -22.0, -25.1, 1.0, P);
  // Suspended overhead olive military camo netting strung between the B2 cliffs & West Barracks!
  k.aabb(-26.0, P + 3.7, -22.2, -14.2, P + 3.75, -15.4, 'camoNet', { collide: false });
}

// ---------------------------------------------------------------------------------------------
// West Lane: Camo Barracks, Coastal Watch-Post, Pitched-Roof Cuban Villa (B2 / C2 / D2)
// ---------------------------------------------------------------------------------------------

function westCompound(k: MapKit): void {
  // B2 Camo-Netted Guard Shed (solid corrugated tin roof + overhead camo net)
  room(k, -29.2, -15.2, -23.6, -11.6, 3.0, 'planks', {
    y0: P,
    n: [win(-28.0, -25.0)],
    s: [door(-26.4, 2.0, 2.5)],
    w: [win(-14.2, -12.6)],
    e: [door(-13.4, 1.8, 2.5)],
    inner: 'planks',
    roof: 'tin',
    floor: 'bunkerFloor',
  });
  k.aabb(-29.2, P + 3.35, -15.2, -20.4, P + 3.4, -11.6, 'camoNet', { collide: false });

  // B2 Long Camo Supply Barracks (solid corrugated roof + overhead camo net)
  room(k, -20.4, -18.0, -16.6, -7.8, 3.2, 'bunker', {
    y0: P,
    n: [door(-18.5, 1.8, 2.5)],
    s: [door(-18.5, 1.8, 2.5)],
    w: [door(-12.8, 2.0, 2.5), win(-16.8, -14.8), win(-10.8, -9.0)],
    e: [win(-15.5, -11.0)],
    inner: 'plasterInner',
    roof: 'corr',
    floor: 'bunkerFloor',
  });
  k.aabb(-20.6, P + 3.55, -18.2, -16.4, P + 3.6, -7.6, 'camoNet', { collide: false });
  ceilingLamp(k, -18.5, -12.9, P + 3.2, 8);

  // C2 West Coastal Watch-Post (flush against west outline x = -32.4, solid bunker roof)
  room(k, -32.4, -4.0, -27.6, 4.4, 3.2, 'bunker', {
    y0: P,
    n: [win(-31.2, -28.8)],
    s: [win(-31.2, -28.8)],
    w: [],
    e: [door(0.2, 2.2, 2.6), win(-3.0, -1.5), win(1.9, 3.4)],
    inner: 'bunkerDark',
    roof: 'bunker',
    floor: 'bunkerFloor',
  });
  k.box(0.8, 1.1, 2.2, 'console', -31.6, P, 0.2);
  ceilingLamp(k, -30.0, 0.2, P + 3.2, 8);

  // C2 Terracotta-Roofed Cuban Villa ("small building right of flag A", pitched terracotta roof!)
  room(k, -22.6, -3.4, -15.4, 9.6, 3.6, 'plaster', {
    y0: P,
    n: [door(-19.0, 2.0, 2.6)],
    s: [door(-19.0, 2.0, 2.6)],
    w: [door(-0.4, 2.0, 2.6), door(6.2, 2.0, 2.6), win(1.8, 4.2)],
    e: [door(3.0, 2.0, 2.6), win(-2.0, 0.4), win(5.8, 8.0)],
    inner: 'plasterInner',
    roof: null,
    floor: 'terracottaFloor',
  });
  pitchedGableRoof(k, -22.6, -3.4, -15.4, 9.6, P + 3.6, 1.35, 'tiles', 'z', 0.25, 'woodDark');
  // Interior partition wall with wide central doorway.
  k.wall('x', -22.25, -15.75, 3.0, P, 3.6, 0.25, 'plasterInner', [door(-19.0, 2.2, 2.6)]);
  // Dr. Richtofen bookshelf & table flush against interior wall (BO1 Crisis trivia!).
  k.aabb(-16.25, P, -2.6, -15.75, P + 2.2, -0.4, 'wood');
  k.aabb(-22.25, P, 7.4, -20.6, P + 0.85, 9.25, 'wood');
  ceilingLamp(k, -19.0, -0.2, P + 3.6, 9);
  ceilingLamp(k, -19.0, 6.4, P + 3.6, 9);

  // Parked tan Cuban jeep in the wide C2 courtyard & concrete L-wall cover.
  jeep(k, -25.4, 6.6, 'jeepTan', P);
  k.aabb(-25.8, P, 12.6, -20.0, P + 1.15, 13.3, 'bunker');
  k.aabb(-25.8, P, 13.3, -25.1, P + 1.15, 15.6, 'bunker');
  lampPost(k, -26.8, -6.5, P);
  lampPost(k, -20.5, 11.4, P);
}

// ---------------------------------------------------------------------------------------------
// B4 East Coastal Cove (elevated plateau bluff y = 1.6 m)
// ---------------------------------------------------------------------------------------------

function eastCove(k: MapKit): void {
  sandbag(k, 21.0, -21.2, 24.8, -20.4, P, 1.05);
  crate(k, 24.4, -16.8, 1.15, P);
  palm(k, 25.8, -21.5, 8.0, P, false);
  palm(k, 16.5, -17.0, 7.6, P, false);
  lampPost(k, 20.5, -13.0, P);
}

// ---------------------------------------------------------------------------------------------
// Central Coastal Concrete Bunker (C3 / C4: y 1.6 m floor, y 5.2 m walkable roof deck)
// ---------------------------------------------------------------------------------------------

function centralBunker(k: MapKit): void {
  const x0 = -4.0;
  const xMid = 6.0;
  const x1 = 26.8; // flush against east C4 outline!
  const z0 = -6.0;
  const z1 = 7.0;
  const H = L.upper - 0.3 - P; // 3.3 m wall height, strictly under the 4.9..5.2 roof slab!
  const ceilY = P + H; // 4.9 m
  const t = 0.4;

  // Outer brutalist concrete walls (N/S full span, W/E inset by t -> zero overlapping corners).
  k.wall('x', x0, x1, z0 + t / 2, P, H, t, 'bunker', [
    win(-3.0, -1.2, 1.1, 2.2),
    door(0.6, 2.4, 2.7),
    win(2.8, 5.0, 1.1, 2.2),
    win(7.6, 11.2, 1.1, 2.2),
    door(16.5, 2.6, 2.7),
    win(20.0, 23.6, 1.1, 2.2),
  ], { faceMats: { pz: 'bunkerDark' } });

  k.wall('x', x0, x1, z1 - t / 2, P, H, t, 'bunker', [
    win(-3.0, -1.0, 1.1, 2.2),
    door(1.0, 2.6, 2.7),
    win(3.2, 5.2, 1.1, 2.2),
    win(7.6, 10.6, 1.1, 2.2),
    door(20.0, 2.6, 2.7),
    win(23.0, 25.4, 1.1, 2.2),
  ], { faceMats: { nz: 'bunkerDark' } });

  k.wall('z', z0 + t, z1 - t, x0 + t / 2, P, H, t, 'bunker', [
    win(-4.8, -2.4, 1.1, 2.2),
    door(0.5, 2.4, 2.7),
    win(3.4, 5.6, 1.1, 2.2),
  ], { faceMats: { px: 'bunkerDark' } });

  // East wall (x1 = 26.8): wire-mesh barred observation bay into the Hidden Warhead Warehouse!
  k.wall('z', z0 + t, z1 - t, x1 - t / 2, P, H, t, 'bunker', [
    win(-3.2, 4.2, 1.0, 2.6),
  ], { faceMats: { nx: 'bunkerDark' } });
  k.wallDecal(7.4, 1.6, 'gridWindow', x1 - t / 2, P + 1.0, 0.5, -PI / 2, { seg: 3 });
  // Vertical conduit pipes & yellow triangular hazard placards beside the barred warhead bay!
  k.cyl(0.11, 2.9, 6, 'steelDark', x1 - t - 0.16, P + 1.45, -3.55, { collide: false });
  k.cyl(0.11, 2.9, 6, 'steelDark', x1 - t - 0.16, P + 1.45, 4.55, { collide: false });
  k.wallDecal(0.65, 0.65, 'hazardSign', x1 - t - 0.03, P + 1.55, -4.4, -PI / 2, { uv: 'raw', seg: 1 });
  k.wallDecal(0.65, 0.65, 'hazardSign', x1 - t - 0.03, P + 1.55, 5.3, -PI / 2, { uv: 'raw', seg: 1 });

  // Interior dividing wall separating West Command Vestibule from East Missile Warhead Room (Dom B).
  k.wall('z', z0 + t, z1 - t, xMid, P, H, 0.35, 'bunkerDark', [door(0.5, 3.2, 2.7), door(-3.6, 2.0, 2.6)]);

  // Heavy steel blast-vault door frames + swung-open steel vault door leaf flush against dividing wall!
  k.trim(0.42, 0.2, 3.35, 'steelDark', xMid, P + 2.66, 0.5);
  k.trim(0.16, 2.65, 1.45, 'steelDark', xMid - 0.28, P, 2.88); // open vault leaf swung flat against wall
  k.wallDecal(0.6, 0.6, 'hazardSign', xMid - 0.2, P + 1.6, -1.65, -PI / 2, { uv: 'raw', seg: 1 });

  // Angled concrete blast-arch exits with yellow-black hazard-striped thresholds (south & north portals)!
  for (const [dx, dz, dir] of [[1.0, z1, 1], [20.0, z1, 1], [16.5, z0, -1]] as const) {
    // Sloped blast-arch cheek buttresses framing the portal cleanly outside the 2.6 m doorway.
    k.trim(0.45, 2.85, 0.55, 'bunkerDark', dx - 1.52, P, dz + dir * 0.28);
    k.trim(0.45, 2.85, 0.55, 'bunkerDark', dx + 1.52, P, dz + dir * 0.28);
    k.trim(3.5, 0.38, 0.6, 'bunkerDark', dx, P + 2.72, dz + dir * 0.28);
    // Yellow-black hazard-striped threshold & blast lip decal (zero snag, unmistakable BO1 look!).
    k.flatDecal(2.7, 0.85, 'hazard', dx, P + 0.025, dz + dir * 0.35, { seg: 1 });
  }

  // Ground floor concrete slab decal (inside walls).
  k.flatDecal(x1 - x0 - 2 * t, z1 - z0 - 2 * t, 'bunkerFloor', (x0 + x1) / 2, P + 0.02, (z0 + z1) / 2, { seg: 6 });

  // Heavy poured concrete ceiling beams spanning under the bunker roof deck!
  for (const bx of [-1.0, 2.8, 9.6, 15.6, 21.6]) {
    k.trim(0.38, 0.34, z1 - z0 - 2 * t, 'bunkerDark', bx, ceilY - 0.34, (z0 + z1) / 2);
  }

  // Elevated Concrete Bunker Roof Deck (strictly y = 4.9 .. 5.2, zero overlap with walls!).
  k.aabb(x0, ceilY, z0, x1, L.upper, z1, 'bunker', { faceMats: { ny: 'bunkerDark' } });

  // Interior props: curved/multi-bay analog control consoles & glowing monitor banks (flush on walls!).
  k.aabb(3.2, P, -5.6, 5.8, P + 1.05, -4.5, 'console', { faceMats: { py: 'steel' } });
  k.aabb(3.2, P + 1.05, -5.6, 5.8, P + 2.45, -5.25, 'steelDark', { faceMats: { pz: 'screens' } });
  k.aabb(-3.6, P, 5.4, -1.0, P + 1.0, 6.6, 'console', { faceMats: { py: 'steel' } });

  // East Missile Room (C4): iconic open nuclear warhead on steel cradle + wrap-around analog control banks.
  warheadProp(k, 16.2, 0.5, P, 'z', true);
  k.aabb(7.2, P, -5.6, 13.6, P + 1.05, -4.6, 'console', { faceMats: { py: 'steel' } });
  k.aabb(8.0, P + 1.05, -5.6, 12.8, P + 2.5, -5.25, 'steelDark', { faceMats: { pz: 'screens' } });
  k.aabb(6.2, P, -5.6, 7.2, P + 1.05, -3.4, 'console', { faceMats: { py: 'steel' } });
  crate(k, 23.6, -4.8, 1.15, P);
  crate(k, 23.6, 5.6, 1.15, P);

  // Bunker interior lighting tucked between concrete ceiling beams.
  ceilingLamp(k, 1.0, 0.5, ceilY, 11);
  ceilingLamp(k, 12.2, 0.5, ceilY, 12, [1.25, 1.05, 0.78]);
  ceilingLamp(k, 20.8, 0.5, ceilY, 12, [1.25, 0.96, 0.72]);

  // Scenic out-of-bounds Hidden Nuclear Warhead Warehouse visible through the east C4 barred bay!
  const wx0 = 27.4;
  const wx1 = 41.0;
  k.flatDecal(wx1 - wx0, 15.0, 'bunkerFloor', (wx0 + wx1) / 2, P + 0.02, 0.5, { seg: 4 });
  k.aabb(wx0, P + 5.4, -7.0, wx1, P + 5.8, 8.0, 'bunkerDark', { collide: false });
  k.aabb(wx1, P, -7.0, wx1 + 0.4, P + 5.4, 8.0, 'bunker', { collide: false });
  k.aabb(wx0, P, -7.4, wx1 + 0.4, P + 5.4, -7.0, 'bunker', { collide: false });
  k.aabb(wx0, P, 8.0, wx1 + 0.4, P + 5.4, 8.4, 'bunker', { collide: false });
  warheadProp(k, 31.5, -3.2, P, 'x', false);
  warheadProp(k, 31.5, 0.5, P, 'x', false);
  warheadProp(k, 31.5, 4.2, P, 'x', false);
  k.light(32.5, P + 4.4, 0.5, [1.5, 0.85, 0.45], 16, 'lamp');

  // --- TWO BROAD CONCRETE STAIRCASES UP TO THE BUNKER ROOF DECK (y = 1.6 -> 5.2) ---
  k.stairs(-2.0, P, z0 - 2.2, 4.0, L.upper, z0, '+x', 'stairs', 16);
  k.aabb(4.0, ceilY, z0 - 2.2, 6.6, L.upper, z0, 'bunker', { faceMats: { ny: 'bunkerDark' } });
  k.box(0.35, H, 0.35, 'bunkerDark', 6.4, P, z0 - 2.0);
  railing(k, 4.0, z0 - 2.2, 6.6, z0 - 2.2, L.upper, 1.0, false);

  k.stairs(10.0, P, z1, 16.0, L.upper, z1 + 2.2, '-x', 'stairs', 16);
  k.aabb(7.4, ceilY, z1, 10.0, L.upper, z1 + 2.2, 'bunker', { faceMats: { ny: 'bunkerDark' } });
  k.box(0.35, H, 0.35, 'bunkerDark', 7.6, P, z1 + 2.0);
  railing(k, 7.4, z1 + 2.2, 10.0, z1 + 2.2, L.upper, 1.0, false);

  // --- BUNKER ROOF DECK (y = 5.2 m): parapets with wide drop edges, sandbags, vent hatch & radar ---
  const pH = 1.05;
  k.aabb(x0, L.upper, z0, 3.8, L.upper + pH, z0 + 0.35, 'bunker');
  k.aabb(7.0, L.upper, z0, 13.0, L.upper + pH, z0 + 0.35, 'bunker');
  k.aabb(17.5, L.upper, z0, x1, L.upper + pH, z0 + 0.35, 'bunker');
  k.aabb(x0, L.upper, z1 - 0.35, -1.0, L.upper + pH, z1, 'bunker');
  k.aabb(3.5, L.upper, z1 - 0.35, 7.2, L.upper + pH, z1, 'bunker');
  k.aabb(10.2, L.upper, z1 - 0.35, 19.5, L.upper + pH, z1, 'bunker');
  k.aabb(x0, L.upper, z0 + 0.35, x0 + 0.35, L.upper + pH, -1.5, 'bunker');
  k.aabb(x0, L.upper, 2.1, x0 + 0.35, L.upper + pH, z1 - 0.35, 'bunker');
  k.aabb(x1 - 0.35, L.upper, z0 + 0.35, x1, L.upper + pH, z1 - 0.35, 'bunker');

  k.aabb(7.8, L.upper, -1.2, 10.6, L.upper + 1.05, 1.6, 'bunkerDark', { faceMats: { py: 'grate' } });
  sandbag(k, -1.2, -3.2, 2.4, -2.4, L.upper, 1.0);
  sandbag(k, 13.5, 2.8, 17.0, 3.6, L.upper, 1.0);
  crate(k, 1.2, 2.8, 1.1, L.upper);

  // Coastal Radar Dish & Mast on east bunker roof.
  k.aabb(21.4, L.upper, -2.4, 24.4, L.upper + 1.6, 0.6, 'bunkerDark');
  k.cyl(0.28, 3.8, 8, 'steel', 22.9, L.upper + 3.5, -0.9, { collide: false });
  k.cyl(2.1, 0.35, 12, 'dish', 22.9, L.upper + 5.6, -1.6, { axis: 'z', collide: false });
  k.trim(0.18, 0.18, 1.6, 'steelDark', 22.9, L.upper + 5.6, -2.5);
  k.glow(22.9, L.upper + 7.6, -0.9, [1.0, 0.22, 0.16], 1.3, 'beacon', true);
  k.light(22.9, L.upper + 7.2, -0.9, [1.2, 0.25, 0.18], 6, 'beacon');
  k.light(11.0, L.upper + 3.2, 0.5, [1.1, 1.02, 0.86], 12, 'lamp');
}

// ---------------------------------------------------------------------------------------------
// Main Two-Storey Cuban HQ (D2 / D3: y 1.6 -> 2F 5.2 -> Terracotta Roof 9.0 m)
// ---------------------------------------------------------------------------------------------

function mainHQ(k: MapKit): void {
  const x0 = -16.2;
  const x1 = 0.4;
  const z0 = 16.4;
  const z1 = 30.4;
  const gH = L.upper - 0.3 - P; // 3.3 m (1.6 .. 4.9)
  const f1Ceil = P + gH; // 4.9 m
  const uH = L.hqRoof - 0.3 - L.upper; // 3.5 m (5.2 .. 8.7)
  const rY0 = L.hqRoof - 0.3; // 8.7 m

  // --- Ground Floor (y = 1.6 .. 4.9) ---
  room(k, x0, z0, x1, z1, gH, 'plaster', {
    y0: P,
    n: [door(-11.0, 2.2, 2.6), door(-4.0, 2.2, 2.6), win(-8.4, -6.2)],
    s: [door(-10.5, 2.2, 2.6), door(-3.5, 2.2, 2.6), win(-7.8, -5.8)],
    w: [door(24.8, 2.2, 2.6), win(18.0, 20.6), win(27.2, 29.0)],
    e: [door(20.0, 2.4, 2.6), door(26.8, 2.4, 2.6), win(22.2, 24.6)],
    inner: 'plasterInner',
    roof: null,
    floor: 'terracottaFloor',
  });
  k.wall('z', z0 + T, z1 - T, -8.0, P, gH, 0.28, 'plasterInner', [door(23.4, 2.8, 2.6)]);
  // Exposed dark timber ceiling joists across 1F ceiling!
  for (const jx of [-12.0, -4.0]) {
    for (const jz of [18.8, 21.8, 25.0, 28.0]) k.trim(7.2, 0.16, 0.18, 'woodDark', jx, f1Ceil - 0.18, jz);
  }
  // Exterior colonial stucco graffiti ("REVOLUCION SI") on north & east facades!
  k.wallDecal(3.2, 0.8, 'graffiti', -7.4, P + 2.45, z0 - 0.03, PI, { uv: 'raw', seg: 1 });
  k.wallDecal(3.0, 0.75, 'graffiti', x1 + 0.03, P + 2.45, 23.4, PI / 2, { uv: 'raw', seg: 1 });
  // Ground floor radio desk & crates flush against walls.
  k.aabb(-7.85, P, 17.0, -5.8, P + 0.9, 18.2, 'wood');
  k.aabb(-15.85, P, 28.4, -13.6, P + 1.0, 30.05, 'console', { faceMats: { py: 'steel' } });
  crate(k, -0.7, 17.5, 1.1, P);
  ceilingLamp(k, -12.0, 23.4, f1Ceil, 10);
  ceilingLamp(k, -4.0, 23.4, f1Ceil, 10);

  // --- 2nd Floor Slab (y = 4.9 .. 5.2) partitioned cleanly around NW stairwell cutout ---
  k.aabb(x0, f1Ceil, z0, x1, L.upper, 17.4, 'concrete', { faceMats: { ny: 'bunkerDark' } });
  k.aabb(-13.85, f1Ceil, 17.4, x1, L.upper, 23.8, 'concrete', { faceMats: { ny: 'bunkerDark' } });
  k.aabb(x0, f1Ceil, 23.8, x1, L.upper, z1, 'concrete', { faceMats: { ny: 'bunkerDark' } });
  k.aabb(x0, f1Ceil, 17.4, -15.85, L.upper, 23.8, 'concrete', { faceMats: { ny: 'bunkerDark' } });

  // Interior West Staircase: climbs south (+z) from y 1.6 -> 5.2 (run 5.8 m, width 1.9 m).
  k.stairs(-15.8, P, 18.0, -13.9, L.upper, 23.8, '+z', 'stairs', 16);
  railing(k, -13.85, 17.4, -13.85, 23.8, L.upper, 1.0, true);

  // --- East Covered Wooden Veranda & Exterior Staircase up to 2F Balcony ---
  k.aabb(x1, f1Ceil, 16.8, 3.4, L.upper, 23.8, 'planks', { faceMats: { ny: 'woodDark' } });
  k.stairs(1.0, P, 23.8, 3.0, L.upper, 29.6, '-z', 'stairs', 16);
  // Veranda timber support posts (ground -> veranda -> veranda roof canopy!).
  for (const z of [17.0, 20.4, 23.6]) {
    k.box(0.24, gH, 0.24, 'woodDark', 3.25, P, z);
    k.box(0.18, 3.1, 0.18, 'woodDark', 3.25, L.upper, z, { collide: false });
  }
  // Wooden 2F veranda balustrade (heavy dark timber top rail looking across at Rocket Warehouse!).
  k.trim(3.0, 0.12, 0.16, 'woodDark', 1.9, L.upper + 0.92, 16.9);
  railing(k, x1, 16.8, 3.4, 16.8, L.upper, 0.95, false);
  k.trim(0.16, 0.12, 3.4, 'woodDark', 3.25, L.upper + 0.92, 18.7);
  railing(k, 3.32, 17.0, 3.32, 20.4, L.upper, 0.95, false); // south half (20.4..23.8) stays wide open drop-off!
  // Solid sloped terracotta veranda canopy roof (y = 8.3 .. 8.75, strictly non-overlapping with HQ roof!).
  k.ramp(x1 + 0.25, L.upper + 3.1, 16.6, 3.55, L.upper + 3.55, 24.0, '-x', 'tiles');

  // --- 2nd Floor Walls (y = 5.2 .. 8.7) & Solid Terracotta Tiled Roof (y = 8.7 .. 9.0) ---
  room(k, x0, z0, x1, z1, uH, 'plaster', {
    y0: L.upper,
    n: [win(-13.6, -10.0), win(-7.0, -2.4)],
    s: [win(-13.2, -9.6), win(-6.6, -2.4)],
    w: [win(25.2, 28.4)],
    e: [door(20.4, 2.2, 2.6), win(24.4, 28.4)],
    inner: 'plasterInner',
    roof: null,
  });
  // Cracked terracotta floor on 2F (partitioned clear of the NW stairwell cutout!).
  k.flatDecal(13.8, 6.2, 'terracottaFloor', -6.8, L.upper + 0.02, 20.6, { seg: 4 });
  k.flatDecal(15.8, 6.2, 'terracottaFloor', -7.9, L.upper + 0.02, 26.9, { seg: 4 });
  // Arched colonial window lintel trims + exposed dark timber 2F ceiling joists!
  for (const wx of [-11.8, -4.7]) {
    k.trim(3.4, 0.22, 0.42, 'woodDark', wx, L.upper + 2.24, z0 + 0.17);
    k.trim(3.4, 0.22, 0.42, 'woodDark', wx, L.upper + 2.24, z1 - 0.17);
  }
  for (const jz of [18.4, 20.4, 26.4, 28.4]) k.trim(15.6, 0.18, 0.2, 'woodDark', -7.9, rY0 - 0.18, jz);

  // Solid terracotta tiled roof with two authentic timber-raftered skylight holes (5 non-overlapping bands).
  k.aabb(x0 - 0.25, rY0, z0 - 0.25, x1 + 0.25, L.hqRoof, 21.4, 'tiles', { faceMats: { ny: 'woodDark' } });
  k.aabb(x0 - 0.25, rY0, 21.4, -10.5, L.hqRoof, 25.0, 'tiles', { faceMats: { ny: 'woodDark' } });
  k.aabb(-7.5, rY0, 21.4, -4.5, L.hqRoof, 25.0, 'tiles', { faceMats: { ny: 'woodDark' } });
  k.aabb(-1.5, rY0, 21.4, x1 + 0.25, L.hqRoof, 25.0, 'tiles', { faceMats: { ny: 'woodDark' } });
  k.aabb(x0 - 0.25, rY0, 25.0, x1 + 0.25, L.hqRoof, z1 + 0.25, 'tiles', { faceMats: { ny: 'woodDark' } });
  // Low terracotta roof parapet ridge cap + exposed timber rafters spanning the two skylight holes!
  k.aabb(x0 - 0.25, L.hqRoof, z0 - 0.25, x1 + 0.25, L.hqRoof + 0.35, z0 + 0.15, 'tiles');
  k.aabb(x0 - 0.25, L.hqRoof, z1 - 0.15, x1 + 0.25, L.hqRoof + 0.35, z1 + 0.25, 'tiles');
  for (const x of [-9.6, -8.4, -3.6, -2.4]) k.trim(0.16, 0.2, 3.6, 'woodDark', x, rY0 + 0.06, 23.2);

  // 2F tactical cover: sandbags, steel filing cabinets & crate flush against walls.
  sandbag(k, -6.4, 17.2, -3.2, 17.9, L.upper, 1.0);
  k.aabb(-12.6, L.upper, 29.2, -10.4, L.upper + 1.45, 30.0, 'steelDark');
  crate(k, -4.2, 27.6, 1.1, L.upper);
  ceilingLamp(k, -8.0, 20.4, rY0, 10);
  ceilingLamp(k, -6.0, 27.2, rY0, 10);
}

// ---------------------------------------------------------------------------------------------
// Rocket-Head Warehouse (D3 / E3: pitched gable roof, exposed trusses, industrial grid windows)
// ---------------------------------------------------------------------------------------------

function rocketHangar(k: MapKit): void {
  const x0 = -4.4;
  const x1 = 4.2;
  const z0 = 38.0;
  const z1 = 49.0;
  const H = 4.5;
  const eaveY = P + H; // 6.1 m

  room(k, x0, z0, x1, z1, H, 'plaster', {
    y0: P,
    n: [door(-0.2, 2.4, 2.8), win(-3.4, -1.8, 1.1, 3.0), win(1.6, 3.6, 1.1, 3.0)],
    s: [door(0.2, 2.4, 2.8), win(-3.4, -1.6, 1.0, 3.4)],
    w: [door(40.2, 2.2, 2.8)],
    e: [door(43.5, 3.0, 3.0), win(39.0, 41.2, 1.1, 2.9), win(46.0, 48.2, 1.2, 3.6)],
    inner: 'bunkerDark',
    roof: null,
    floor: 'bunkerFloor',
  });
  // Weathered industrial steel grid windows (visible right across from Main HQ 2F veranda!).
  k.wallDecal(1.6, 1.9, 'gridWindow', -2.6, P + 1.1, z0 + T / 2, 0, { uv: 'raw', seg: 1 });
  k.wallDecal(2.0, 1.9, 'gridWindow', 2.6, P + 1.1, z0 + T / 2, 0, { uv: 'raw', seg: 1 });
  k.wallDecal(2.2, 1.8, 'gridWindow', x1 - T / 2, P + 1.1, 40.1, PI / 2, { uv: 'raw', seg: 1 });

  // Pitched corrugated gable roof over the north/central bays + exposed upper gable roof trusses!
  pitchedGableRoof(k, x0, z0, x1, 45.4, eaveY, 1.4, 'corrRust', 'z', 0.18, 'steelDark');
  // Battle-damaged south bay exposed dark steel roof trusses & purlins (loading screen + 2F view!).
  for (const tz of [46.4, 47.6, 48.7]) {
    k.trim(x1 - x0, 0.2, 0.18, 'steelDark', (x0 + x1) / 2, eaveY + 0.05, tz);
    k.trim(0.18, 1.2, 0.18, 'steelDark', (x0 + x1) / 2, eaveY + 0.25, tz);
  }
  k.trim(0.2, 0.22, 3.6, 'steelDark', (x0 + x1) / 2, eaveY + 1.45, 47.2);

  // West wing alcove (E2/E3) with solid sloped corrugated roof!
  room(k, -10.6, 36.6, x0, 42.2, 3.6, 'plaster', {
    y0: P,
    n: [door(-7.6, 2.2, 2.6)],
    s: [win(-9.4, -5.8)],
    w: [win(38.0, 40.8)],
    e: null,
    inner: 'bunkerDark',
    roof: null,
    floor: 'bunkerFloor',
  });
  k.aabb(-10.8, P + 3.6, 36.4, x0, P + 3.82, 42.4, 'steelDark');
  k.ramp(-10.8, P + 3.82, 36.4, x0, P + 4.55, 42.4, '+x', 'corr');

  // Front concrete loading steps with low concrete cheek walls on the east Convoy Road porch!
  k.aabb(x1, P, 41.4, x1 + 1.35, P + 0.22, 45.6, 'concrete');
  k.aabb(x1, P, 41.15, x1 + 1.35, P + 0.9, 41.4, 'concrete');
  k.aabb(x1, P, 45.6, x1 + 1.35, P + 0.9, 45.85, 'concrete');
  // Iconic Cuban flag hanging on the east facade beside the entrance.
  k.wallDecal(1.8, 1.15, 'flag', x1 + 0.03, P + 2.35, 40.4, PI / 2, { uv: 'raw', seg: 1 });

  // Inside: rocket nosecone / warhead cradled in the center of the warehouse!
  warheadProp(k, -0.3, 43.5, P, 'z', true);
  crate(k, -3.5, 47.8, 1.1, P);
  ceilingLamp(k, 0.0, 42.2, eaveY, 11, [1.35, 0.95, 0.65]);

  // Wrecked dark truck chassis outside south-east corner (>= 2.2 m clear).
  k.aabb(5.6, P, 49.4, 7.2, P + 0.45, 52.8, 'rubber');
  k.aabb(5.6, P + 0.45, 49.4, 7.2, P + 1.15, 51.0, 'hullDark');
  k.aabb(5.8, P + 0.45, 51.0, 7.0, P + 0.72, 52.8, 'steelDark');
}

// ---------------------------------------------------------------------------------------------
// Main Convoy Road, Coopered-Wood Water Silo & Horizontal Fuel Tank w/ Red Steel Stairs
// ---------------------------------------------------------------------------------------------

function convoyRoad(k: MapKit): void {
  // Four convoy vehicles along the central dirt road (>= 2.4 m walkable clearance on all sides).
  cargoTruck(k, 12.2, 19.8, 1, P);
  cargoTruck(k, 8.8, 29.0, 1, P);
  jeep(k, 8.2, 39.2, 'jeepTan', P);
  cargoTruck(k, 13.4, 45.2, 1, P);

  // Iconic Coopered-Wood Water Silo bound with riveted iron hoops (D3/D4, x = 15.0, z = 29.5)!
  k.cyl(1.65, 6.0, 12, 'woodSilo', 15.0, P + 3.0, 29.5);
  k.cyl(1.78, 0.32, 12, 'tin', 15.0, P + 6.16, 29.5, { collide: false });
  for (const hy of [1.1, 2.5, 3.9, 5.2]) {
    k.cyl(1.7, 0.14, 12, 'steelDark', 15.0, P + hy, 29.5, { collide: false });
  }

  // Horizontal Metal Fuel Tank on concrete cradles with Red Steel Service Stairs (right beside Water Silo!).
  // Footprint: x = 14.2..16.0, z = 35.0..38.6 (2.25 m clear from Water Silo, 2.8 m from East Hangar, 4.0 m from South Truck!).
  k.aabb(14.3, P, 35.0, 15.9, P + 0.85, 38.6, 'concrete');
  k.cyl(0.85, 3.8, 12, 'fuelTank', 15.1, P + 1.55, 36.8, { axis: 'z' });
  // Red steel service stairs on north end (z = 33.4..35.0) climbing smoothly up to top valve platform (y = 2.5 m).
  k.stairs(14.5, P, 33.4, 15.7, P + 0.9, 35.0, '+z', 'redSteel', 5);
  k.trim(0.08, 0.95, 1.7, 'redSteel', 14.48, P + 0.55, 34.25);
  k.trim(0.08, 0.95, 1.7, 'redSteel', 15.72, P + 0.55, 34.25);

  lampPost(k, 5.0, 18.0, P);
  lampPost(k, 17.6, 23.0, P);
  lampPost(k, 17.6, 42.0, P);
}

// ---------------------------------------------------------------------------------------------
// East Hangar (Pitched Gable Roof, Steps) & Covered 360° Brick Chimney Balcony (D4 / E4)
// ---------------------------------------------------------------------------------------------

function eastHangar(k: MapKit): void {
  const x0 = 18.8;
  const x1 = 30.4; // flush against east outline!
  const z0 = 24.5;
  const z1 = 43.5;
  const H = 5.8; // walls y = 1.6 .. 7.4, steep pitched gable roof rises 7.4 -> 9.8 m!
  const eaveY = P + H; // 7.4 m
  const C = L.catwalk; // 5.0 m (1.6 + 3.4)
  const Crel = C - P; // 3.4 m relative to hangar floor

  room(k, x0, z0, x1, z1, H, 'corr', {
    y0: P,
    n: [door(24.5, 2.8, 3.0), win(20.0, 22.0, 4.0, 5.2)],
    s: [door(25.8, 2.8, 3.0), door(20.8, 2.2, 2.4, Crel)], // upper south door onto Chimney Balcony!
    w: [
      door(28.0, 3.0, 3.0),
      door(38.5, 3.0, 3.0),
      win(31.8, 35.0, 1.1, 2.6),
      win(26.2, 30.0, Crel + 0.8, Crel + 2.0),
      win(33.0, 37.5, Crel + 0.8, Crel + 2.0),
    ],
    e: [],
    inner: 'bunkerDark',
    roof: null,
    floor: 'bunkerFloor',
  });
  // Steep Pitched Corrugated Gable Roof spanning the entire East Hangar!
  pitchedGableRoof(k, x0, z0, x1, z1, eaveY, 2.2, 'corrRust', 'z', 0.24, 'steelDark');

  // Front concrete loading steps with flanking wing walls & metal entrance awning on the west bay door!
  k.aabb(x0 - 1.35, P, 26.2, x0, P + 0.24, 29.8, 'concrete');
  k.aabb(x0 - 1.35, P, 25.95, x0, P + 0.95, 26.2, 'concrete');
  k.aabb(x0 - 1.35, P, 29.8, x0, P + 0.95, 30.05, 'concrete');
  k.trim(1.6, 0.16, 4.2, 'corrRust', x0 - 0.8, P + 3.15, 28.0);
  k.trim(0.14, 2.2, 0.14, 'steelDark', x0 - 1.48, P + 0.95, 26.08);
  k.trim(0.14, 2.2, 0.14, 'steelDark', x0 - 1.48, P + 0.95, 29.92);
  // Arched bay window trim & steel grid mullions facing Convoy Road!
  k.trim(0.45, 0.28, 3.5, 'bunker', x0 + 0.12, P + 2.58, 33.4);
  k.wallDecal(3.2, 1.5, 'gridWindow', x0 + T / 2, P + 1.1, 33.4, -PI / 2, { uv: 'raw', seg: 1 });

  // Interior West Steel Catwalk (y = 5.0 m) & Interior Staircase (run 5.4 m, rise 3.4 m, width 1.9 m).
  k.aabb(x0 + T, C - 0.25, z0 + T, 22.2, C, z1 - T, 'grate', { faceMats: { ny: 'steelDark' } });
  k.aabb(22.2, C - 0.25, 31.6, 24.6, C, 34.0, 'grate', { faceMats: { ny: 'steelDark' } });
  k.stairs(22.6, P, 26.2, 24.5, C, 31.6, '+z', 'stairs', 15);
  for (const z of [26.0, 35.5, 42.5]) k.box(0.22, Crel - 0.25, 0.22, 'steelDark', 22.05, P, z);
  railing(k, 22.2, 24.85, 22.2, 31.6, C, 1.0, true);
  railing(k, 22.2, 34.0, 22.2, 43.15, C, 1.0, false);

  k.aabb(27.2, P, 29.0, 30.0, P + 2.5, 35.2, 'containerGreen');
  crate(k, 29.2, 38.0, 1.2, P);
  ceilingLamp(k, 24.6, 29.0, eaveY, 12);
  ceilingLamp(k, 24.6, 38.5, eaveY, 12);

  // --- ICONIC TOWERING BRICK CHIMNEY & COVERED 360° STEEL BALCONY (E4) ---
  const cx = 21.5;
  const cz = 46.8;
  k.cyl(1.65, 18.0, 14, 'brick', cx, P + 9.0, cz);
  k.cyl(1.82, 0.45, 14, 'bunkerDark', cx, P + 0.225, cz, { collide: false });
  k.cyl(1.8, 0.35, 14, 'steelDark', cx, P + 17.85, cz, { collide: false });

  // 4-slab steel 360° balcony (y = 5.0 m) wrapping cleanly around shaft cutout (19.8..23.2, 45.1..48.5).
  k.aabb(18.4, C - 0.25, 43.5, 24.6, C, 45.1, 'grate', { faceMats: { ny: 'steelDark' } });
  k.aabb(18.4, C - 0.25, 48.5, 24.6, C, 49.8, 'grate', { faceMats: { ny: 'steelDark' } });
  k.aabb(18.4, C - 0.25, 45.1, 19.8, C, 48.5, 'grate', { faceMats: { ny: 'steelDark' } });
  k.aabb(23.2, C - 0.25, 45.1, 24.6, C, 48.5, 'grate', { faceMats: { ny: 'steelDark' } });
  // Four corner steel columns (ground -> balcony) + four upper steel posts (balcony -> canopy roof!).
  const canopyY = C + 2.75; // 7.75 m (generous 2.75 m headroom around the 360° balcony!)
  for (const [px0, pz0] of [[18.55, 43.7], [24.45, 43.7], [18.55, 49.65], [24.45, 49.65]] as const) {
    k.box(0.24, Crel - 0.25, 0.24, 'steelDark', px0, P, pz0);
    k.box(0.18, 2.75, 0.18, 'steelDark', px0, C, pz0, { collide: false });
  }
  // Cantilevered weathered corrugated steel canopy roof wrapping the brick smokestack!
  k.aabb(18.1, canopyY, 43.3, 24.9, canopyY + 0.24, 45.1, 'corrRust', { faceMats: { ny: 'steelDark' } });
  k.aabb(18.1, canopyY, 48.5, 24.9, canopyY + 0.24, 50.0, 'corrRust', { faceMats: { ny: 'steelDark' } });
  k.aabb(18.1, canopyY, 45.1, 19.8, canopyY + 0.24, 48.5, 'corrRust', { faceMats: { ny: 'steelDark' } });
  k.aabb(23.2, canopyY, 45.1, 24.9, canopyY + 0.24, 48.5, 'corrRust', { faceMats: { ny: 'steelDark' } });
  // Balustrades with open west/south drop-off edges overlooking Convoy Road & Tropas spawn.
  railing(k, 24.6, 43.5, 24.6, 49.8, C, 1.0, true);
  railing(k, 18.4, 49.8, 21.2, 49.8, C, 1.0, false);
  k.light(cx, C + 2.4, cz + 2.0, [1.25, 1.05, 0.78], 10, 'lamp');
}

// ---------------------------------------------------------------------------------------------
// South Compound / Tropas Spawn Defenses (E3 / E4, y = 1.6 m)
// ---------------------------------------------------------------------------------------------

function southCompound(k: MapKit): void {
  sandbag(k, 14.5, 53.8, 18.5, 54.6, P, 1.05);
  sandbag(k, 1.0, 54.4, 5.2, 55.2, P, 1.05);
  k.aabb(24.5, P, 52.8, 28.0, P + 2.2, 53.5, 'bunker');
  crate(k, 22.2, 55.0, 1.15, P);
  lampPost(k, 10.5, 55.2, P);
  lampPost(k, 22.8, 52.2, P);
  palm(k, 26.2, 51.0, 8.2, P, false);
}

// ---------------------------------------------------------------------------------------------
// Scenic Coastal & Jungle Backdrop (Caribbean sea, Easter egg island, lush coastal hills)
// ---------------------------------------------------------------------------------------------

function backdrop(k: MapKit): void {
  k.backdropRing('hills', 155, 12, 92, 46, -1, 0.4);
  for (const [x, z, w, h, d] of [
    [-46, -68, 10, 4.5, 8],
    [-34, -84, 14, 6.2, 10],
    [22, -76, 12, 5.4, 9],
    [42, -62, 16, 7.5, 12],
    [-52, -26, 12, 6.5, 10],
  ] as const) {
    k.box(w, h, d, 'rock', x, -1.2, z, { collide: false, faceMats: { py: 'rockTop' } });
  }
  // BO1 Crisis Easter Egg: tiny sandy island north out at sea with a wooden table, chair & palm!
  k.aabb(-10.0, -1.0, -101.5, -2.5, 0.4, -95.5, 'sand', { collide: false, hide: ['ny'] });
  k.box(1.4, 0.85, 0.9, 'wood', -6.2, 0.4, -98.5, { collide: false });
  k.box(0.55, 0.55, 0.55, 'wood', -7.4, 0.4, -98.5, { collide: false });
  palm(k, -4.2, -97.0, 7.2, 0.4, false);

  // Outer coastal jungle palm groves & hillside ridges seated on the y = 1.6 m inland plateau.
  const ringPalms: [number, number, number][] = [
    [40, -45, 9], [42, -28, 10], [44, -8, 9.5], [44, 16, 10], [42, 38, 9], [38, 56, 10],
    [20, 68, 9.5], [0, 68, 9], [-16, 62, 10], [-28, 44, 9], [-38, 22, 10], [-40, 2, 9],
  ];
  for (const [x, z, h] of ringPalms) palm(k, x, z, h, z < -35 ? 0 : P, false);
  for (const [x0, z0, x1, z1, h] of [
    [38, -34, 56, -12, 9],
    [44, -4, 62, 52, 11],
    [-56, 12, -38, 54, 10],
    [-26, 64, 34, 82, 9],
  ] as const) {
    k.aabb(x0, P, z0, x1, P + h, z1, 'rock', { collide: false, hide: ['ny'], faceMats: { py: 'foliage' } });
  }
}

// ---------------------------------------------------------------------------------------------
// Map assembly, spawns, objectives, hotspots, lighting presets
// ---------------------------------------------------------------------------------------------

export function buildCrisis(): MapData {
  const k = new MapKit();
  ground(k);
  perimeter(k);
  northBeach(k);
  rockOutcrops(k);
  westCompound(k);
  eastCove(k);
  centralBunker(k);
  mainHQ(k);
  rocketHangar(k);
  convoyRoad(k);
  eastHangar(k);
  southCompound(k);
  backdrop(k);

  const sp = (x: number, y: number, z: number, yaw = 0): SpawnPoint => ({ x, y, z, yaw });

  // Team 0 (Op 40): 10 spawns on the North Beach landing zone (A2/A3, facing south +z = PI).
  const team0Coords: [number, number][] = [
    [-12.0, -54.0], [-8.2, -56.2], [1.5, -54.5], [5.5, -54.0], [9.5, -54.0],
    [-12.5, -48.0], [1.8, -49.5], [6.2, -49.5], [10.5, -46.5], [-16.0, -45.5],
  ];
  const team0 = team0Coords.map(([x, z]) => sp(x, groundY(x, z), z, PI));

  // Team 1 (Tropas): 10 spawns on the South Compound plateau road (E3/E4, y = 1.6, facing north = 0).
  const team1Coords: [number, number][] = [
    [-1.0, 52.0], [2.5, 52.5], [9.0, 52.0], [12.5, 53.0], [16.5, 51.5],
    [1.0, 56.5], [6.0, 56.5], [10.5, 56.5], [15.5, 56.5], [20.5, 55.5],
  ];
  const team1 = team1Coords.map(([x, z]) => sp(x, groundY(x, z), z, 0));

  // FFA: 18 spawns across every zone including Beach, West Cliff Overlook, Bunker Roof, HQ 2F & Chimney Balcony.
  const ffaAt: [number, number, number][] = [
    [-10.0, groundY(-10.0, -52.0), -52.0], // North Beach shallows
    [7.5, groundY(7.5, -41.0), -41.0],     // North-East Beach
    [-27.2, P, -30.5],                     // West Coastal Cliff Overlook (y 1.6)
    [-1.0, P, -24.0],                      // Center Jungle Canyon (y 1.6)
    [23.0, P, -18.0],                      // B4 East Cove
    [-26.0, P, -8.5],                      // B2 Barracks Yard
    [-19.0, P, 0.0],                       // C2 Cuban Villa
    [-24.5, P, 15.5],                      // D2 West Courtyard
    [1.0, P, 0.5],                         // Central Bunker West Vestibule
    [12.0, P, 2.5],                        // Central Bunker Missile Room
    [4.0, L.upper, 0.5],                   // Central Bunker Roof Deck (y 5.2)
    [15.0, L.upper, -2.0],                 // Central Bunker Roof East (y 5.2)
    [-11.5, P, 23.0],                      // Main HQ Ground Floor
    [-5.0, L.upper, 21.0],                 // Main HQ 2nd Floor (y 5.2)
    [11.5, P, 12.5],                       // Bunker-Road Crossroads
    [0.0, P, 40.5],                        // Rocket-Head Warehouse
    [25.0, P, 38.5],                       // East Missile Hangar
    [21.5, L.catwalk, 44.3],               // Covered Brick Chimney Balcony (y 5.0)
  ];
  const ffa = ffaAt.map(([x, y, z]) => sp(x, y, z, yawTo(x, z, 6, 0)));

  const attackers = team0.slice(0, 8);
  const defenders = team1.slice(0, 8);

  const Pt = (id: string, x: number, y: number, z: number, radius: number, team?: 0 | 1): ObjectivePoint =>
    team === undefined ? { id, x, y, z, radius } : { id, x, y, z, radius, team };

  const dom = [
    Pt('A', -15.5, P, -26.0, 3),
    Pt('B', 11.5, P, 0.5, 3),
    Pt('C', 9.5, P, 35.0, 3),
  ];

  const sd = [
    Pt('A', 12.0, P, 3.0, 1.6, 1),
    Pt('B', 5.8, P, 34.5, 1.6, 1),
  ];

  const hq = [
    Pt('hq1', 11.5, P, 0.5, 3.2),          // Central Bunker Missile Room
    Pt('hq2', 4.5, L.upper, 0.5, 3.0),     // Central Bunker Roof Deck
    Pt('hq3', -4.0, P, 23.4, 3.0),         // Main HQ Ground Floor
    Pt('hq4', -5.5, L.upper, 22.0, 2.8),   // Main HQ 2nd Floor
    Pt('hq5', -19.0, P, 6.2, 2.8),         // C2 Cuban Villa
    Pt('hq6', 23.0, P, -18.0, 3.0),        // B4 East Coastal Cove
    Pt('hq7', 24.5, P, 37.5, 3.0),         // East Missile Hangar
    Pt('hq8', 0.5, 0, -41.5, 3.2),         // North Beach Landing Zone
  ];

  const hot = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

  return {
    id: 'crisis',
    name: 'Crisis',
    bounds: CRISIS_BOUNDS,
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
        name: 'Coastal Day',
        clock: '14:30',
        sky: 'cs_skyCoast',
        unlit: [1, 1, 1],
        skyRot: 0,
        sunDir: unitVec(-0.42, 0.68, 0.48),
        sun: [1.14, 1.08, 0.96],
        amb: [0.52, 0.56, 0.58],
        fog: [0.76, 0.82, 0.82],
        fogNear: 52,
        fogFar: 210,
        lights: { lamp: 0.35, beacon: 1 },
        glow: 0.35,
      },
      {
        id: 'sunset',
        name: 'Cuban Sunset',
        clock: '18:20',
        sky: 'cs_skySunset',
        unlit: [0.95, 0.88, 0.82],
        skyRot: PI * 0.35,
        sunDir: unitVec(-0.78, 0.24, -0.35),
        sun: [1.08, 0.72, 0.46],
        amb: [0.42, 0.38, 0.44],
        fog: [0.74, 0.56, 0.48],
        fogNear: 34,
        fogFar: 155,
        lights: { lamp: 0.95, beacon: 1 },
        glow: 0.9,
      },
    ],
    defaultTime: 'day',
    hotspots: [
      hot(0.5, 0, -41.5),                  // North Beach
      hot(-18.0, 0.12, -51.0),             // Timber Dock
      hot(-27.2, P, -30.5),                // West Coastal Cliff Overlook
      hot(-15.5, P, -26.0),                // NW Jungle / Dom A
      hot(-1.0, P, -22.0),                 // Center Jungle Canyon
      hot(23.0, P, -18.0),                 // B4 East Cove
      hot(-18.5, P, -13.0),                // B2 Long Camo Barracks
      hot(-19.0, P, 1.0),                  // C2 Cuban Villa
      hot(-25.0, P, 14.5),                 // West Courtyard
      hot(1.0, P, 0.5),                    // Central Bunker Vestibule
      hot(11.5, P, 0.5),                   // Central Bunker Warhead Room (Dom B)
      hot(4.5, L.upper, 0.5),              // Central Bunker Roof West
      hot(15.0, L.upper, -1.0),            // Central Bunker Roof East
      hot(-4.0, P, 23.4),                  // Main HQ Ground Floor
      hot(-5.5, L.upper, 22.0),            // Main HQ 2nd Floor
      hot(1.8, L.upper, 20.5),             // Main HQ East Balcony
      hot(9.5, P, 35.0),                   // Main Convoy Road / Dom C
      hot(0.0, P, 41.5),                   // Rocket-Head Warehouse
      hot(24.5, P, 37.5),                  // East Missile Hangar
      hot(21.5, L.catwalk, 44.3),          // Covered Brick Chimney Balcony
    ],
  };
}
