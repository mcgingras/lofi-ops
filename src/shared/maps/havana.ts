/**
 * Havana (recreation of Black Ops 1's Havana, `mp_cairo`: sunlit 1961 Cuban colonial street grid
 * along the Malecon; owner: maps-bo). Traced from the BO1 colour overhead with its A1..E5 grid
 * (512 px, Map_Havana_BO.png), BO1 minimap, Bird's Eye View and loading screen ("El Bolivar");
 * see docs/maps/havana-reference.md.
 *
 * Coordinates are written in overhead pixels and converted with `px`/`pz` (0.24 m per pixel,
 * origin at overhead pixel (244, 248)). Metres, +x east, +z south (north is up on the overhead),
 * yaw 0 faces north (-z).
 *
 *   North Sniper House  A3: two-storey coral/cream colonial house at the north head of the
 *                       boulevard with exterior west stairs and a south sniper balcony
 *   North Spawn Yard    A3/A4: Op 40 (team 0) spawn yard behind the angled bus barricade,
 *                       Domination A, colonnade pavilion and vintage sky-blue sedan
 *   NE Courtyard        B4: cobbled east yard with circular stone palm planter
 *   NE Barracks         B3/B4: two-storey cream/ochre colonial building overlooking the bus
 *   NW Shop             A2/B2: single-storey peach corner shop framing the west alley entry
 *   Main Boulevard      A3..E3: wide north-south Cuban avenue with 1950s sedans, "El Bolivar"
 *                       stone sign, overhead Cuban pennant bunting, wooden poles, Domination B
 *   La Cantina          B2/C2: two-storey turquoise/coral colonial bar ("Quimbara" radio on the
 *                       counter) with east wrought-iron balcony dueling the Hotel across B
 *   West Alley & Patio  B2/C2: cobbled west flank lane with striped cafe awning and bistro tables
 *   West Courtyard      C2: quiet courtyard with circular palm planter and Cigar Shop, S&D A
 *   El Bolivar Annex    B3/C3: sky-blue two-storey building with wrought-iron balcony above the
 *                       carved "EL BOLIVAR" street sign
 *   Grand Hotel         C4/D4: iconic two-storey cream/yellow hotel with twin interior stairs,
 *                       twin cantilevered wrought-iron balconies over the boulevard, S&D B
 *   East Alley          C4/D4: cobbled flank street behind the Grand Hotel
 *   SW Cafe & Bank      D2/D3: two-part colonial block (single-storey cafe + two-storey bank)
 *                       separating the West Courtyard from the Fountain Plaza road
 *   Fountain Plaza      D1/E1: sunlit Malecon seafront square with octagonal tiered stone
 *                       fountain, palms, Caribbean vista, Domination C and Tropas (team 1) spawn
 *   South Sniper House  E3: two-storey mint-green colonial house at the south end of the
 *                       boulevard with north balcony countering the North Sniper House
 */
import type { Vec3 } from '../math';
import { MapKit, yawTo, type Hole } from './bo-kit';
import { unitVec, type Brush, type MapData, type MaterialDef, type ObjectivePoint, type SpawnPoint } from './types';

const PI = Math.PI;
type P2 = [number, number];
type BrushOpts = Partial<Omit<Brush, 'min' | 'max' | 'mat'>>;

/** Metres per pixel of the 512 px BO1 overhead the layout is traced from. */
export const HAVANA_SCALE = 0.24;
/** Overhead pixel x -> world x (metres). */
export const px = (x: number): number => Math.round((x - 244) * HAVANA_SCALE * 1000) / 1000;
/** Overhead pixel y -> world z (metres). */
export const pz = (y: number): number => Math.round((y - 248) * HAVANA_SCALE * 1000) / 1000;
const pt = (p: P2): P2 => [px(p[0]), pz(p[1])];

/** Key heights (metres). */
export const HAVANA_LEVELS = {
  /** Street and courtyard level. */
  ground: 0,
  /** Second-floor walking height (sniper houses, Cantina, El Bolivar Annex, Grand Hotel, Bank). */
  floor2: 3.4,
  /** Single-storey colonial eave height. */
  roof1: 3.8,
  /** Two-storey colonial eave height. */
  roof2: 7.0,
  /** Octagonal fountain and courtyard planter stone rim (jumpable both ways). */
  fountainRim: 0.65,
} as const;
const L = HAVANA_LEVELS;
/** Standard colonial masonry wall thickness. */
const T = 0.35;

export const HAVANA_BOUNDS = { min: { x: -50, y: -3, z: -58 }, max: { x: 42, y: 32, z: 56 } };

/**
 * Playable outline in 512 px BO1 overhead coordinates, clockwise (north up).
 * Rectilinear along urban building facades, angled along the Malecon Fountain Plaza (SW).
 */
export const HAVANA_OUTLINE_PX: P2[] = [
  // North Sniper House (A3)
  [216, 18], [256, 18], [256, 62],
  // North-East Spawn Yard & B4 Planter Courtyard (A3 -> A4 -> B4)
  [310, 62], [310, 86], [406, 86], [406, 194], [334, 194],
  // East Alley & Grand Hotel East Edge (B4 -> C4 -> D4)
  [334, 218], [386, 218], [386, 358], [322, 358],
  // South-East Boulevard Bend & South Sniper House Alcove (D4 -> E3)
  [322, 424], [302, 424], [302, 470], [254, 470], [254, 446],
  // South Colonial Row & Malecon Fountain Plaza (E3 -> E2 -> E1 -> D1)
  [82, 446], [48, 408], [66, 350], [116, 350], [116, 322],
  // West Courtyard & West Back Alley (D2 -> C2 -> B2)
  [148, 322], [148, 278], [112, 278], [112, 132], [160, 132], [160, 98],
  // North-West Approach & Exterior Stairs Alcove (A2 -> A3)
  [180, 98], [180, 58], [206, 58], [206, 28], [216, 28],
];

/** Playable outline in world metres. */
export const HAVANA_OUTLINE: P2[] = HAVANA_OUTLINE_PX.map(pt);

const MATERIALS: Record<string, MaterialDef> = {
  // Ground & paving
  cobble: { texture: 'hv_cobble', uvMul: [1 / 2.6, 1 / 2.6] },
  cobbleDark: { texture: 'hv_cobble', tint: 0xb8b0a6, uvMul: [1 / 2.6, 1 / 2.6] },
  asphalt: { texture: 'nt_asphalt', tint: 0xb8b4ae, uvMul: [1 / 5, 1 / 5] },
  curb: { texture: 'bo_concrete', tint: 0xd8d0c0, uvMul: [1 / 2.6, 1 / 2.6] },
  tile: { texture: 'hv_tile', uvMul: [1 / 2.4, 1 / 2.4] },
  tileWarm: { texture: 'hv_tile', tint: 0xe6c8a8, uvMul: [1 / 2.2, 1 / 2.2] },
  tilePlaza: { texture: 'hv_tile', tint: 0xdcd2be, uvMul: [1 / 3.2, 1 / 3.2] },
  // Cuban colonial pastel plasters
  plasterCream: { texture: 'hv_plaster', tint: 0xefe4cc, uvMul: [1 / 3, 1 / 3] },
  plasterYellow: { texture: 'hv_plaster', tint: 0xf2d68a, uvMul: [1 / 3, 1 / 3] },
  plasterOchre: { texture: 'hv_plaster', tint: 0xe6ba78, uvMul: [1 / 3, 1 / 3] },
  plasterCoral: { texture: 'hv_plaster', tint: 0xe29a7c, uvMul: [1 / 3, 1 / 3] },
  plasterPeach: { texture: 'hv_plaster', tint: 0xebb898, uvMul: [1 / 3, 1 / 3] },
  plasterTurq: { texture: 'hv_plaster', tint: 0x7ebcb6, uvMul: [1 / 3, 1 / 3] },
  plasterBlue: { texture: 'hv_plaster', tint: 0x7aa4c4, uvMul: [1 / 3, 1 / 3] },
  plasterMint: { texture: 'hv_plaster', tint: 0x9ecab4, uvMul: [1 / 3, 1 / 3] },
  plasterInner: { texture: 'hv_plaster', tint: 0xe6dec8, uvMul: [1 / 3, 1 / 3] },
  stone: { texture: 'bo_concrete', tint: 0xc8beac, uvMul: [1 / 2.5, 1 / 2.5] },
  stoneDark: { texture: 'bo_concrete', tint: 0x989082, uvMul: [1 / 2.5, 1 / 2.5] },
  // Roofs, timber, balconies, awnings
  roof: { texture: 'hn_roof', tint: 0xd4845e, uvMul: [1 / 2.4, 1 / 2.4] },
  roofFlat: { texture: 'bo_concrete', tint: 0xbcb4a4, uvMul: [1 / 3, 1 / 3] },
  ceiling: { texture: 'bo_planks', tint: 0xa08a72, uvMul: [1 / 2.4, 1 / 2.4] },
  planks: { texture: 'bo_planks', tint: 0xb49674, uvMul: [1 / 2.4, 1 / 2.4] },
  wood: { texture: 'bo_wood', uvMul: [1 / 1.2, 1 / 1.2] },
  stairs: { texture: 'rust_stairs', tint: 0xb8a288, uvMul: [1 / 1.2, 1 / 1.2] },
  balcony: { texture: 'hv_balcony', side: 'double', uvMul: [1 / 1.4, 1 / 1.0] },
  awning: { texture: 'hv_awning', uvMul: [1 / 1.6, 1 / 1.6] },
  shutter: { texture: 'shutter', tint: 0x4c7a72, uvMul: [1 / 1.4, 1 / 1.4] },
  // Vintage 1950s vehicles & street props
  carWhite: { texture: 'bo_carpaint', tint: 0xebe6d6 },
  carTurq: { texture: 'bo_carpaint', tint: 0x58b8b4 },
  carCoral: { texture: 'bo_carpaint', tint: 0xe0786c },
  carBlue: { texture: 'bo_carpaint', tint: 0x6a9ec8 },
  busCream: { texture: 'bo_carpaint', tint: 0xdfd4b4 },
  busRed: { texture: 'bo_carpaint', tint: 0xb23e34 },
  truckOlive: { texture: 'bo_carpaint', tint: 0x5b6848 },
  truckTarp: { texture: 'bo_sandbag', tint: 0x7e8268, uvMul: [1 / 1.8, 1 / 1.2] },
  glass: { texture: 'bo_glass', tint: 0xaac4d0, emissive: 0.12 },
  steel: { texture: 'steel', tint: 0x8a8c90 },
  steelLight: { texture: 'steel', tint: 0xd6d8dc },
  rubber: { texture: 'rubber', uvMul: [1 / 0.4, 1 / 0.4] },
  sandbag: { texture: 'bo_sandbag', tint: 0xcab898, uvMul: [1 / 1.6, 1 / 0.9] },
  crate: { texture: 'crate', uvMul: [1 / 1.2, 1 / 1.2] },
  barrel: { texture: 'barrel', tint: 0x5a7054, uvMul: [2, 1] },
  barrelRed: { texture: 'barrel', tint: 0xb04236, uvMul: [2, 1] },
  // Foliage, water, facades, signs, lights
  bark: { texture: 'fr_bark', uvMul: [1, 1 / 2] },
  foliage: { texture: 'fr_foliage', tint: 0x7aa458, uvMul: [1 / 3, 1 / 3] },
  frondTop: { texture: 'fr_frondTop', side: 'double' },
  frondSide: { texture: 'fr_frondSide', side: 'double' },
  water: { texture: 'hv_water', uvMul: [1 / 3, 1 / 3], emissive: 0.18 },
  sea: { texture: 'hv_water', tint: 0x78b8c4, uvMul: [1 / 14, 1 / 14], emissive: 0.14 },
  facade: { texture: 'hv_facade' },
  facadeCoral: { texture: 'hv_facade', tint: 0xefc0ae },
  facadeBlue: { texture: 'hv_facade', tint: 0xb6d6e8 },
  facadeYellow: { texture: 'hv_facade', tint: 0xf4e4a8 },
  facadeMint: { texture: 'hv_facade', tint: 0xc2e2d2 },
  window: { texture: 'hv_window' },
  signBolivar: { texture: 'hv_sign', emissive: 0.1 },
  signCantina: { texture: 'hv_signCantina', emissive: 0.15 },
  signHotel: { texture: 'hv_signHotel', emissive: 0.2 },
  graffiti: { texture: 'hv_graffiti', side: 'double' },
  bunting: { texture: 'hv_bunting', side: 'double' },
  skyline: { texture: 'hv_skyline', side: 'double', fog: false, tint: 0xd8dce0 },
  lamp: { texture: 'lamp', emissive: 1 },
  clip: { texture: 'none' },
};

// ---------------------------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------------------------

const door = (a: number, w = 1.8, h = 2.5, y0 = 0): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0, y1: y0 + h });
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

/** True when (x, z) is inside the playable Havana outline. */
export const insideOutline = (x: number, z: number): boolean => inside(HAVANA_OUTLINE, x, z);

interface Cell {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  level: number;
}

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

const hash = (x: number, z: number): number => {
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
  y0?: number;
  t?: number;
}

/** Rectangular room with zero overlapping wall corners: N/S full width, W/E inset by `t`. */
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
  if (o.roof !== null) k.aabb(x0 - e, y0 + h, z0 - e, x1 + e, y0 + h + 0.3, z1 + e, o.roof ?? 'roof', { faceMats: { ny: 'ceiling' } });
  if (o.floor && y0 === 0) k.flatDecal(x1 - x0 - 2 * t, z1 - z0 - 2 * t, o.floor, (x0 + x1) / 2, 0.015, (z0 + z1) / 2);
}

/** Wrought-iron balcony railing (double-sided visual card + optional low/waist player clip). */
function balconyRail(k: MapKit, ax: number, az: number, bx: number, bz: number, y: number, h = 0.95, clip = false): void {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.1) return;
  const ry = Math.atan2(-(bz - az), bx - ax);
  k.wallDecal(len, h, 'balcony', (ax + bx) / 2, y, (az + bz) / 2, ry, { seg: Math.max(1, Math.round(len / 2.5)) });
  if (clip) k.aabb(Math.min(ax, bx) - 0.05, y, Math.min(az, bz) - 0.05, Math.max(ax, bx) + 0.05, y + h, Math.max(az, bz) + 0.05, 'clip', { noRender: true, players: true, bullets: false, sight: false, tag: 'rail' });
}

/** Cantilevered colonial balcony slab at height `y` with wrought-iron railings and a clean drop gap. */
function balconyDeck(k: MapKit, x0: number, z0: number, x1: number, z1: number, y: number, openSide: 'n' | 's' | 'w' | 'e', dropGap = true): void {
  k.aabb(x0, y - 0.25, z0, x1, y, z1, 'stone', { faceMats: { py: 'tile' } });
  // Decorative brackets under the slab (non-colliding trim).
  if (openSide === 'n' || openSide === 's') {
    for (const x of [x0 + 0.4, (x0 + x1) / 2, x1 - 0.4]) k.trim(0.18, 0.45, 0.3, 'stoneDark', x, y - 0.7, openSide === 's' ? z0 + 0.2 : z1 - 0.2);
  } else {
    for (const z of [z0 + 0.4, (z0 + z1) / 2, z1 - 0.4]) k.trim(0.3, 0.45, 0.18, 'stoneDark', openSide === 'w' ? x1 - 0.2 : x0 + 0.2, y - 0.7, z);
  }
  // Railings on the three outer edges (leave one drop-off gap when `dropGap` so NavGrid & players drop cleanly).
  const g = dropGap ? 1.8 : 0;
  if (openSide === 's') {
    balconyRail(k, x0 + 0.04, z0, x0 + 0.04, z1, y, 0.95, true);
    balconyRail(k, x1 - 0.04, z0, x1 - 0.04, z1, y, 0.95, true);
    balconyRail(k, x0, z1 - 0.04, x1 - g, z1 - 0.04, y, 0.95, true);
  } else if (openSide === 'n') {
    balconyRail(k, x0 + 0.04, z0, x0 + 0.04, z1, y, 0.95, true);
    balconyRail(k, x1 - 0.04, z0, x1 - 0.04, z1, y, 0.95, true);
    balconyRail(k, x0 + g, z0 + 0.04, x1, z0 + 0.04, y, 0.95, true);
  } else if (openSide === 'w') {
    balconyRail(k, x0 + 0.04, z0, x0 + 0.04, z1 - g, y, 0.95, true);
    balconyRail(k, x0, z0 + 0.04, x1, z0 + 0.04, y, 0.95, true);
    balconyRail(k, x0, z1 - 0.04, x1, z1 - 0.04, y, 0.95, true);
  } else {
    balconyRail(k, x1 - 0.04, z0, x1 - 0.04, z1 - g, y, 0.95, true);
    balconyRail(k, x0, z0 + 0.04, x1, z0 + 0.04, y, 0.95, true);
    balconyRail(k, x0, z1 - 0.04, x1, z1 - 0.04, y, 0.95, true);
  }
}

/** Striped canvas shop awning (render-only overhang above 2.75 m headroom). */
function awning(k: MapKit, x0: number, z0: number, x1: number, z1: number, y = 2.85): void {
  k.aabb(x0, y, z0, x1, y + 0.16, z1, 'awning', { collide: false });
}

/** Royal palm tree: slender trunk + crossed frond cards high overhead. */
function palm(k: MapKit, x: number, z: number, h = 7.5, y0 = 0, collide = false): void {
  k.cyl(0.18, h, 7, 'bark', x, y0 + h / 2, z, { collide });
  const top = y0 + h;
  k.flatDecal(5.4, 5.4, 'frondTop', x, top, z, { uv: 'raw', ry: hash(x, z) * PI, seg: 1 });
  k.flatDecal(4.4, 4.4, 'frondTop', x, top - 0.45, z, { uv: 'raw', ry: hash(z, x) * PI + 0.7, seg: 1 });
  k.wallDecal(4.8, 2.0, 'frondSide', x, top - 1.6, z, hash(x, z) * PI, { uv: 'raw', seg: 1 });
  k.wallDecal(4.8, 2.0, 'frondSide', x, top - 1.6, z, hash(x, z) * PI + PI / 2, { uv: 'raw', seg: 1 });
}

/** Classic 1950s Cuban two-tone sedan (axis-aligned for crisp cover and zero trap wedges). */
function vintageCar(k: MapKit, cx: number, cz: number, axis: 'x' | 'z', bodyMat: string): void {
  const len = 4.6;
  const wid = 1.85;
  const w = axis === 'x' ? len : wid;
  const d = axis === 'x' ? wid : len;
  // Lower body (waist-high cover, hop-able hood).
  k.box(w, 0.72, d, bodyMat, cx, 0.24, cz);
  // Two-tone white cabin & windows (chest/head cover).
  const cw = axis === 'x' ? 2.2 : wid - 0.16;
  const cd = axis === 'x' ? wid - 0.16 : 2.2;
  k.box(cw, 0.56, cd, 'glass', cx, 0.96, cz, { faceMats: { py: 'carWhite' } });
  // Chrome bumpers & four rubber wheels (render-only trim).
  if (axis === 'x') {
    k.trim(0.14, 0.22, wid + 0.06, 'steelLight', cx - len / 2 - 0.06, 0.26, cz);
    k.trim(0.14, 0.22, wid + 0.06, 'steelLight', cx + len / 2 + 0.06, 0.26, cz);
    for (const dx of [-1.4, 1.4]) for (const dz of [-wid / 2 + 0.08, wid / 2 - 0.08]) k.trim(0.56, 0.46, 0.2, 'rubber', cx + dx, 0, cz + dz);
  } else {
    k.trim(wid + 0.06, 0.22, 0.14, 'steelLight', cx, 0.26, cz - len / 2 - 0.06);
    k.trim(wid + 0.06, 0.22, 0.14, 'steelLight', cx, 0.26, cz + len / 2 + 0.06);
    for (const dz of [-1.4, 1.4]) for (const dx of [-wid / 2 + 0.08, wid / 2 - 0.08]) k.trim(0.2, 0.46, 0.56, 'rubber', cx + dx, 0, cz + dz);
  }
}

/** Colonial street lantern post (warm glow in both noon and sunset). */
function streetLamp(k: MapKit, x: number, z: number, withLight = true): void {
  k.trim(0.14, 4.4, 0.14, 'steel', x, 0, z);
  k.trim(0.36, 0.4, 0.36, 'lamp', x, 4.4, z);
  k.trim(0.46, 0.12, 0.46, 'steel', x, 4.8, z);
  if (withLight) {
    k.light(x, 4.3, z, [1.25, 1.05, 0.78], 12, 'street');
    k.glow(x, 4.6, z, [1.0, 0.85, 0.6], 1.3, 'street');
  }
}

/** Interior warm pendant lamp. */
function roomLamp(k: MapKit, x: number, z: number, y: number, r = 9): void {
  k.trim(0.32, 0.14, 0.32, 'lamp', x, y - 0.2, z);
  k.light(x, y - 0.5, z, [1.2, 1.08, 0.86], r, 'interior');
}

function crate(k: MapKit, x: number, z: number, s = 1.1, y = 0): void {
  k.box(s, s, s, 'crate', x, y, z, { uv: 'raw' });
}

/** Circular courtyard stone planter (solid jumpable top at 0.65 m, zero trap interior). */
function planter(k: MapKit, cx: number, cz: number, r = 1.55): void {
  k.cyl(r, L.fountainRim, 10, 'stone', cx, L.fountainRim / 2, cz, { collide: false });
  // Solid octagonal-fitted square core at 0.65 m (jumpable both ways, players never fall inside).
  const s = r * 1.48;
  k.box(s, L.fountainRim, s, 'stone', cx, 0, cz, { noRender: true });
  k.cyl(r - 0.22, 0.06, 10, 'foliage', cx, L.fountainRim + 0.03, cz, { collide: false });
  palm(k, cx, cz, 7.2, L.fountainRim, false);
}

// ---------------------------------------------------------------------------------------------
// Ground, Malecon Sea, Perimeter Clips
// ---------------------------------------------------------------------------------------------

function groundAndEdge(k: MapKit): void {
  const b = HAVANA_BOUNDS;
  // Three non-overlapping ground slabs: land north of sea, land east of sea (covers all playable Havana), and the Caribbean Sea off SW Malecon.
  k.aabb(-220, -2, -220, 220, 0, 18, 'cobble', { hide: ['ny'] });
  k.aabb(-54, -2, 18, 220, 0, 220, 'cobble', { hide: ['ny'] });
  k.aabb(-220, -2, 18, -54, -1.2, 220, 'sea', { hide: ['ny'], collide: false });
  // Malecon seafront balustrade wall outside the SW plaza (visual landmark from Bird's Eye View).
  k.aabb(-54.6, 0, 18, -53.8, 1.1, 140, 'stone', { collide: false });
  k.aabb(-140, 0, 17.4, -54, 1.1, 18.2, 'stone', { collide: false });

  // Main Boulevard asphalt roadway (flat decals at y = 0.012, non-overlapping sections following the boulevard curve).
  k.flatDecal(11.0, 26.0, 'asphalt', px(236), 0.012, pz(128), { seg: 4 });
  k.flatDecal(12.2, 34.0, 'asphalt', px(248), 0.012, pz(248), { seg: 5 });
  k.flatDecal(12.6, 22.0, 'asphalt', px(274), 0.012, pz(362), { seg: 4 });
  // SW Plaza road asphalt strip connecting boulevard to Fountain Plaza.
  k.flatDecal(26.0, 8.8, 'asphalt', px(190), 0.012, pz(388), { seg: 4 });
  // SW Fountain Plaza sunlit flagstone pavement.
  k.flatDecal(18.0, 19.0, 'tilePlaza', px(96), 0.012, pz(400), { seg: 4 });
  // NE Courtyard flagstone patch.
  k.flatDecal(13.5, 18.0, 'tilePlaza', px(376), 0.012, pz(146), { seg: 3 });

  // Perimeter clips: rasterize every cell outside HAVANA_OUTLINE + outer bounds box.
  const out = (x: number, z: number) => !insideOutline(x, z);
  for (const r of raster(b.min.x, b.min.z, b.max.x, b.max.z, 0.5, out)) k.clip(r.x0, b.min.y, r.z0, r.x1, 18, r.z1, 'perimeter');
  k.perimeter(b, 18, 0.5);
}

// ---------------------------------------------------------------------------------------------
// North: North Sniper House (A3), North Spawn Yard & Bus Barricade (A3/A4), NE Barracks (B3/B4)
// ---------------------------------------------------------------------------------------------

function northEnd(k: MapKit): void {
  // North Sniper House (A3): x 216..256 (-6.72..2.88), y 18..62 (-55.20..-44.64).
  const sx0 = px(216);
  const sx1 = px(256);
  const sz0 = pz(18);
  const sz1 = pz(62);
  room(k, sx0, sz0, sx1, sz1, L.roof2, 'plasterCoral', {
    n: [win(sx0 + 1.8, sx0 + 3.6, 4.4, 5.8), win(sx1 - 3.6, sx1 - 1.8, 4.4, 5.8)],
    s: [
      door(px(236), 2.8, 2.6, 0),
      win(sx0 + 1.0, sx0 + 2.6, 1.0, 2.3),
      win(sx1 - 2.6, sx1 - 1.0, 1.0, 2.3),
      // Upper floor sniper archway & flanking windows overlooking the whole Main Boulevard.
      door(px(236), 2.6, 2.5, L.floor2),
      win(sx0 + 1.0, sx0 + 2.8, L.floor2 + 0.95, L.floor2 + 2.4),
      win(sx1 - 2.8, sx1 - 1.0, L.floor2 + 0.95, L.floor2 + 2.4),
    ],
    w: [door(pz(50), 2.0, 2.5, 0), door(pz(33), 2.0, 2.5, L.floor2)],
    e: [win(sz0 + 2.2, sz0 + 4.0, L.floor2 + 0.95, L.floor2 + 2.4)],
    inner: 'plasterInner',
    floor: 'tile',
    roof: 'roof',
  });
  // Second floor slab (inset cleanly inside walls).
  k.aabb(sx0 + T, L.floor2 - 0.25, sz0 + T, sx1 - T, L.floor2, sz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  // South sniper balcony cantilevered over the north street mouth.
  balconyDeck(k, sx0 + 0.6, sz1, sx1 - 0.6, sz1 + 1.9, L.floor2, 's', true);
  // Exterior west staircase (x 206..216, width 2.4 m): climbs north from y=60 to y=38, landing y=28..38.
  k.stairs(px(206), 0, pz(38), sx0, L.floor2, pz(60), '-z', 'stairs', 12);
  k.aabb(px(206), L.floor2 - 0.25, pz(28), sx0, L.floor2, pz(38), 'stone', { faceMats: { py: 'tile' } });
  balconyRail(k, px(206) + 0.04, pz(28), px(206) + 0.04, pz(38), L.floor2, 0.95, true);
  roomLamp(k, px(236), pz(40), L.floor2 - 0.25, 8);
  roomLamp(k, px(236), pz(40), L.roof2, 9);

  // NE Spawn Colonnade Pavilion (A4): open shaded terrace flush against north outline (y=86).
  const px0 = px(344);
  const px1 = px(394);
  const pz0 = pz(86);
  const pz1 = pz(108);
  k.aabb(px0, L.roof1, pz0, px1, L.roof1 + 0.28, pz1, 'roof', { faceMats: { ny: 'ceiling' } });
  for (const x of [px0 + 0.3, (px0 + px1) / 2, px1 - 0.3]) k.box(0.45, L.roof1, 0.45, 'plasterCream', x, 0, pz1 - 0.25);

  // North Barricade Bus (A3/B3): classic Cuban cream/red bus blocking direct spawn-to-spawn sniping.
  // Placed cleanly at (240, 108) with >= 3.2 m clear space on both west and east flanks.
  const bx = px(240);
  const bz = pz(108);
  k.box(2.3, 1.35, 7.6, 'busRed', bx, 0.3, bz);
  k.box(2.3, 1.15, 7.6, 'busCream', bx, 1.65, bz, { faceMats: { px: 'glass', nx: 'glass', pz: 'glass', nz: 'glass' } });
  for (const dz of [-2.4, 2.4]) for (const dx of [-1.05, 1.05]) k.trim(0.24, 0.55, 0.65, 'rubber', bx + dx, 0, bz + dz);
  // Sandbag cover & crates near North Spawn Yard (Domination A).
  k.box(3.2, 0.95, 0.65, 'sandbag', px(282), 0, pz(82));
  crate(k, px(302), pz(72), 1.15);
  vintageCar(k, px(326), pz(102), 'x', 'carBlue');
  // NE Courtyard circular palm planter (B4).
  planter(k, px(382), pz(170), 1.55);

  // NW Corner Shop (A2/B2): single-storey peach colonial shop, west wall flush against x=160.
  const nwx0 = px(160);
  const nwx1 = px(198);
  const nwz0 = pz(98);
  const nwz1 = pz(132);
  room(k, nwx0, nwz0, nwx1, nwz1, L.roof1, 'plasterPeach', {
    n: [door(px(188), 2.0, 2.5)],
    s: [door(px(178), 2.0, 2.5)],
    w: null, // flush against perimeter clip at x = 160
    e: [door(pz(115), 2.0, 2.5), win(nwz0 + 1.0, nwz0 + 2.4)],
    inner: 'plasterInner',
    floor: 'tileWarm',
  });
  // Solid visual west wall inside the flush boundary so interior looks finished.
  k.wall('z', nwz0 + T, nwz1 - T, nwx0 + T / 2, 0, L.roof1, T, 'plasterPeach', [], { faceMats: { px: 'plasterInner' } });
  awning(k, nwx1, nwz0 + 1.4, nwx1 + 1.4, nwz1 - 1.4);
  roomLamp(k, px(179), pz(115), L.roof1, 8);

  // NE Barracks (B3/B4): two-storey ochre/cream colonial building + single-storey east annex.
  const bx0 = px(266);
  const bx1 = px(326);
  const bz0 = pz(114);
  const bz1 = pz(172);
  room(k, bx0, bz0, bx1, bz1, L.roof2, 'plasterOchre', {
    n: [door(px(296), 2.2, 2.5), win(bx0 + 1.4, bx0 + 3.4, L.floor2 + 0.95, L.floor2 + 2.4), win(bx1 - 3.4, bx1 - 1.4, L.floor2 + 0.95, L.floor2 + 2.4)],
    s: [door(px(286), 2.0, 2.5), win(bx1 - 4.0, bx1 - 1.8, L.floor2 + 0.95, L.floor2 + 2.4)],
    w: [
      door(pz(144), 2.2, 2.5),
      win(bz0 + 1.4, bz0 + 3.6, 1.0, 2.3),
      win(bz0 + 1.4, bz0 + 4.0, L.floor2 + 0.95, L.floor2 + 2.4),
      win(bz1 - 4.4, bz1 - 1.6, L.floor2 + 0.95, L.floor2 + 2.4),
    ],
    e: [door(pz(160), 2.2, 2.5), door(pz(128), 2.0, 2.5), win(bz0 + 2.0, bz0 + 4.4, L.floor2 + 0.95, L.floor2 + 2.4)],
    inner: 'plasterInner',
    floor: 'tile',
  });
  // Second floor slab with stairwell opening along the east wall (x 312..324, y 124..150).
  k.aabb(bx0 + T, L.floor2 - 0.25, bz0 + T, px(312), L.floor2, bz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(px(312), L.floor2 - 0.25, bz0 + T, bx1 - T, L.floor2, pz(124), 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(px(312), L.floor2 - 0.25, pz(150), bx1 - T, L.floor2, bz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.stairs(px(314), 0, pz(124), bx1 - T - 0.1, L.floor2, pz(150), '+z', 'stairs', 12);
  // Authentic BO1 Havana graffiti ("VIVA FIDEL") on the west boulevard facade of NE Barracks.
  k.wallDecal(3.6, 0.9, 'graffiti', bx0 - 0.02, 1.6, pz(158), -PI / 2, { uv: 'raw', seg: 1 });
  roomLamp(k, px(294), pz(143), L.floor2 - 0.25, 9);
  roomLamp(k, px(294), pz(143), L.roof2, 9);

  // Single-storey east annex attached cleanly to east face of NE Barracks (x 326..354, y 146..176).
  const ax0 = bx1;
  const ax1 = px(354);
  const az0 = pz(146);
  const az1 = pz(176);
  room(k, ax0, az0, ax1, az1, L.roof1, 'plasterCream', {
    n: [door(px(340), 2.0, 2.5)],
    s: [door(px(340), 2.0, 2.5)],
    w: null,
    e: [door(pz(161), 2.0, 2.5)],
    inner: 'plasterInner',
    floor: 'tileWarm',
  });
}

// ---------------------------------------------------------------------------------------------
// West Lane: La Cantina (B2/C2), West Alley & Cafe Patio, West Courtyard & Cigar Shop (C2/C3)
// ---------------------------------------------------------------------------------------------

function westLane(k: MapKit): void {
  // La Cantina North Wing (B2): single-storey coral wing (x 138..194, y 152..194).
  const nx0 = px(138);
  const nx1 = px(194);
  const nz0 = pz(152);
  const nz1 = pz(194);
  room(k, nx0, nz0, nx1, nz1, L.roof1, 'plasterCoral', {
    n: [door(px(166), 2.2, 2.5), win(nx0 + 1.2, nx0 + 3.0)],
    s: [door(px(176), 2.4, 2.5)], // connects into main Cantina hall
    w: [door(pz(173), 2.0, 2.5)],
    e: [door(pz(173), 2.0, 2.5), win(nz0 + 1.2, nz0 + 2.8)],
    inner: 'plasterInner',
    floor: 'tileWarm',
  });

  // Main Two-Storey La Cantina ("Quimbara" Bar) (C2): x 156..210, y 194..262.
  const cx0 = px(156);
  const cx1 = px(210);
  const cz0 = pz(194);
  const cz1 = pz(262);
  room(k, cx0, cz0, cx1, cz1, L.roof2, 'plasterTurq', {
    n: null, // north wall shared/built below so it doesn't double-up with North Wing's south wall
    s: [
      door(px(184), 2.2, 2.5),
      win(cx0 + 1.4, cx0 + 3.4, L.floor2 + 0.95, L.floor2 + 2.4),
      win(cx1 - 3.4, cx1 - 1.4, L.floor2 + 0.95, L.floor2 + 2.4),
    ],
    w: [
      door(pz(216), 2.2, 2.5),
      win(cz1 - 4.4, cz1 - 2.0, 1.0, 2.3),
      win(cz0 + 2.0, cz0 + 4.8, L.floor2 + 0.95, L.floor2 + 2.4),
    ],
    e: [
      door(pz(228), 2.4, 2.5),
      win(cz0 + 1.6, cz0 + 4.2, 1.0, 2.3),
      win(cz1 - 4.2, cz1 - 1.6, 1.0, 2.3),
      // Upper floor balcony doorway & wide duel windows facing the Grand Hotel ("El Bolivar").
      door(pz(216), 2.2, 2.5, L.floor2),
      win(cz1 - 5.2, cz1 - 2.2, L.floor2 + 0.95, L.floor2 + 2.4),
    ],
    inner: 'plasterInner',
    floor: 'tile',
  });
  // Cantina north wall segments: upper wall above North Wing (y 3.8..7.0) + east overhang (x 194..210, y 0..7.0).
  k.wall('x', cx0, nx1, cz0 + T / 2, L.roof1 + 0.3, L.roof2 - L.roof1 - 0.3, T, 'plasterTurq', [win(cx0 + 2.0, cx0 + 5.0, 0.5, 2.0)], { faceMats: { pz: 'plasterInner' } });
  k.wall('x', nx1, cx1, cz0 + T / 2, 0, L.roof2, T, 'plasterTurq', [win(nx1 + 0.8, cx1 - 0.8, L.floor2 + 0.95, L.floor2 + 2.4)], { faceMats: { pz: 'plasterInner' } });

  // Cantina 2nd floor slab with clean stairwell in SW corner (x 158..168, y 226..252).
  k.aabb(px(168), L.floor2 - 0.25, cz0 + T, cx1 - T, L.floor2, cz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(cx0 + T, L.floor2 - 0.25, cz0 + T, px(168), L.floor2, pz(226), 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(cx0 + T, L.floor2 - 0.25, pz(252), px(168), L.floor2, cz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.stairs(cx0 + T + 0.1, 0, pz(226), px(168), L.floor2, pz(252), '-z', 'stairs', 12);

  // Cantina East Wrought-Iron Balcony overhanging Main Boulevard (y = 198..234, depth 2.0 m).
  balconyDeck(k, cx1, pz(198), cx1 + 2.0, pz(234), L.floor2, 'e', true);
  // "LA CANTINA" sign & bar counter with Quimbara radio inside!
  k.wallDecal(3.4, 1.0, 'signCantina', cx1 + 0.02, 2.75, pz(228), PI / 2, { uv: 'raw', seg: 1 });
  k.box(0.85, 1.05, 4.4, 'wood', px(198), 0, pz(212));
  k.box(0.45, 0.3, 0.28, 'steel', px(198), 1.05, pz(208)); // Quimbara radio
  roomLamp(k, px(184), pz(228), L.floor2 - 0.25, 10);
  roomLamp(k, px(188), pz(224), L.roof2, 10);

  // West Back Alley & Covered Cafe Patio (C2: x 112..148, y 234..274).
  awning(k, px(114), pz(238), px(142), pz(270), 3.0);
  for (const [tx, tz] of [[126, 248], [126, 264]] as const) {
    k.cyl(0.45, 0.85, 8, 'wood', px(tx), 0.425, pz(tz));
  }
  crate(k, px(120), pz(192), 1.1);

  // West Courtyard (C2): circular palm planter (matches dark circle on gridded_map.png) + S&D Site A nearby.
  planter(k, px(176), pz(290), 1.55);

  // Mid-West Cigar Shop (C2/C3): single-storey terracotta shop (x 204..232, y 272..306).
  const gx0 = px(204);
  const gx1 = px(232);
  const gz0 = pz(272);
  const gz1 = pz(306);
  room(k, gx0, gz0, gx1, gz1, L.roof1, 'plasterCoral', {
    n: [door(px(218), 1.8, 2.5)],
    s: [door(px(218), 1.8, 2.5)],
    w: [door(pz(289), 1.8, 2.5)],
    e: [door(pz(289), 1.8, 2.5), win(gz0 + 1.0, gz0 + 2.4)],
    inner: 'plasterInner',
    floor: 'tileWarm',
  });
  awning(k, gx1, gz0 + 1.0, gx1 + 1.4, gz1 - 1.0);
  roomLamp(k, px(218), pz(289), L.roof1, 7);
}

// ---------------------------------------------------------------------------------------------
// East Lane: El Bolivar Annex (B3/C3), Grand Hotel "El Bolivar" (C4/D4), East Alley
// ---------------------------------------------------------------------------------------------

function eastLane(k: MapKit): void {
  // El Bolivar Annex — iconic Sky-Blue Two-Storey Colonial Building (Bare Load Screen left foreground!).
  // Footprint: x 278..318, y 190..226 (9.6 x 8.64 m).
  const ex0 = px(278);
  const ex1 = px(318);
  const ez0 = pz(190);
  const ez1 = pz(226);
  room(k, ex0, ez0, ex1, ez1, L.roof2, 'plasterBlue', {
    n: [door(px(298), 2.0, 2.5), win(ex0 + 1.4, ex0 + 3.4, L.floor2 + 0.95, L.floor2 + 2.4)],
    s: [door(px(298), 2.0, 2.5), win(ex0 + 1.4, ex0 + 3.4, L.floor2 + 0.95, L.floor2 + 2.4)],
    w: [
      door(pz(208), 2.0, 2.5),
      door(pz(208), 2.0, 2.5, L.floor2),
      win(ez0 + 0.9, ez0 + 2.4, L.floor2 + 0.95, L.floor2 + 2.4),
      win(ez1 - 2.4, ez1 - 0.9, L.floor2 + 0.95, L.floor2 + 2.4),
    ],
    e: [door(pz(208), 2.0, 2.5)],
    inner: 'plasterInner',
    floor: 'tile',
  });
  // Second floor slab with interior stair along east wall (x 307..316, y 196..220).
  k.aabb(ex0 + T, L.floor2 - 0.25, ez0 + T, px(307), L.floor2, ez1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.stairs(px(307), 0, pz(196), ex1 - T - 0.1, L.floor2, pz(220), '-z', 'stairs', 12);
  k.aabb(px(307), L.floor2 - 0.25, ez0 + T, ex1 - T, L.floor2, pz(196), 'planks', { faceMats: { ny: 'ceiling' } });
  // Slim blue-facade wrought-iron balcony facing west over the Main Boulevard.
  balconyDeck(k, ex0 - 1.6, ez0 + 0.8, ex0, ez1 - 0.8, L.floor2, 'w', true);
  roomLamp(k, px(295), pz(208), L.floor2 - 0.25, 8);
  roomLamp(k, px(295), pz(208), L.roof2, 8);

  // Carved Stone "EL BOLIVAR" Street Sign (iconic loading-screen landmark!) on east sidewalk.
  const sgnX = px(270);
  const sgnZ = pz(222);
  k.box(0.55, 0.55, 3.6, 'stone', sgnX, 0, sgnZ);
  k.box(0.45, 1.35, 3.4, 'stoneDark', sgnX, 0.55, sgnZ);
  k.wallDecal(3.2, 1.15, 'signBolivar', sgnX - 0.245, 0.65, sgnZ, -PI / 2, { uv: 'raw', seg: 1 });

  // Grand Hotel ("El Bolivar" / Hotel de La Habana) (C4/D4): x 304..364, y 242..346 (14.4 x 24.96 m).
  const hx0 = px(304);
  const hx1 = px(364);
  const hz0 = pz(242);
  const hz1 = pz(346);
  room(k, hx0, hz0, hx1, hz1, L.roof2, 'plasterYellow', {
    n: [door(px(326), 2.4, 2.6), win(hx0 + 1.4, hx0 + 3.6, L.floor2 + 0.95, L.floor2 + 2.4), win(hx1 - 4.0, hx1 - 1.6, L.floor2 + 0.95, L.floor2 + 2.4)],
    s: [door(px(326), 2.4, 2.6), win(hx0 + 1.4, hx0 + 3.6, L.floor2 + 0.95, L.floor2 + 2.4), win(hx1 - 4.0, hx1 - 1.6, L.floor2 + 0.95, L.floor2 + 2.4)],
    w: [
      door(pz(268), 2.4, 2.6),
      door(pz(318), 2.4, 2.6),
      win(pz(282), pz(304), 1.0, 2.4),
      // Upper floor openings out onto the twin cantilevered wrought-iron balconies!
      door(pz(276), 2.2, 2.5, L.floor2),
      door(pz(312), 2.2, 2.5, L.floor2),
      win(hz0 + 1.6, hz0 + 4.4, L.floor2 + 0.95, L.floor2 + 2.4),
      win(hz1 - 4.4, hz1 - 1.6, L.floor2 + 0.95, L.floor2 + 2.4),
    ],
    e: [
      door(pz(272), 2.2, 2.5),
      door(pz(318), 2.2, 2.5),
      win(pz(254), pz(266), L.floor2 + 0.95, L.floor2 + 2.4),
      win(pz(286), pz(304), L.floor2 + 0.95, L.floor2 + 2.4),
      win(pz(324), pz(338), L.floor2 + 0.95, L.floor2 + 2.4),
    ],
    inner: 'plasterCream',
    floor: 'tile',
    roof: 'roofFlat',
  });
  // Interior ground-floor partition separating North Lobby and South Lounge (wide central archway).
  k.wall('x', hx0 + T, hx1 - T, pz(294), 0, L.floor2 - 0.25, 0.3, 'plasterCream', [door(px(326), 3.4, 2.8), door(px(350), 2.2, 2.6)]);
  // Decorative hotel reception counter in North Lobby.
  k.box(3.4, 1.05, 0.85, 'wood', px(326), 0, pz(260));
  // Grand Hotel 2nd floor slabs leaving TWO clean east stairwells (matching the two stairs on gridded_map.png!).
  const stX = px(352);
  // West main gallery slab running full north-south length.
  k.aabb(hx0 + T, L.floor2 - 0.25, hz0 + T, stX, L.floor2, hz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  // East upper landings (north, middle bridge, south).
  k.aabb(stX, L.floor2 - 0.25, hz0 + T, hx1 - T, L.floor2, pz(248), 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(stX, L.floor2 - 0.25, pz(272), hx1 - T, L.floor2, pz(316), 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(stX, L.floor2 - 0.25, pz(340), hx1 - T, L.floor2, hz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  // Twin wide interior stairs (2.3 m wide, 5.76 m run, 3.4 m rise): North rises south (+z), South rises north (-z).
  k.stairs(stX, 0, pz(248), hx1 - T - 0.1, L.floor2, pz(272), '+z', 'stairs', 12);
  k.stairs(stX, 0, pz(316), hx1 - T - 0.1, L.floor2, pz(340), '-z', 'stairs', 12);

  // Twin Iconic Cantilevered West Balconies (drawn as dashed white rectangles on BO1 minimap!).
  balconyDeck(k, hx0 - 2.1, pz(266), hx0, pz(288), L.floor2, 'w', true);
  balconyDeck(k, hx0 - 2.1, pz(302), hx0, pz(324), L.floor2, 'w', true);
  // Ground-floor awning over main entrance.
  awning(k, hx0 - 1.6, pz(286), hx0, pz(302), 2.85);

  roomLamp(k, px(326), pz(268), L.floor2 - 0.25, 11);
  roomLamp(k, px(326), pz(320), L.floor2 - 0.25, 11);
  roomLamp(k, px(326), pz(274), L.roof2, 11);
  roomLamp(k, px(326), pz(316), L.roof2, 11);

  // East Alley cover props (cleanly spaced >= 2.2 m clear of walls).
  crate(k, px(375), pz(248), 1.1);
  crate(k, px(375), pz(314), 1.1);
}

// ---------------------------------------------------------------------------------------------
// South: SW Cafe & Bank (D2/D3), Fountain Plaza (D1/E1), South Row (E2), South Sniper House (E3)
// ---------------------------------------------------------------------------------------------

function southEnd(k: MapKit): void {
  // SW Colonial Cafe (D2): single-storey cream wing (x 130..186, y 326..354).
  const fx0 = px(130);
  const fx1 = px(186);
  const fz0 = pz(326);
  const fz1 = pz(354);
  room(k, fx0, fz0, fx1, fz1, L.roof1, 'plasterCream', {
    n: [door(px(158), 2.2, 2.5), win(fx0 + 1.2, fx0 + 3.0)],
    s: [door(px(158), 2.2, 2.5), win(fx1 - 3.6, fx1 - 1.4)],
    w: [door(pz(340), 2.0, 2.5)],
    e: null, // shared with Bank west wall
    inner: 'plasterInner',
    floor: 'tileWarm',
  });
  awning(k, fx0 + 1.2, fz1, fx1 - 1.2, fz1 + 1.6);
  roomLamp(k, px(158), pz(340), L.roof1, 8);

  // SW Colonial Bank (D2/D3): two-storey coral/ochre wing (x 186..244, y 326..362).
  const bkx0 = fx1;
  const bkx1 = px(244);
  const bkz0 = pz(326);
  const bkz1 = pz(362);
  room(k, bkx0, bkz0, bkx1, bkz1, L.roof2, 'plasterCoral', {
    n: [door(px(214), 2.2, 2.5), win(bkx0 + 1.4, bkx0 + 4.0, L.floor2 + 0.95, L.floor2 + 2.4), win(bkx1 - 4.0, bkx1 - 1.4, L.floor2 + 0.95, L.floor2 + 2.4)],
    s: [door(px(214), 2.2, 2.5), win(bkx0 + 1.4, bkx0 + 4.0, L.floor2 + 0.95, L.floor2 + 2.4), win(bkx1 - 4.0, bkx1 - 1.4, L.floor2 + 0.95, L.floor2 + 2.4)],
    w: [door(pz(340), 2.2, 2.5), win(bkz0 + 1.6, bkz0 + 4.2, L.floor2 + 0.95, L.floor2 + 2.4)],
    e: [door(pz(344), 2.2, 2.5), win(bkz0 + 1.4, bkz0 + 4.0, L.floor2 + 0.95, L.floor2 + 2.4), win(bkz1 - 4.0, bkz1 - 1.4, L.floor2 + 0.95, L.floor2 + 2.4)],
    inner: 'plasterInner',
    floor: 'tile',
  });
  // Bank 2nd floor slab + clean west interior stairs rising south (x 189..198, y 330..354).
  k.aabb(px(198), L.floor2 - 0.25, bkz0 + T, bkx1 - T, L.floor2, bkz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(bkx0 + T, L.floor2 - 0.25, pz(354), px(198), L.floor2, bkz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.stairs(bkx0 + T + 0.1, 0, pz(330), px(198), L.floor2, pz(354), '+z', 'stairs', 12);
  roomLamp(k, px(218), pz(344), L.floor2 - 0.25, 9);
  roomLamp(k, px(218), pz(344), L.roof2, 9);

  // SW Octagonal Tiered Stone Fountain (D1/E1) at (96, 404) -> (-35.52, 37.44).
  // Outer rim height 0.65 m (easily jumpable both ways), solid basin floor at 0.25 m (zero trap!).
  const fnX = px(96);
  const fnZ = pz(404);
  k.cyl(2.6, L.fountainRim, 8, 'stone', fnX, L.fountainRim / 2, fnZ, { collide: false });
  k.box(3.7, 0.25, 3.7, 'stoneDark', fnX, 0, fnZ); // walkable basin floor
  // Low jumpable rim collision segments (0.65 m high).
  k.aabb(fnX - 2.3, 0, fnZ - 2.3, fnX + 2.3, L.fountainRim, fnZ - 1.85, 'clip', { noRender: true });
  k.aabb(fnX - 2.3, 0, fnZ + 1.85, fnX + 2.3, L.fountainRim, fnZ + 2.3, 'clip', { noRender: true });
  k.aabb(fnX - 2.3, 0, fnZ - 1.85, fnX - 1.85, L.fountainRim, fnZ + 1.85, 'clip', { noRender: true });
  k.aabb(fnX + 1.85, 0, fnZ - 1.85, fnX + 2.3, L.fountainRim, fnZ + 1.85, 'clip', { noRender: true });
  // Turquoise fountain water + central sculpted tiered pedestal.
  k.cyl(2.2, 0.06, 8, 'water', fnX, 0.48, fnZ, { collide: false });
  k.cyl(0.55, 1.45, 8, 'stone', fnX, 0.25 + 0.725, fnZ);
  k.cyl(0.95, 0.22, 8, 'stone', fnX, 1.35, fnZ, { collide: false });
  k.cyl(0.28, 0.55, 8, 'stone', fnX, 1.72, fnZ, { collide: false });

  // Palms framing the Malecon seafront edge of Fountain Plaza.
  palm(k, px(64), pz(370), 8.2, 0, false);
  palm(k, px(66), pz(422), 7.8, 0, false);
  palm(k, px(108), pz(360), 7.2, 0, false);

  // South Colonial Row (E2): walk-through pastel yellow/peach cigar & music shop flush along south outline (y=446).
  const rx0 = px(142);
  const rx1 = px(226);
  const rz0 = pz(420);
  const rz1 = pz(446);
  room(k, rx0, rz0, rx1, rz1, L.roof1, 'plasterPeach', {
    n: [door(px(164), 2.2, 2.5), door(px(206), 2.2, 2.5), win(px(178), px(194), 1.0, 2.3)],
    s: [], // flush along south perimeter clip (y = 446)
    w: [door(pz(433), 2.2, 2.5)],
    e: [door(pz(433), 2.2, 2.5)],
    inner: 'plasterInner',
    floor: 'tileWarm',
  });
  k.wall('z', rz0 + T, rz1 - T, px(184), 0, L.roof1, 0.3, 'plasterInner', [door(pz(433), 2.2, 2.5)]);
  awning(k, rx0 + 1.4, rz0 - 1.5, rx1 - 1.4, rz0);
  roomLamp(k, px(164), pz(433), L.roof1, 8);
  roomLamp(k, px(206), pz(433), L.roof1, 8);

  // South-East Sniper House (E3): two-storey mint-green colonial house flush in SE alcove (x 254..302, y 424..470).
  const ssx0 = px(254);
  const ssx1 = px(302);
  const ssz0 = pz(424);
  const ssz1 = pz(470);
  room(k, ssx0, ssz0, ssx1, ssz1, L.roof2, 'plasterMint', {
    n: [
      door(px(274), 2.6, 2.6, 0),
      win(ssx0 + 1.0, ssx0 + 2.6, 1.0, 2.3),
      // Upper floor sniper balcony archway & windows looking straight north up the Main Boulevard!
      door(px(274), 2.6, 2.5, L.floor2),
      win(ssx0 + 1.0, ssx0 + 2.8, L.floor2 + 0.95, L.floor2 + 2.4),
      win(ssx1 - 3.0, ssx1 - 1.0, L.floor2 + 0.95, L.floor2 + 2.4),
    ],
    s: [], // flush against south outline (y = 470)
    w: [door(pz(435), 2.2, 2.5), win(ssz0 + 1.6, ssz0 + 4.0, L.floor2 + 0.95, L.floor2 + 2.4)],
    e: [], // flush against east outline (x = 302)
    inner: 'plasterInner',
    floor: 'tile',
  });
  // Second floor slab with clean east interior staircase rising north (x 290..300, y 434..458).
  k.aabb(ssx0 + T, L.floor2 - 0.25, ssz0 + T, px(290), L.floor2, ssz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(px(290), L.floor2 - 0.25, ssz0 + T, ssx1 - T, L.floor2, pz(434), 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(px(290), L.floor2 - 0.25, pz(458), ssx1 - T, L.floor2, ssz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.stairs(px(290), 0, pz(434), ssx1 - T - 0.1, L.floor2, pz(458), '-z', 'stairs', 12);
  // North-facing sniper balcony overlooking the Main Boulevard.
  balconyDeck(k, ssx0 + 0.6, ssz0 - 1.9, ssx1 - 0.6, ssz0, L.floor2, 'n', true);
  roomLamp(k, px(274), pz(446), L.floor2 - 0.25, 9);
  roomLamp(k, px(274), pz(446), L.roof2, 9);
}

// ---------------------------------------------------------------------------------------------
// Main Boulevard Vehicles, Bunting, Utility Poles, Street Lamps
// ---------------------------------------------------------------------------------------------

function boulevardProps(k: MapKit): void {
  // Vintage 1950s Cuban sedans along the Main Boulevard & SW Plaza road.
  vintageCar(k, px(256), pz(198), 'z', 'carTurq');
  vintageCar(k, px(256), pz(302), 'z', 'carWhite'); // Iconic white Bel Air from Bare Load Screen!
  vintageCar(k, px(164), pz(380), 'x', 'carCoral');

  // Olive Military Truck parked at the SE boulevard bend (D3/D4, visible in Bird's Eye View).
  const tx = px(286);
  const tz = pz(366);
  k.box(2.2, 1.55, 2.0, 'truckOlive', tx, 0.35, tz - 1.8);
  k.box(2.25, 2.05, 3.8, 'truckTarp', tx, 0.45, tz + 1.1, { faceMats: { ny: 'truckOlive' } });
  for (const dz of [-2.1, 0.4, 2.1]) for (const dx of [-1.0, 1.0]) k.trim(0.24, 0.6, 0.68, 'rubber', tx + dx, 0, tz + dz);

  // Low boulevard cover near Domination B & roadblocks (cleanly spaced >= 2.2 m clear).
  k.box(2.8, 0.9, 0.6, 'sandbag', px(244), 0, pz(248));
  k.box(2.4, 0.85, 0.6, 'stone', px(266), 0, pz(262));
  k.cyl(0.32, 0.92, 8, 'barrel', px(226), 0.46, pz(244));
  k.cyl(0.32, 0.92, 8, 'barrelRed', px(272), 0.46, pz(336));

  // Wooden utility poles + overhead Cuban fiesta pennant bunting stretched across the Main Boulevard!
  for (const [py, xw, xe] of [[156, 202, 260], [226, 214, 272], [292, 236, 292], [354, 248, 304]] as const) {
    const z = pz(py);
    const lx = px(xw);
    const rx = px(xe);
    k.trim(0.2, 6.8, 0.2, 'wood', lx, 0, z);
    k.trim(0.2, 6.8, 0.2, 'wood', rx, 0, z);
    k.trim(1.1, 0.14, 0.14, 'wood', lx, 6.3, z);
    k.trim(1.1, 0.14, 0.14, 'wood', rx, 6.3, z);
    k.wallDecal(rx - lx, 0.95, 'bunting', (lx + rx) / 2, 5.4, z, 0, { seg: 2 });
  }

  // Iconic palm tree on the west boulevard sidewalk (Bare Load Screen right foreground!).
  palm(k, px(224), pz(256), 7.6, 0, false);

  // Colonial street lanterns (warm lighting for sunset & shadowed alleys; total lights <= 36).
  streetLamp(k, px(222), pz(82), true);
  streetLamp(k, px(268), pz(104), true);
  streetLamp(k, px(362), pz(128), true);
  streetLamp(k, px(136), pz(146), true);
  streetLamp(k, px(236), pz(186), true);
  streetLamp(k, px(266), pz(248), true);
  streetLamp(k, px(136), pz(272), true);
  streetLamp(k, px(374), pz(286), true);
  streetLamp(k, px(266), pz(334), true);
  streetLamp(k, px(118), pz(380), true);
  streetLamp(k, px(76), pz(398), true);
  streetLamp(k, px(244), pz(412), true);
}

// ---------------------------------------------------------------------------------------------
// Out-of-Bounds Backdrop: Pastel Colonial Havana City Blocks, Modernist Hotel Tower, Skyline
// ---------------------------------------------------------------------------------------------

function surroundings(k: MapKit): void {
  // Helper for render-only surrounding colonial shophouses/apartments outside HAVANA_OUTLINE.
  const bldg = (x0: number, z0: number, x1: number, z1: number, h: number, mat: string, roofMat = 'roof') => {
    k.aabb(x0, 0, z0, x1, h, z1, mat, { collide: false, hide: ['ny'], uv: 'raw' });
    k.aabb(x0 - 0.15, h, z0 - 0.15, x1 + 0.15, h + 0.35, z1 + 0.15, roofMat, { collide: false, hide: ['ny'] });
  };

  // North city blocks behind A2/A3/A4.
  bldg(-32, -74, -12, -59, 9.5, 'facadeCoral');
  bldg(-8, -76, 12, -58, 11.0, 'facadeYellow');
  bldg(14, -74, 34, -54, 9.0, 'facadeBlue');
  bldg(36, -64, 56, -44, 10.5, 'facadeMint');

  // East colonial blocks behind B4/C4/D4.
  bldg(43, -40, 58, -14, 9.5, 'facade');
  bldg(41, -10, 58, 14, 10.5, 'facadeCoral');
  bldg(41, 16, 56, 30, 8.5, 'facadeBlue');

  // Iconic 1950s Modernist Havana Hotel Tower in SE (D4/E4, visible in Bird's Eye View & Bare Load Screen!).
  k.aabb(28, 0, 32, 46, 22, 54, 'plasterCream', { collide: false, hide: ['ny'] });
  for (const y of [4, 7.5, 11, 14.5, 18]) k.aabb(27.2, y, 31.2, 46.8, y + 0.45, 54.8, 'stone', { collide: false });
  k.aabb(31, 22, 36, 43, 24.5, 48, 'stone', { collide: false, hide: ['ny'] });
  k.wallDecal(8.0, 2.4, 'signHotel', 27.95, 22.0, 42, -PI / 2, { uv: 'raw', seg: 1 });

  // South colonial blocks behind E2/E3.
  bldg(-28, 51, -8, 66, 9.0, 'facadeMint');
  bldg(-6, 54, 14, 70, 10.0, 'facadeYellow');
  bldg(16, 54, 34, 72, 9.5, 'facadeCoral');

  // West colonial blocks behind B1/C1 (leaving the SW Malecon ocean vista wide open!).
  bldg(-52, -46, -34, -22, 9.5, 'facadeBlue');
  bldg(-52, -20, -35, 8, 11.0, 'facade');
  bldg(-52, 10, -38, 22, 8.0, 'facadeYellow');

  // Out-of-bounds palms around the city & Malecon seafront.
  for (const [x, z] of [[-46, 50], [-36, 54], [-50, 24], [46, -2], [44, 24], [18, -50], [-22, -52]] as const) {
    palm(k, x, z, 8.5 + hash(x, z) * 2.5, 0, false);
  }

  // Distant Havana skyline ring on the horizon.
  k.backdropRing('skyline', 155, 16, 68, 28, -2, 0.2);
}

// ---------------------------------------------------------------------------------------------
// Spawns, Objectives, Hotspots, Time-of-Day Presets
// ---------------------------------------------------------------------------------------------

function spawns(): MapData['spawns'] {
  const s = (x: number, y: number, z: number, tx: number, tz: number): SpawnPoint => ({ x, y, z, yaw: yawTo(x, z, tx, tz) });
  // Team 0 (Op 40): 10 spawns across North Spawn Yard & NE Courtyard (all z <= -32, spaced > 2.5 m).
  const t0: SpawnPoint[] = [
    s(px(274), 0, pz(74), px(250), pz(220)),
    s(px(292), 0, pz(72), px(250), pz(220)),
    s(px(306), 0, pz(94), px(280), pz(220)),
    s(px(344), 0, pz(98), px(340), pz(180)),
    s(px(368), 0, pz(98), px(360), pz(180)),
    s(px(390), 0, pz(116), px(360), pz(180)),
    s(px(388), 0, pz(132), px(340), pz(180)),
    s(px(364), 0, pz(120), px(320), pz(180)),
    s(px(266), 0, pz(94), px(246), pz(220)),
    s(px(196), 0, pz(76), px(226), pz(190)),
  ];
  // Team 1 (Tropas): 10 spawns across SW Fountain Plaza & South Boulevard (all z >= +32, > 64 m from every Team 0 spawn).
  const t1: SpawnPoint[] = [
    s(px(74), 0, pz(382), px(150), pz(375)),
    s(px(74), 0, pz(412), px(150), pz(390)),
    s(px(96), 0, pz(434), px(160), pz(390)),
    s(px(122), 0, pz(432), px(180), pz(380)),
    s(px(124), 0, pz(394), px(200), pz(380)),
    s(px(124), 0, pz(368), px(200), pz(370)),
    s(px(196), 0, pz(396), px(250), pz(360)),
    s(px(228), 0, pz(396), px(256), pz(300)),
    s(px(244), 0, pz(432), px(256), pz(320)),
    s(px(312), 0, pz(406), px(270), pz(320)),
  ];
  // FFA: 18 spawns spread over every wing, courtyard, alley, and 2nd floor.
  const ffa: SpawnPoint[] = [
    s(px(236), L.floor2, pz(44), px(250), pz(248)), // North Sniper House 2F
    s(px(286), 0, pz(74), px(250), pz(200)), // North Spawn Yard
    s(px(374), 0, pz(116), px(350), pz(180)), // NE Courtyard
    s(px(292), L.floor2, pz(144), px(246), pz(200)), // NE Barracks 2F
    s(px(178), 0, pz(116), px(220), pz(140)), // NW Corner Shop
    s(px(126), 0, pz(164), px(126), pz(240)), // West Back Alley North
    s(px(184), 0, pz(236), px(246), pz(240)), // La Cantina 1F
    s(px(186), L.floor2, pz(216), px(290), pz(240)), // La Cantina 2F
    s(px(164), 0, pz(308), px(220), pz(290)), // West Courtyard
    s(px(246), 0, pz(168), px(252), pz(260)), // Main Boulevard North
    s(px(296), L.floor2, pz(208), px(246), pz(220)), // El Bolivar Annex 2F
    s(px(326), 0, pz(272), px(260), pz(272)), // Grand Hotel 1F North
    s(px(324), L.floor2, pz(294), px(250), pz(294)), // Grand Hotel 2F Gallery
    s(px(376), 0, pz(276), px(376), pz(340)), // East Alley
    s(px(216), L.floor2, pz(344), px(256), pz(280)), // SW Bank 2F
    s(px(80), 0, pz(374), px(150), pz(380)), // SW Fountain Plaza
    s(px(166), 0, pz(432), px(166), pz(380)), // South Row Shop
    s(px(274), L.floor2, pz(446), px(256), pz(260)), // South Sniper House 2F
  ];
  return { teams: [t0, t1], ffa };
}

function modeSpawns(): MapData['modeSpawns'] {
  const s = (x: number, y: number, z: number, tx: number, tz: number): SpawnPoint => ({ x, y, z, yaw: yawTo(x, z, tx, tz) });
  // S&D Attackers: North Spawn Yard (8 spawns, all > 38 m from both bomb sites).
  const attackers: SpawnPoint[] = [
    s(px(274), 0, pz(74), px(250), pz(248)),
    s(px(292), 0, pz(72), px(250), pz(248)),
    s(px(306), 0, pz(94), px(280), pz(248)),
    s(px(344), 0, pz(98), px(340), pz(248)),
    s(px(368), 0, pz(98), px(360), pz(248)),
    s(px(390), 0, pz(116), px(360), pz(248)),
    s(px(266), 0, pz(94), px(246), pz(248)),
    s(px(196), 0, pz(76), px(226), pz(248)),
  ];
  // S&D Defenders: SW Fountain Plaza & South Boulevard (8 spawns).
  const defenders: SpawnPoint[] = [
    s(px(74), 0, pz(382), px(150), pz(340)),
    s(px(74), 0, pz(412), px(150), pz(360)),
    s(px(116), 0, pz(432), px(180), pz(360)),
    s(px(124), 0, pz(388), px(200), pz(340)),
    s(px(196), 0, pz(396), px(240), pz(320)),
    s(px(228), 0, pz(396), px(256), pz(280)),
    s(px(244), 0, pz(432), px(256), pz(300)),
    s(px(312), 0, pz(406), px(312), pz(320)),
  ];
  return { sd: { attackers, defenders } };
}

function objectives(): MapData['objectives'] {
  const dom: ObjectivePoint[] = [
    { id: 'A', x: px(284), y: 0, z: pz(92), radius: 3 }, // North Spawn Courtyard
    { id: 'B', x: px(252), y: 0, z: pz(238), radius: 3 }, // Main Boulevard Center (equidistant within 15%)
    { id: 'C', x: px(132), y: 0, z: pz(392), radius: 3 }, // SW Fountain Plaza
  ];
  const sd: ObjectivePoint[] = [
    { id: 'A', x: px(176), y: 0, z: pz(272), radius: 1.6, team: 1 }, // West Courtyard by La Cantina
    { id: 'B', x: px(326), y: 0, z: pz(318), radius: 1.6, team: 1 }, // Grand Hotel "El Bolivar" South Lobby
  ];
  const hq: ObjectivePoint[] = [
    { id: 'hq1', x: px(252), y: 0, z: pz(238), radius: 3.0 }, // Main Boulevard Center
    { id: 'hq2', x: px(120), y: 0, z: pz(386), radius: 3.2 }, // SW Fountain Plaza
    { id: 'hq3', x: px(326), y: 0, z: pz(276), radius: 3.0 }, // Grand Hotel Lobby
    { id: 'hq4', x: px(182), y: 0, z: pz(228), radius: 2.8 }, // La Cantina Bar
    { id: 'hq5', x: px(374), y: 0, z: pz(138), radius: 3.0 }, // NE Courtyard
    { id: 'hq6', x: px(162), y: 0, z: pz(306), radius: 2.8 }, // West Courtyard
    { id: 'hq7', x: px(282), y: 0, z: pz(94), radius: 3.0 }, // North Barricade Yard
    { id: 'hq8', x: px(266), y: 0, z: pz(356), radius: 3.0 }, // South Boulevard Bend
  ];
  return { dom, sd, hq };
}

function hotspots(): Vec3[] {
  const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
  return [
    v(px(236), L.floor2, pz(56)), // North Sniper House 2F
    v(px(284), 0, pz(92)), // Dom A Yard
    v(px(374), 0, pz(138)), // NE Courtyard
    v(px(292), L.floor2, pz(144)), // NE Barracks 2F
    v(px(178), 0, pz(116)), // NW Shop
    v(px(126), 0, pz(196)), // West Back Alley
    v(px(184), 0, pz(228)), // La Cantina 1F
    v(px(214), L.floor2, pz(216)), // La Cantina 2F Balcony
    v(px(176), 0, pz(272)), // West Courtyard (S&D A)
    v(px(252), 0, pz(238)), // Main Boulevard Center (Dom B)
    v(px(294), L.floor2, pz(208)), // El Bolivar Annex 2F
    v(px(326), 0, pz(318)), // Grand Hotel 1F (S&D B)
    v(px(300), L.floor2, pz(276)), // Grand Hotel 2F North Balcony
    v(px(300), L.floor2, pz(312)), // Grand Hotel 2F South Balcony
    v(px(376), 0, pz(286)), // East Alley
    v(px(218), L.floor2, pz(344)), // SW Bank 2F
    v(px(126), 0, pz(392)), // SW Fountain Plaza (Dom C)
    v(px(274), L.floor2, pz(434)), // South Sniper House 2F
  ];
}

function times(): MapData['times'] {
  return [
    {
      id: 'noon',
      name: 'Havana Afternoon',
      clock: '14:30',
      sky: 'hv_skySun',
      skyRot: 0.4,
      sunDir: unitVec(0.55, 0.78, -0.32),
      sun: [1.05, 0.98, 0.86],
      amb: [0.56, 0.58, 0.62],
      fog: [0.76, 0.8, 0.82],
      fogNear: 58,
      fogFar: 210,
      unlit: [1.0, 0.98, 0.94],
      lights: { street: 0.35, interior: 0.85 },
      glow: 0.3,
    },
    {
      id: 'sunset',
      name: 'Malecon Sunset',
      clock: '18:45',
      sky: 'hv_skySunset',
      skyRot: 2.2,
      sunDir: unitVec(-0.78, 0.36, 0.51),
      sun: [1.1, 0.68, 0.44],
      amb: [0.36, 0.34, 0.42],
      fog: [0.68, 0.48, 0.44],
      fogNear: 48,
      fogFar: 185,
      unlit: [0.95, 0.84, 0.76],
      lights: { street: 1.0, interior: 1.0 },
      glow: 0.95,
    },
  ];
}

export function buildHavana(): MapData {
  const k = new MapKit();
  groundAndEdge(k);
  northEnd(k);
  westLane(k);
  eastLane(k);
  southEnd(k);
  boulevardProps(k);
  surroundings(k);
  return {
    id: 'havana',
    name: 'Havana',
    bounds: HAVANA_BOUNDS,
    materials: MATERIALS,
    brushes: k.brushes,
    decals: k.decals,
    props: k.props,
    lights: k.lights,
    spawns: spawns(),
    modeSpawns: modeSpawns(),
    objectives: objectives(),
    hotspots: hotspots(),
    times: times(),
    defaultTime: 'noon',
  };
}
