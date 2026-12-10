/**
 * Havana (recreation of Black Ops 1's Havana, `mp_cairo`: sunlit 1961 Cuban colonial street grid
 * along the Malecón; owner: maps-bo). Traced from the BO1 colour overhead (512 px, A1..E5 grid),
 * BO1 minimap, loading screen, and 24 Xbox 360 walkthrough captures; see docs/maps/havana-reference.md.
 *
 * Coordinates are written in overhead pixels and converted with `px`/`pz` (0.24 m per pixel,
 * origin at overhead pixel (244, 248)). Metres, +x east, +z south (north is up on the overhead),
 * yaw 0 faces north (-z).
 *
 *   North Sniper House  A3: two-storey coral/cream colonial house at the north head of the
 *                       boulevard with exterior west stairs and a south sniper balcony
 *   North Spawn Yard    A3/A4: Op 40 (team 0) spawn yard behind the green-and-cream Havana city
 *                       bus barricade, white panel van, Domination A, and colonnade pavilion
 *   NE Courtyard        B4: cobbled east yard with circular stone palm planter
 *   NE Barracks         B3/B4: two-storey ochre colonial building with striped awning & "VIVA FIDEL"
 *   NW Shop             A2/B2: single-storey peach corner shop framing the west alley entry
 *   Main Boulevard      A3..E3: wide north-south Cuban avenue with 1950s blue-and-white police
 *                       patrol sedan, white Bel Air, "30" sign, revolutionary mural at B, "EL BOLIVAR"
 *                       carved stone sign, Cuban fiesta bunting, Capitolio dome on the south horizon
 *   La Cantina          B2/C2: two-storey turquoise colonial bar with planked floor, dark timber
 *                       ceiling beams, pendant lamps, L-shaped bar counter, stools, bottles, red rug,
 *                       "Quimbara" radio, and east wrought-iron balcony duelling El Bolivar
 *   West Alley & Stall  B2/C2: cobbled west flank lane with covered wooden produce market stall,
 *                       striped café patio awning, and bistro tables
 *   West Courtyard      C2: raised terracotta patio (y = 0.45) with carved stone balustrade, palm
 *                       planter, exterior concrete staircase up to La Cantina 2F, "VIVE" star skyline
 *   El Bolivar Annex    B3/C3: sky-blue two-storey building with wrought-iron balcony & bold signage
 *   Grand Hotel         C4/D4: iconic two-storey cream/yellow "EL BOLIVAR" hotel with columned 1F
 *                       lobby & sofa, twin stairs, patterned-tile 2F lounge & red loveseat, twin west
 *                       balconies, and "HABANA" rooftop truss sign
 *   East Alley & Curve  C4/D4: cobbled east alley and curved white modernist "REVOLUCION" tower
 *   SW Café & Oriente   D2/D3: colonial café + two-storey "ORIENTE" Theater/Bank with vertical blade
 *                       marquee, deep covered sidewalk canopy, checkered 1F tiles, AA gun & dumpster
 *   Fountain Plaza      D1/E1: lower coastal terrace (y = -0.8) reached by wide cobbled ramps, with
 *                       steppable 4-step octagonal stone fountain & flagpole, arched colonial
 *                       colonnades, Malecón coastal archway & domed gazebo tower over the Caribbean
 *   South Sniper House  E3: two-storey mint-green colonial house countering the North Sniper House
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
  /** Lower SW Fountain Plaza coastal terrace (connected by smooth cobbled ramps to ground = 0). */
  plaza: -0.8,
  /** Main street and boulevard level. */
  ground: 0,
  /** Raised terracotta courtyard patio in West Courtyard (C2). */
  patio: 0.45,
  /** Second-floor walking height (sniper houses, Cantina, El Bolivar Annex, Grand Hotel, Oriente/Bank). */
  floor2: 3.4,
  /** Single-storey colonial eave height. */
  roof1: 3.8,
  /** Two-storey colonial eave height. */
  roof2: 7.0,
  /** Courtyard planter stone rim (jumpable both ways). */
  fountainRim: 0.65,
} as const;
const L = HAVANA_LEVELS;
/** Standard colonial masonry wall thickness. */
const T = 0.35;

export const HAVANA_BOUNDS = { min: { x: -50, y: -3, z: -58 }, max: { x: 42, y: 32, z: 56 } };

/**
 * Playable outline in 512 px BO1 overhead coordinates, clockwise (north up).
 * Rectilinear along urban building facades, angled along the Malecón Fountain Plaza (SW).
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
  // South Colonial Row & Malecón Fountain Plaza (E3 -> E2 -> E1 -> D1)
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
  terracotta: { texture: 'hv_terracotta', uvMul: [1 / 2.0, 1 / 2.0] },
  checker: { texture: 'hv_checker', uvMul: [1 / 2.2, 1 / 2.2] },
  patternTile: { texture: 'hv_patternTile', uvMul: [1 / 2.2, 1 / 2.2] },
  rug: { texture: 'hv_rug' },
  // Cuban colonial pastel plasters & masonry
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
  stoneLight: { texture: 'bo_concrete', tint: 0xdfd7c4, uvMul: [1 / 2.5, 1 / 2.5] },
  stoneDark: { texture: 'bo_concrete', tint: 0x989082, uvMul: [1 / 2.5, 1 / 2.5] },
  // Roofs, timber, furniture, balconies, awnings
  roof: { texture: 'hn_roof', tint: 0xd4845e, uvMul: [1 / 2.4, 1 / 2.4] },
  roofFlat: { texture: 'bo_concrete', tint: 0xbcb4a4, uvMul: [1 / 3, 1 / 3] },
  ceiling: { texture: 'bo_planks', tint: 0xa08a72, uvMul: [1 / 2.4, 1 / 2.4] },
  planks: { texture: 'bo_planks', tint: 0xb49674, uvMul: [1 / 2.4, 1 / 2.4] },
  wood: { texture: 'bo_wood', uvMul: [1 / 1.2, 1 / 1.2] },
  woodDark: { texture: 'bo_wood', tint: 0x5c422c, uvMul: [1 / 1.2, 1 / 1.2] },
  redVelvet: { texture: 'bo_sandbag', tint: 0x8e2c2a, uvMul: [1 / 1.2, 1 / 1.2] },
  sofaCream: { texture: 'bo_sandbag', tint: 0xe6dec8, uvMul: [1 / 1.2, 1 / 1.2] },
  stairs: { texture: 'rust_stairs', tint: 0xb8a288, uvMul: [1 / 1.2, 1 / 1.2] },
  balcony: { texture: 'hv_balcony', side: 'double', uvMul: [1 / 1.4, 1 / 1.0] },
  awning: { texture: 'hv_awning', uvMul: [1 / 1.6, 1 / 1.6] },
  shutter: { texture: 'shutter', tint: 0x4c7a72, uvMul: [1 / 1.4, 1 / 1.4] },
  // Vintage 1950s vehicles & street props
  carWhite: { texture: 'bo_carpaint', tint: 0xebe6d6 },
  carTurq: { texture: 'bo_carpaint', tint: 0x58b8b4 },
  carCoral: { texture: 'bo_carpaint', tint: 0xe0786c },
  carBlue: { texture: 'bo_carpaint', tint: 0x6a9ec8 },
  carPolice: { texture: 'bo_carpaint', tint: 0x2f537e },
  policeDoor: { texture: 'hv_police', side: 'double' },
  beaconRed: { texture: 'lamp', tint: 0xd6362c, emissive: 0.9 },
  busCream: { texture: 'bo_carpaint', tint: 0xdfd4b4 },
  busGreen: { texture: 'bo_carpaint', tint: 0x4b6352 },
  truckOlive: { texture: 'bo_carpaint', tint: 0x5b6848 },
  truckTarp: { texture: 'bo_sandbag', tint: 0x7e8268, uvMul: [1 / 1.8, 1 / 1.2] },
  glass: { texture: 'bo_glass', tint: 0xaac4d0, emissive: 0.12 },
  steel: { texture: 'steel', tint: 0x8a8c90 },
  steelLight: { texture: 'steel', tint: 0xd6d8dc },
  steelRust: { texture: 'steel', tint: 0x5c463a },
  rubber: { texture: 'rubber', uvMul: [1 / 0.4, 1 / 0.4] },
  sandbag: { texture: 'bo_sandbag', tint: 0xcab898, uvMul: [1 / 1.6, 1 / 0.9] },
  crate: { texture: 'crate', uvMul: [1 / 1.2, 1 / 1.2] },
  produce: { texture: 'hv_produce' },
  barrel: { texture: 'barrel', tint: 0x5a7054, uvMul: [2, 1] },
  barrelRed: { texture: 'barrel', tint: 0xb04236, uvMul: [2, 1] },
  // Foliage, water, facades, signs, murals, lights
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
  colonnade: { texture: 'hv_colonnade' },
  modernist: { texture: 'hv_modernist' },
  window: { texture: 'hv_window' },
  signBolivar: { texture: 'hv_sign', emissive: 0.1 },
  signBolivarBig: { texture: 'hv_signBolivarBig', emissive: 0.12 },
  signCantina: { texture: 'hv_signCantina', emissive: 0.15 },
  signOriente: { texture: 'hv_signOriente', side: 'double', emissive: 0.16 },
  signHabana: { texture: 'hv_signHabana', side: 'double', emissive: 0.12 },
  signVive: { texture: 'hv_signVive', side: 'double', emissive: 0.14 },
  signSpeed30: { texture: 'hv_signSpeed30', side: 'double' },
  signHotel: { texture: 'hv_signHotel', emissive: 0.2 },
  mural: { texture: 'hv_mural', side: 'double' },
  graffiti: { texture: 'hv_graffiti', side: 'double' },
  graffitiRev: { texture: 'hv_graffitiRev', side: 'double' },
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

/** Wrought-iron balcony railing (double-sided visual card + optional waist player clip). */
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
  if (openSide === 'n' || openSide === 's') {
    for (const x of [x0 + 0.4, (x0 + x1) / 2, x1 - 0.4]) k.trim(0.18, 0.45, 0.3, 'stoneDark', x, y - 0.7, openSide === 's' ? z0 + 0.2 : z1 - 0.2);
  } else {
    for (const z of [z0 + 0.4, (z0 + z1) / 2, z1 - 0.4]) k.trim(0.3, 0.45, 0.18, 'stoneDark', openSide === 'w' ? x1 - 0.2 : x0 + 0.2, y - 0.7, z);
  }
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

/** Classic 1950s Cuban two-tone sedan (or blue-and-white Policia Nacional patrol car). */
function vintageCar(k: MapKit, cx: number, cz: number, axis: 'x' | 'z', bodyMat: string, police = false): void {
  const len = 4.6;
  const wid = 1.85;
  const w = axis === 'x' ? len : wid;
  const d = axis === 'x' ? wid : len;
  k.box(w, 0.72, d, bodyMat, cx, 0.24, cz);
  const cw = axis === 'x' ? 2.2 : wid - 0.16;
  const cd = axis === 'x' ? wid - 0.16 : 2.2;
  k.box(cw, 0.56, cd, 'glass', cx, 0.96, cz, { faceMats: { py: 'carWhite' } });
  if (police) {
    k.trim(0.24, 0.2, 0.24, 'beaconRed', cx, 1.52, cz);
    if (axis === 'z') {
      k.wallDecal(1.8, 0.42, 'policeDoor', cx - wid / 2 - 0.02, 0.38, cz, -PI / 2, { uv: 'raw', seg: 1 });
      k.wallDecal(1.8, 0.42, 'policeDoor', cx + wid / 2 + 0.02, 0.38, cz, PI / 2, { uv: 'raw', seg: 1 });
    } else {
      k.wallDecal(1.8, 0.42, 'policeDoor', cx, 0.38, cz - wid / 2 - 0.02, PI, { uv: 'raw', seg: 1 });
      k.wallDecal(1.8, 0.42, 'policeDoor', cx, 0.38, cz + wid / 2 + 0.02, 0, { uv: 'raw', seg: 1 });
    }
  }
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

/** 1950s Cuban white panel van (step_76_shot_3 near the north bus approach). */
function panelVan(k: MapKit, cx: number, cz: number, axis: 'x' | 'z'): void {
  const len = 4.5;
  const wid = 1.9;
  const w = axis === 'x' ? len : wid;
  const d = axis === 'x' ? wid : len;
  k.box(w, 0.85, d, 'carWhite', cx, 0.28, cz);
  const uw = axis === 'x' ? 3.5 : wid - 0.12;
  const ud = axis === 'x' ? wid - 0.12 : 3.5;
  k.box(uw, 0.85, ud, 'carWhite', cx, 1.13, cz, {
    faceMats: axis === 'x' ? { px: 'glass', nx: 'glass' } : { pz: 'glass', nz: 'glass' },
  });
  k.trim(axis === 'x' ? 2.6 : 1.45, 0.1, axis === 'x' ? 1.45 : 2.6, 'steel', cx, 1.98, cz);
  if (axis === 'x') {
    for (const dx of [-1.4, 1.4]) for (const dz of [-wid / 2 + 0.08, wid / 2 - 0.08]) k.trim(0.56, 0.48, 0.22, 'rubber', cx + dx, 0, cz + dz);
  } else {
    for (const dz of [-1.4, 1.4]) for (const dx of [-wid / 2 + 0.08, wid / 2 - 0.08]) k.trim(0.22, 0.48, 0.56, 'rubber', cx + dx, 0, cz + dz);
  }
}

/** Colonial street lantern post (warm glow in both noon and sunset). */
function streetLamp(k: MapKit, x: number, z: number, withLight = true, y0 = 0): void {
  k.trim(0.14, 4.4, 0.14, 'steel', x, y0, z);
  k.trim(0.36, 0.4, 0.36, 'lamp', x, y0 + 4.4, z);
  k.trim(0.46, 0.12, 0.46, 'steel', x, y0 + 4.8, z);
  if (withLight) {
    k.light(x, y0 + 4.3, z, [1.25, 1.05, 0.78], 12, 'street');
    k.glow(x, y0 + 4.6, z, [1.0, 0.85, 0.6], 1.3, 'street');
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

/** Circular courtyard stone planter (solid jumpable top at y0 + 0.65 m, zero trap interior). */
function planter(k: MapKit, cx: number, cz: number, r = 1.55, y0 = 0): void {
  k.cyl(r, L.fountainRim, 10, 'stone', cx, y0 + L.fountainRim / 2, cz, { collide: false });
  const s = r * 1.48;
  k.box(s, L.fountainRim, s, 'stone', cx, y0, cz, { noRender: true });
  k.cyl(r - 0.22, 0.06, 10, 'foliage', cx, y0 + L.fountainRim + 0.03, cz, { collide: false });
  palm(k, cx, cz, 7.2, y0 + L.fountainRim, false);
}

// ---------------------------------------------------------------------------------------------
// Ground, Stepped SW Coastal Terrace, Malecón Sea, Perimeter Clips
// ---------------------------------------------------------------------------------------------

function groundAndEdge(k: MapKit): void {
  const b = HAVANA_BOUNDS;
  const xPlaza = px(130); // -27.36 (SW Cafe west edge)
  const xRampE = px(143); // -24.24 (3.12 m gentle cobbled ramp into SW Fountain Plaza)
  const zRampN = pz(338); // 21.60
  const zPlazaN = pz(350); // 24.48 (2.88 m gentle cobbled ramp down from West Courtyard)
  const zCafeS = pz(354); // 25.44 (SW Cafe south wall sits flush on y = 0)

  // Non-overlapping ground partition: zero z-fighting, smooth ramps connecting SW Fountain Plaza (y = -0.8) to streets (y = 0).
  k.aabb(-220, -2.5, -220, 220, 0, 18, 'cobble', { hide: ['ny'] });
  k.aabb(-220, -2.5, 18, -54, -1.8, 220, 'sea', { hide: ['ny'], collide: false });
  // West strip north of Fountain Plaza ramp (West Courtyard -> SW Cafe west alley).
  k.aabb(-54, -2.5, 18, xPlaza, 0, zRampN, 'cobble', { hide: ['ny'] });
  // North cobbled ramp descending south into SW Fountain Plaza (y = 0 -> -0.8).
  k.aabb(-54, -2.5, zRampN, xPlaza, L.plaza, zPlazaN, 'cobble', { hide: ['ny', 'py'] });
  k.ramp(-54, L.plaza, zRampN, xPlaza, 0, zPlazaN, '-z', 'cobble', { hide: ['ny'] });
  // Lower SW Fountain Plaza coastal terrace (y = -0.8).
  k.aabb(-54, -2.5, zPlazaN, xPlaza, L.plaza, 220, 'cobble', { hide: ['ny'] });
  // Main streets & buildings east of xPlaza, north of SW Cafe south edge.
  k.aabb(xPlaza, -2.5, 18, 220, 0, zCafeS, 'cobble', { hide: ['ny'] });
  // Wide east cobbled ramp ascending east out of SW Fountain Plaza toward Oriente Theater & South Boulevard.
  k.aabb(xPlaza, -2.5, zCafeS, xRampE, L.plaza, 220, 'cobble', { hide: ['ny', 'py'] });
  k.ramp(xPlaza, L.plaza, zCafeS, xRampE, 0, 220, '+x', 'cobble', { hide: ['ny'] });
  // South Boulevard, South Colonial Row & SE Sniper House ground slab (y = 0).
  k.aabb(xRampE, -2.5, zCafeS, 220, 0, 220, 'cobble', { hide: ['ny'] });

  // Malecón seafront balustrade wall outside the SW plaza (split cleanly at zPlazaN to match elevation).
  k.aabb(-54.6, L.plaza, zPlazaN, -53.8, L.plaza + 1.1, 140, 'stone', { collide: false });
  k.aabb(-54.6, 0, 18, -53.8, 1.1, zRampN, 'stone', { collide: false });
  k.aabb(-140, 0, 17.4, -54, 1.1, 18.2, 'stone', { collide: false });

  // Main Boulevard asphalt roadway (non-overlapping decals at y = 0.012).
  k.flatDecal(11.0, 26.0, 'asphalt', px(236), 0.012, pz(128), { seg: 4 });
  k.flatDecal(12.2, 34.0, 'asphalt', px(248), 0.012, pz(248), { seg: 5 });
  k.flatDecal(12.6, 22.0, 'asphalt', px(274), 0.012, pz(362), { seg: 4 });
  // SW Plaza road asphalt strip east of the ramp (x >= px(144)).
  k.flatDecal(22.0, 8.8, 'asphalt', px(194), 0.012, pz(388), { seg: 4 });
  // SW Fountain Plaza flagstone pavement on the lower terrace (y = -0.8 + 0.012, strictly inside x < xPlaza, z > zPlazaN).
  k.flatDecal(14.8, 18.4, 'tilePlaza', px(96), L.plaza + 0.012, pz(400), { seg: 4 });
  // NE Courtyard flagstone patch.
  k.flatDecal(13.5, 18.0, 'tilePlaza', px(376), 0.012, pz(146), { seg: 3 });

  // Perimeter clips: rasterize every cell outside HAVANA_OUTLINE + outer bounds box.
  const out = (x: number, z: number) => !insideOutline(x, z);
  for (const r of raster(b.min.x, b.min.z, b.max.x, b.max.z, 0.5, out)) k.clip(r.x0, b.min.y, r.z0, r.x1, 18, r.z1, 'perimeter');
  k.perimeter(b, 18, 0.5);
}

// ---------------------------------------------------------------------------------------------
// North: North Sniper House (A3), North Spawn Yard & Green-and-Cream Bus (A3/A4), NE Barracks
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
  k.aabb(sx0 + T, L.floor2 - 0.25, sz0 + T, sx1 - T, L.floor2, sz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  // South sniper balcony cantilevered over the north street mouth (step_10_shot_8).
  balconyDeck(k, sx0 + 0.6, sz1, sx1 - 0.6, sz1 + 1.9, L.floor2, 's', true);
  // Exterior west staircase (x 206..216): climbs north from y=60 to y=38, landing y=28..38.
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

  // North Barricade Bus (A3/B3): authentic BO1 green-and-cream Havana city bus (step_10_shot_8 & step_76_shot_3).
  const bx = px(240);
  const bz = pz(108);
  k.box(2.3, 1.25, 7.6, 'busGreen', bx, 0.3, bz);
  k.box(2.3, 1.2, 7.6, 'busCream', bx, 1.55, bz, { faceMats: { px: 'glass', nx: 'glass', pz: 'glass', nz: 'glass' } });
  k.trim(2.36, 0.16, 7.66, 'busGreen', bx, 2.75, bz);
  for (const dz of [-2.4, 2.4]) for (const dx of [-1.05, 1.05]) k.trim(0.24, 0.55, 0.65, 'rubber', bx + dx, 0, bz + dz);

  // Sandbag cover, crates & 1950s white panel van (step_76_shot_3) near North Spawn Yard.
  k.box(3.2, 0.95, 0.65, 'sandbag', px(282), 0, pz(82));
  crate(k, px(302), pz(72), 1.15);
  panelVan(k, px(326), pz(102), 'x');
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
    w: null,
    e: [door(pz(115), 2.0, 2.5), win(nwz0 + 1.0, nwz0 + 2.4)],
    inner: 'plasterInner',
    floor: 'tileWarm',
    roof: 'roof',
  });
  k.wall('z', nwz0 + T, nwz1 - T, nwx0 + T / 2, 0, L.roof1, T, 'plasterPeach', [], { faceMats: { px: 'plasterInner' } });
  awning(k, nwx1, nwz0 + 1.4, nwx1 + 1.4, nwz1 - 1.4);
  roomLamp(k, px(179), pz(115), L.roof1, 8);

  // NE Barracks (B3/B4): two-storey ochre colonial building + single-storey east annex.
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
    roof: 'roof',
  });
  k.aabb(bx0 + T, L.floor2 - 0.25, bz0 + T, px(312), L.floor2, bz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(px(312), L.floor2 - 0.25, bz0 + T, bx1 - T, L.floor2, pz(124), 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(px(312), L.floor2 - 0.25, pz(150), bx1 - T, L.floor2, bz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.stairs(px(314), 0, pz(124), bx1 - T - 0.1, L.floor2, pz(150), '+z', 'stairs', 12);
  // Striped awning visible from North Sniper House balcony (step_10_shot_8) + "VIVA FIDEL" graffiti.
  awning(k, bx0 - 1.5, pz(132), bx0, pz(152), 2.85);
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
    roof: 'roof',
  });
}

// ---------------------------------------------------------------------------------------------
// West Lane: La Cantina Bar (B2/C2), Produce Market Stall, Raised Terracotta Courtyard Patio
// ---------------------------------------------------------------------------------------------

function westLane(k: MapKit): void {
  // La Cantina North Wing (B2): single-storey coral wing (x 138..194, y 152..194).
  const nx0 = px(138);
  const nx1 = px(194);
  const nz0 = pz(152);
  const nz1 = pz(194);
  room(k, nx0, nz0, nx1, nz1, L.roof1, 'plasterCoral', {
    n: [door(px(166), 2.2, 2.5), win(nx0 + 1.2, nx0 + 3.0)],
    s: [door(px(176), 2.4, 2.5)],
    w: [door(pz(173), 2.0, 2.5)],
    e: [door(pz(173), 2.0, 2.5), win(nz0 + 1.2, nz0 + 2.8)],
    inner: 'plasterInner',
    floor: 'tileWarm',
    roof: 'roof',
  });

  // Main Two-Storey La Cantina ("Quimbara" Bar) (C2): x 156..210, y 194..262.
  const cx0 = px(156);
  const cx1 = px(210);
  const cz0 = pz(194);
  const cz1 = pz(262);
  room(k, cx0, cz0, cx1, cz1, L.roof2, 'plasterTurq', {
    n: null,
    s: [
      door(px(184), 2.2, 2.5),
      win(cx0 + 1.4, cx0 + 3.4, L.floor2 + 0.95, L.floor2 + 2.4),
      win(cx1 - 3.4, cx1 - 1.4, L.floor2 + 0.95, L.floor2 + 2.4),
    ],
    w: [
      door(pz(216), 2.2, 2.5),
      win(cz1 - 4.4, cz1 - 2.0, 1.0, 2.3),
      win(cz0 + 2.0, cz0 + 4.8, L.floor2 + 0.95, L.floor2 + 2.4),
      // Upper doorway served by the exterior West Courtyard concrete staircase (step_10_shot_7).
      door(pz(257), 2.0, 2.5, L.floor2),
    ],
    e: [
      door(pz(228), 2.4, 2.5),
      win(cz0 + 1.6, cz0 + 4.2, 1.0, 2.3),
      win(cz1 - 4.2, cz1 - 1.6, 1.0, 2.3),
      door(pz(216), 2.2, 2.5, L.floor2),
      win(cz1 - 5.2, cz1 - 2.2, L.floor2 + 0.95, L.floor2 + 2.4),
    ],
    inner: 'plasterInner',
    floor: 'planks', // Authentic planked wooden bar floor (step_10_shot_6).
    roof: 'roof',
  });
  k.wall('x', cx0, nx1, cz0 + T / 2, L.roof1 + 0.3, L.roof2 - L.roof1 - 0.3, T, 'plasterTurq', [win(cx0 + 2.0, cx0 + 5.0, 0.5, 2.0)], { faceMats: { pz: 'plasterInner' } });
  k.wall('x', nx1, cx1, cz0 + T / 2, 0, L.roof2, T, 'plasterTurq', [win(nx1 + 0.8, cx1 - 0.8, L.floor2 + 0.95, L.floor2 + 2.4)], { faceMats: { pz: 'plasterInner' } });

  // Cantina 2nd floor slab with interior stairwell in SW corner (x 158..168, y 226..252).
  k.aabb(px(168), L.floor2 - 0.25, cz0 + T, cx1 - T, L.floor2, cz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(cx0 + T, L.floor2 - 0.25, cz0 + T, px(168), L.floor2, pz(226), 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(cx0 + T, L.floor2 - 0.25, pz(252), px(168), L.floor2, cz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.stairs(cx0 + T + 0.1, 0, pz(226), px(168), L.floor2, pz(252), '-z', 'stairs', 12);

  // Authentic BO1 La Cantina 1F bar interior (step_10_shot_6 & step_46_shot_3):
  // Exposed dark timber ceiling beams crisscrossing below the 2F floor slab.
  for (const bz of [pz(206), pz(228), pz(250)]) k.trim(cx1 - cx0 - 2 * T, 0.2, 0.24, 'woodDark', (cx0 + cx1) / 2, L.floor2 - 0.45, bz);
  for (const bx of [px(176), px(194)]) k.trim(0.24, 0.2, cz1 - cz0 - 2 * T, 'woodDark', bx, L.floor2 - 0.45, (cz0 + cz1) / 2);
  // Hanging warm pendant lamps suspended from timber beams.
  for (const [lx, lz] of [[px(176), pz(216)], [px(196), pz(212)]] as const) {
    k.trim(0.04, 0.55, 0.04, 'steel', lx, L.floor2 - 0.85, lz);
    k.trim(0.36, 0.16, 0.36, 'lamp', lx, L.floor2 - 0.96, lz);
  }
  // Long L-shaped dark wooden bar counter with top overhang, Quimbara radio, bottles & bar stools.
  k.box(0.85, 1.0, 4.8, 'woodDark', px(198), 0, pz(212), { faceMats: { py: 'wood' } });
  k.box(1.9, 1.0, 0.8, 'woodDark', px(193), 0, pz(202), { faceMats: { py: 'wood' } });
  k.trim(0.45, 0.3, 0.28, 'steel', px(198), 1.0, pz(207)); // Quimbara radio
  for (const bz of [pz(210), pz(213), pz(216), pz(219)]) k.cyl(0.06, 0.28, 6, 'glass', px(198), 1.14, bz, { collide: false });
  for (const sz of [pz(207), pz(212), pz(217), pz(221)]) k.cyl(0.2, 0.72, 6, 'woodDark', px(194.2), 0.36, sz, { collide: false });
  // Deep crimson woven bar area rug on planked floor.
  k.flatDecal(3.8, 5.0, 'rug', px(185), 0.024, pz(216), { uv: 'raw', seg: 1 });

  // Cantina East Wrought-Iron Balcony overhanging Main Boulevard + "LA CANTINA" sign.
  balconyDeck(k, cx1, pz(198), cx1 + 2.0, pz(234), L.floor2, 'e', true);
  k.wallDecal(3.4, 1.0, 'signCantina', cx1 + 0.02, 2.75, pz(228), PI / 2, { uv: 'raw', seg: 1 });
  roomLamp(k, px(184), pz(228), L.floor2 - 0.25, 10);
  roomLamp(k, px(188), pz(224), L.roof2, 10);

  // West Back Alley: Covered Wooden Produce Market Stall (step_12_shot_2) & Cafe Patio.
  const msX = px(116.5);
  const msZ = pz(158);
  k.box(1.5, 0.92, 4.0, 'wood', msX, 0, msZ);
  k.flatDecal(1.36, 3.8, 'produce', msX, 0.935, msZ, { uv: 'raw', seg: 1 });
  k.trim(1.9, 0.14, 4.3, 'woodDark', msX + 0.15, 2.75, msZ);
  for (const dx of [-0.65, 0.65]) for (const dz of [-1.85, 1.85]) k.trim(0.1, 1.85, 0.1, 'woodDark', msX + dx, 0.92, msZ + dz);

  awning(k, px(114), pz(238), px(142), pz(270), 3.0);
  for (const [tx, tz] of [[126, 248], [126, 264]] as const) {
    k.cyl(0.45, 0.85, 8, 'wood', px(tx), 0.425, pz(tz));
  }
  crate(k, px(120), pz(192), 1.1);

  // Exterior Concrete Staircase climbing from West Courtyard up to La Cantina 2F (step_10_shot_7).
  // Runs west along La Cantina's south wall (x = px(156)..px(178), z = pz(262)..pz(270)), clear of the 1F door at px(184).
  k.stairs(cx0, 0, cz1, px(178), L.floor2, pz(270), '-x', 'stone', 12);
  // 2F exterior concrete landing serving La Cantina's 2F west doorway (pz(257)), open 3.15 m clearance below.
  k.aabb(px(149), L.floor2 - 0.25, pz(253), cx0, L.floor2, pz(270), 'stone', { faceMats: { py: 'tile' } });
  balconyRail(k, px(149) + 0.04, pz(253), px(149) + 0.04, pz(270), L.floor2, 0.95, true);
  balconyRail(k, px(149), pz(270) - 0.04, cx0, pz(270) - 0.04, L.floor2, 0.95, true);
  balconyRail(k, px(149), pz(253) + 0.04, cx0, pz(253) + 0.04, L.floor2, 0.95, true);

  // West Courtyard Raised Terracotta Patio (y = 0.45) with carved balustrade & palm planter (step_10_shot_7).
  const ptX0 = px(150);
  const ptX1 = px(190);
  const ptZ0 = pz(280);
  const ptZ1 = pz(314);
  k.aabb(ptX0, 0, ptZ0, ptX1, L.patio, ptZ1, 'stone', { faceMats: { py: 'terracotta' }, hide: ['ny'] });
  // Wide 3-step terracotta entry stairs on N, S & E sides (smoothly walkable from every lane).
  k.stairs(px(164), 0, pz(276), px(184), L.patio, ptZ0, '+z', 'terracotta', 3);
  k.stairs(px(154), 0, ptZ1, px(174), L.patio, pz(318), '-z', 'terracotta', 3);
  k.stairs(ptX1, 0, pz(285), px(194), L.patio, pz(297), '-x', 'terracotta', 3);
  // Carved colonial stone balustrade along NW patio edge (step_10_shot_7 foreground).
  k.aabb(ptX0, L.patio, ptZ0, px(162), L.patio + 0.78, ptZ0 + 0.42, 'stoneLight');
  k.trim(3.0, 0.14, 0.56, 'stone', (ptX0 + px(162)) / 2, L.patio + 0.78, ptZ0 + 0.21);
  // Courtyard circular palm planter resting cleanly on the raised terracotta patio.
  planter(k, px(178), pz(300), 1.35, L.patio);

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
    roof: 'roof',
  });
  awning(k, gx1, gz0 + 1.0, gx1 + 1.4, gz1 - 1.0);
  roomLamp(k, px(218), pz(289), L.roof1, 7);
}

// ---------------------------------------------------------------------------------------------
// East Lane: El Bolivar Annex (B3/C3), Revolutionary Mural, Grand Hotel "El Bolivar" (C4/D4)
// ---------------------------------------------------------------------------------------------

function eastLane(k: MapKit): void {
  // El Bolivar Annex — iconic Sky-Blue Two-Storey Colonial Building (x 278..318, y 190..226).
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
    roof: 'roof',
  });
  k.aabb(ex0 + T, L.floor2 - 0.25, ez0 + T, px(307), L.floor2, ez1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.stairs(px(307), 0, pz(196), ex1 - T - 0.1, L.floor2, pz(220), '-z', 'stairs', 12);
  k.aabb(px(307), L.floor2 - 0.25, ez0 + T, ex1 - T, L.floor2, pz(196), 'planks', { faceMats: { ny: 'ceiling' } });
  balconyDeck(k, ex0 - 1.6, ez0 + 0.8, ex0, ez1 - 0.8, L.floor2, 'w', true);
  // Bold "EL BOLIVAR" facade signage (step_12_shot_1) & bearded revolutionary mural facing B.
  k.wallDecal(4.0, 0.95, 'signBolivarBig', ex0 - 0.02, 2.72, pz(208), -PI / 2, { uv: 'raw', seg: 1 });
  k.wallDecal(2.8, 2.1, 'mural', px(286), 0.55, ez1 + 0.02, 0, { uv: 'raw', seg: 1 });
  roomLamp(k, px(295), pz(208), L.floor2 - 0.25, 8);
  roomLamp(k, px(295), pz(208), L.roof2, 8);

  // Carved Stone "EL BOLIVAR" Street Sign (loading-screen landmark) on east sidewalk.
  const sgnX = px(270);
  const sgnZ = pz(222);
  k.box(0.55, 0.55, 3.6, 'stone', sgnX, 0, sgnZ);
  k.box(0.45, 1.35, 3.4, 'stoneDark', sgnX, 0.55, sgnZ);
  k.wallDecal(3.2, 1.15, 'signBolivar', sgnX - 0.245, 0.65, sgnZ, -PI / 2, { uv: 'raw', seg: 1 });

  // Grand Hotel ("El Bolivar" / Hotel de La Habana) (C4/D4): x 304..364, y 242..346.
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
  // Iconic bearded revolutionary wall mural right at Domination B vista (step_10_shot_4 & step_12_shot_3).
  k.wallDecal(3.4, 2.35, 'mural', hx0 - 0.02, 0.55, pz(252), -PI / 2, { uv: 'raw', seg: 1 });
  // Bold "EL BOLIVAR" marquee on Grand Hotel west boulevard facade above entrance awning.
  k.wallDecal(5.4, 1.25, 'signBolivarBig', hx0 - 0.02, 3.05, pz(294), -PI / 2, { uv: 'raw', seg: 1 });

  // El Bolivar 1F Lobby interior (step_10_shot_4): partition, columns, cream lobby sofa, reception desk & ceiling fan.
  k.wall('x', hx0 + T, hx1 - T, pz(294), 0, L.floor2 - 0.25, 0.3, 'plasterCream', [door(px(326), 3.4, 2.8), door(px(350), 2.2, 2.6)]);
  k.box(3.4, 1.05, 0.85, 'wood', px(326), 0, pz(260));
  k.box(2.5, 0.82, 0.9, 'sofaCream', px(340), 0, pz(248));
  k.box(0.55, L.floor2 - 0.25, 0.55, 'plasterCream', px(316), 0, pz(278));
  k.box(0.55, L.floor2 - 0.25, 0.55, 'plasterCream', px(316), 0, pz(308));
  k.trim(1.8, 0.06, 0.18, 'woodDark', px(326), L.floor2 - 0.48, pz(276));
  k.trim(0.18, 0.06, 1.8, 'woodDark', px(326), L.floor2 - 0.48, pz(276));

  // El Bolivar 2F Patterned-Tile Lounge (step_10_shot_5) with twin interior staircases & red velvet loveseat!
  const stX = px(352);
  k.aabb(hx0 + T, L.floor2 - 0.25, hz0 + T, stX, L.floor2, hz1 - T, 'planks', { faceMats: { py: 'patternTile', ny: 'ceiling' } });
  k.aabb(stX, L.floor2 - 0.25, hz0 + T, hx1 - T, L.floor2, pz(248), 'planks', { faceMats: { py: 'patternTile', ny: 'ceiling' } });
  k.aabb(stX, L.floor2 - 0.25, pz(272), hx1 - T, L.floor2, pz(316), 'planks', { faceMats: { py: 'patternTile', ny: 'ceiling' } });
  k.aabb(stX, L.floor2 - 0.25, pz(340), hx1 - T, L.floor2, hz1 - T, 'planks', { faceMats: { py: 'patternTile', ny: 'ceiling' } });
  k.stairs(stX, 0, pz(248), hx1 - T - 0.1, L.floor2, pz(272), '+z', 'stairs', 12);
  k.stairs(stX, 0, pz(316), hx1 - T - 0.1, L.floor2, pz(340), '-z', 'stairs', 12);
  // Grand Hotel 2F lounge furniture: crimson velvet loveseat & dark colonial armoire (step_10_shot_5 & step_12_shot_1).
  k.box(0.9, 0.88, 1.9, 'redVelvet', px(344), L.floor2, pz(294));
  k.box(0.65, 1.85, 1.4, 'woodDark', px(311), L.floor2, pz(250));
  // Stairwell banister rails along upper stair openings.
  balconyRail(k, stX - 0.04, pz(248), stX - 0.04, pz(270), L.floor2, 0.9, true);
  balconyRail(k, stX - 0.04, pz(318), stX - 0.04, pz(340), L.floor2, 0.9, true);

  // Twin Cantilevered West Balconies + ground-floor awning.
  balconyDeck(k, hx0 - 2.1, pz(266), hx0, pz(288), L.floor2, 'w', true);
  balconyDeck(k, hx0 - 2.1, pz(302), hx0, pz(324), L.floor2, 'w', true);
  awning(k, hx0 - 1.6, pz(286), hx0, pz(302), 2.85);

  // Roof parapet & iconic open-truss "HABANA" rooftop skyline sign (step_10_shot_1)!
  k.trim(hx1 - hx0 + 0.3, 0.55, 0.3, 'stoneLight', (hx0 + hx1) / 2, L.roof2 + 0.3, hz0);
  k.trim(hx1 - hx0 + 0.3, 0.55, 0.3, 'stoneLight', (hx0 + hx1) / 2, L.roof2 + 0.3, hz1);
  k.trim(0.3, 0.55, hz1 - hz0, 'stoneLight', hx0, L.roof2 + 0.3, (hz0 + hz1) / 2);
  k.wallDecal(9.2, 2.7, 'signHabana', px(334), L.roof2 + 0.55, hz1 - 1.0, 0, { uv: 'raw', seg: 1 });
  k.trim(0.16, 2.8, 0.16, 'steel', px(318), L.roof2 + 0.3, hz1 - 1.0);
  k.trim(0.16, 2.8, 0.16, 'steel', px(350), L.roof2 + 0.3, hz1 - 1.0);

  roomLamp(k, px(326), pz(268), L.floor2 - 0.25, 11);
  roomLamp(k, px(326), pz(320), L.floor2 - 0.25, 11);
  roomLamp(k, px(326), pz(274), L.roof2, 11);
  roomLamp(k, px(326), pz(316), L.roof2, 11);

  // East Alley cover props.
  crate(k, px(375), pz(248), 1.1);
  crate(k, px(375), pz(314), 1.1);
}

// ---------------------------------------------------------------------------------------------
// South: SW Café & Oriente Theater/Bank (D2/D3), 4-Step Fountain Plaza (D1/E1), South Sniper
// ---------------------------------------------------------------------------------------------

function southEnd(k: MapKit): void {
  // SW Colonial Café (D2): single-storey cream wing (x 130..186, y 326..354).
  const fx0 = px(130);
  const fx1 = px(186);
  const fz0 = pz(326);
  const fz1 = pz(354);
  room(k, fx0, fz0, fx1, fz1, L.roof1, 'plasterCream', {
    n: [door(px(158), 2.2, 2.5), win(fx0 + 1.2, fx0 + 3.0)],
    s: [door(px(158), 2.2, 2.5), win(fx1 - 3.6, fx1 - 1.4)],
    w: [door(pz(334), 2.0, 2.5)], // opens cleanly onto flat y = 0 north of the Fountain Plaza ramp
    e: null,
    inner: 'plasterInner',
    floor: 'tileWarm',
    roof: 'roof',
  });
  awning(k, fx0 + 1.2, fz1, fx1 - 1.2, fz1 + 1.6);
  roomLamp(k, px(158), pz(340), L.roof1, 8);

  // SW Bank & "ORIENTE" Theater (D2/D3): two-storey coral/stone wing (x 186..244, y 326..362).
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
    floor: 'checker', // Diagonal black-and-white colonial checkered tiles (step_10_shot_2).
    roof: 'roof',
  });
  // Bank/Theater 1F waiting bench & 2F slab with clean west interior stairs.
  k.box(2.2, 0.52, 0.62, 'woodDark', px(226), 0, bkz0 + 0.7);
  k.aabb(px(198), L.floor2 - 0.25, bkz0 + T, bkx1 - T, L.floor2, bkz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(bkx0 + T, L.floor2 - 0.25, pz(354), px(198), L.floor2, bkz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.stairs(bkx0 + T + 0.1, 0, pz(330), px(198), L.floor2, pz(354), '+z', 'stairs', 12);

  // "ORIENTE" Theater deep covered sidewalk canopy + vertical marquee blade sign (step_10_shot_1, step_44_shot_1, step_76_shot_2)!
  k.aabb(bkx0 + 0.3, 2.88, bkz1, bkx1 - 0.3, 3.3, bkz1 + 2.4, 'steelRust', { collide: false, faceMats: { ny: 'stoneLight', py: 'roofFlat' } });
  for (const cx of [bkx0 + 0.6, px(214) - 2.6, px(214) + 2.6, bkx1 - 0.6]) k.trim(0.24, 2.88, 0.24, 'steelRust', cx, 0, bkz1 + 2.2);
  // Vertical "ORIENTE" marquee sign jutting out from SW theater corner with iron bracket & stepped roofline parapet.
  k.trim(0.18, 0.18, 1.6, 'steelRust', bkx0 + 0.9, 7.2, bkz1 + 0.8);
  k.trim(0.18, 4.1, 0.9, 'steelRust', bkx0 + 0.9, 3.35, bkz1 + 1.15);
  k.wallDecal(1.05, 4.0, 'signOriente', bkx0 + 0.8, 3.4, bkz1 + 1.15, -PI / 2, { uv: 'raw', seg: 1 });
  k.wallDecal(1.05, 4.0, 'signOriente', bkx0 + 1.0, 3.4, bkz1 + 1.15, PI / 2, { uv: 'raw', seg: 1 });
  // Stepped art-deco parapet crown on Oriente Theater south roof edge (step_76_shot_2).
  k.trim(bkx1 - bkx0, 0.65, 0.35, 'plasterCoral', (bkx0 + bkx1) / 2, L.roof2 + 0.3, bkz1 - 0.1);
  k.trim((bkx1 - bkx0) * 0.55, 0.55, 0.35, 'stoneLight', (bkx0 + bkx1) / 2, L.roof2 + 0.95, bkz1 - 0.1);

  roomLamp(k, px(218), pz(344), L.floor2 - 0.25, 9);
  roomLamp(k, px(218), pz(344), L.roof2, 9);
  roomLamp(k, px(214), bkz1 + 1.2, 2.88, 7);

  // SW Steppable 4-Step Octagonal Stone Fountain Base & Central Flagpole (step_76_shot_1) at y = L.plaza (-0.8)!
  const fnX = px(96);
  const fnZ = pz(404);
  const yP = L.plaza;
  const tiers: [number, number, number][] = [
    [3.35, 5.4, 0.2],
    [2.9, 4.6, 0.4],
    [2.45, 3.8, 0.6],
    [2.0, 3.0, 0.8],
  ];
  for (let i = 0; i < tiers.length; i++) {
    const [r, boxW, top] = tiers[i]!;
    const bot = i === 0 ? 0 : tiers[i - 1]![2];
    k.cyl(r, top - bot, 8, 'stone', fnX, yP + (bot + top) / 2, fnZ, { collide: false });
    k.box(boxW, top - bot, boxW, 'stone', fnX, yP + bot, fnZ, { noRender: true });
  }
  // Top raised octagonal stone plinth (0.32 m step -> smoothly walkable, solid top = zero trap!) + turquoise water inlay + tall flagpole.
  k.cyl(1.55, 0.32, 8, 'stoneDark', fnX, yP + 0.8 + 0.16, fnZ, { collide: false });
  k.box(2.3, 0.32, 2.3, 'stoneDark', fnX, yP + 0.8, fnZ, { noRender: true });
  k.cyl(1.25, 0.04, 8, 'water', fnX, yP + 1.14, fnZ, { collide: false });
  k.cyl(0.36, 0.48, 8, 'stoneLight', fnX, yP + 1.12 + 0.24, fnZ, { collide: false });
  k.cyl(0.06, 9.6, 6, 'steel', fnX, yP + 1.12 + 4.8, fnZ, { collide: false });
  k.trim(0.18, 0.18, 0.18, 'steelLight', fnX, yP + 10.7, fnZ);

  // Palms framing the Malecón seafront edge of Fountain Plaza (sitting on lower terrace y = -0.8).
  palm(k, px(64), pz(370), 8.2, yP, false);
  palm(k, px(66), pz(422), 7.8, yP, false);
  palm(k, px(108), pz(360), 7.2, yP, false);

  // South Street Props (step_10_shot_1 & step_44_shot_1): AA artillery piece & weathered steel dumpster!
  // Quad-barrel AA artillery carriage on the South Boulevard / Oriente junction (clean chest-high cover).
  const aaX = px(234);
  const aaZ = pz(382);
  k.box(1.55, 1.15, 1.75, 'truckOlive', aaX, 0.22, aaZ);
  k.trim(0.22, 0.72, 0.72, 'rubber', aaX - 0.88, 0, aaZ);
  k.trim(0.22, 0.72, 0.72, 'rubber', aaX + 0.88, 0, aaZ);
  k.trim(0.24, 0.18, 1.4, 'truckOlive', aaX, 0.22, aaZ + 1.3);
  for (const dx of [-0.32, -0.11, 0.11, 0.32]) k.cyl(0.055, 1.9, 6, 'steel', aaX + dx, 1.75, aaZ - 0.25, { collide: false });

  // Weathered white/grey steel dumpster + spare tire along South Colonial Row north facade (step_10_shot_1).
  const dmX = px(185);
  const dmZ = pz(416.8);
  k.box(2.15, 1.15, 1.2, 'steelLight', dmX, 0, dmZ, { faceMats: { py: 'steel' } });
  k.trim(2.22, 0.14, 1.28, 'steelRust', dmX, 1.15, dmZ);
  k.cyl(0.36, 0.2, 8, 'rubber', dmX + 1.45, 0.1, dmZ + 0.15, { collide: false });

  // South Colonial Row (E2): walk-through pastel peach shop flush along south outline (x 144..226, y 420..446).
  const rx0 = px(144);
  const rx1 = px(226);
  const rz0 = pz(420);
  const rz1 = pz(446);
  room(k, rx0, rz0, rx1, rz1, L.roof1, 'plasterPeach', {
    n: [door(px(164), 2.2, 2.5), door(px(206), 2.2, 2.5), win(px(178), px(194), 1.0, 2.3)],
    s: [],
    w: [door(pz(433), 2.2, 2.5)],
    e: [door(pz(433), 2.2, 2.5)],
    inner: 'plasterInner',
    floor: 'tileWarm',
    roof: 'roof',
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
      door(px(274), 2.6, 2.5, L.floor2),
      win(ssx0 + 1.0, ssx0 + 2.8, L.floor2 + 0.95, L.floor2 + 2.4),
      win(ssx1 - 3.0, ssx1 - 1.0, L.floor2 + 0.95, L.floor2 + 2.4),
    ],
    s: [],
    w: [door(pz(435), 2.2, 2.5), win(ssz0 + 1.6, ssz0 + 4.0, L.floor2 + 0.95, L.floor2 + 2.4)],
    e: [],
    inner: 'plasterInner',
    floor: 'tile',
    roof: 'roof',
  });
  k.aabb(ssx0 + T, L.floor2 - 0.25, ssz0 + T, px(290), L.floor2, ssz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(px(290), L.floor2 - 0.25, ssz0 + T, ssx1 - T, L.floor2, pz(434), 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(px(290), L.floor2 - 0.25, pz(458), ssx1 - T, L.floor2, ssz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.stairs(px(290), 0, pz(434), ssx1 - T - 0.1, L.floor2, pz(458), '-z', 'stairs', 12);
  balconyDeck(k, ssx0 + 0.6, ssz0 - 1.9, ssx1 - 0.6, ssz0, L.floor2, 'n', true);
  roomLamp(k, px(274), pz(446), L.floor2 - 0.25, 9);
  roomLamp(k, px(274), pz(446), L.roof2, 9);
}

// ---------------------------------------------------------------------------------------------
// Main Boulevard Vehicles, "30" Sign, Bunting, Utility Poles, Street Lamps
// ---------------------------------------------------------------------------------------------

function boulevardProps(k: MapKit): void {
  // 1950s Cuban Blue-and-White Police Patrol Sedan (step_44_shot_5) + iconic White Bel Air + Coral Sedan.
  vintageCar(k, px(256), pz(198), 'z', 'carPolice', true);
  vintageCar(k, px(256), pz(302), 'z', 'carWhite');
  vintageCar(k, px(174), pz(380), 'x', 'carCoral');

  // Olive Military Truck parked at the SE boulevard bend beside the "REVOLUCION" wall (step_10_shot_3).
  const tx = px(286);
  const tz = pz(366);
  k.box(2.2, 1.55, 2.0, 'truckOlive', tx, 0.35, tz - 1.8);
  k.box(2.25, 2.05, 3.8, 'truckTarp', tx, 0.45, tz + 1.1, { faceMats: { ny: 'truckOlive' } });
  for (const dz of [-2.1, 0.4, 2.1]) for (const dx of [-1.0, 1.0]) k.trim(0.24, 0.6, 0.68, 'rubber', tx + dx, 0, tz + dz);

  // Low boulevard cover near Domination B & roadblocks.
  k.box(2.8, 0.9, 0.6, 'sandbag', px(244), 0, pz(248));
  k.box(2.4, 0.85, 0.6, 'stone', px(266), 0, pz(262));
  k.cyl(0.32, 0.92, 8, 'barrel', px(226), 0.46, pz(244));
  k.cyl(0.32, 0.92, 8, 'barrelRed', px(272), 0.46, pz(336));

  // Circular "30" speed limit sign on the Main Boulevard sidewalk (step_12_shot_3).
  for (const [sx, sz] of [[px(234), pz(288)], [px(273), pz(176)]] as const) {
    k.trim(0.08, 2.55, 0.08, 'steel', sx, 0, sz);
    k.wallDecal(0.75, 0.75, 'signSpeed30', sx, 2.15, sz, 0, { uv: 'raw', seg: 1 });
  }

  // Wooden utility poles + overhead Cuban fiesta pennant bunting stretched across the Main Boulevard.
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

  // Iconic palm tree on the west boulevard sidewalk.
  palm(k, px(224), pz(256), 7.6, 0, false);

  // Colonial street lanterns (total map lights = 34 <= 40).
  streetLamp(k, px(222), pz(82), true, 0);
  streetLamp(k, px(268), pz(104), true, 0);
  streetLamp(k, px(362), pz(128), true, 0);
  streetLamp(k, px(136), pz(146), true, 0);
  streetLamp(k, px(236), pz(186), true, 0);
  streetLamp(k, px(266), pz(248), true, 0);
  streetLamp(k, px(136), pz(272), true, 0);
  streetLamp(k, px(374), pz(286), true, 0);
  streetLamp(k, px(266), pz(334), true, 0);
  streetLamp(k, px(118), pz(380), true, L.plaza);
  streetLamp(k, px(76), pz(398), true, L.plaza);
  streetLamp(k, px(244), pz(412), true, 0);
}

// ---------------------------------------------------------------------------------------------
// Out-of-Bounds Backdrop: Malecón Arch & Gazebo, Plaza Colonnades, Modernist "REVOLUCION" Tower,
// Capitolio Dome, "VIVE" Rooftop Star, Pastel Havana City Blocks & Skyline
// ---------------------------------------------------------------------------------------------

function surroundings(k: MapKit): void {
  const bldg = (x0: number, z0: number, x1: number, z1: number, h: number, mat: string, roofMat = 'roof', y0 = 0) => {
    k.aabb(x0, y0, z0, x1, y0 + h, z1, mat, { collide: false, hide: ['ny'], uv: 'raw' });
    k.aabb(x0 - 0.15, y0 + h, z0 - 0.15, x1 + 0.15, y0 + h + 0.35, z1 + 0.15, roofMat, { collide: false, hide: ['ny'] });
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

  // Curved White 1950s Modernist "REVOLUCION" Building & Wall along SE Boulevard Curve (step_10_shot_3 & step_44_shot_2)!
  // Low cream garden wall right outside SE perimeter clip with "REVOLUCION" graffiti facing the olive truck & boulevard.
  const rwX = px(324);
  k.aabb(rwX, 0, pz(360), rwX + 0.6, 2.55, pz(406), 'plasterCream', { collide: false, hide: ['ny'] });
  k.aabb(rwX - 0.1, 2.55, pz(360), rwX + 0.7, 2.75, pz(406), 'stoneLight', { collide: false });
  k.wallDecal(5.8, 1.2, 'graffitiRev', rwX - 0.03, 0.85, pz(382), -PI / 2, { uv: 'raw', seg: 1 });
  // Tall 6-storey white modernist hotel tower with wrap-around cantilevered concrete floor slabs & "HOTEL" sign.
  k.aabb(26, 0, 32, 46, 22, 54, 'modernist', { collide: false, hide: ['ny'], uv: 'raw' });
  for (const y of [3.8, 7.3, 10.8, 14.3, 17.8, 21.3]) k.aabb(24.9, y, 30.9, 47.1, y + 0.48, 55.1, 'stoneLight', { collide: false });
  k.aabb(30, 22, 36, 43, 24.5, 48, 'stone', { collide: false, hide: ['ny'] });
  k.wallDecal(8.0, 2.4, 'signHotel', 25.92, 22.0, 42, -PI / 2, { uv: 'raw', seg: 1 });

  // South colonial blocks behind E2/E3.
  bldg(-22, 51, -8, 66, 9.0, 'facadeMint');
  bldg(-6, 54, 14, 70, 9.5, 'facadeYellow');
  bldg(16, 54, 34, 72, 9.5, 'facadeCoral');

  // Distant Capitolio Nacional Dome rising on the southern Main Boulevard horizon (step_12_shot_3)!
  const capX = 6;
  const capZ = 96;
  k.aabb(capX - 13, 0, capZ - 8, capX + 13, 13, capZ + 8, 'stoneLight', { collide: false, hide: ['ny'] });
  k.cyl(5.8, 7.5, 12, 'stoneLight', capX, 13 + 3.75, capZ, { collide: false });
  k.cyl(5.4, 3.2, 12, 'stone', capX, 20.5 + 1.6, capZ, { collide: false });
  k.cyl(4.2, 2.8, 12, 'stoneLight', capX, 23.7 + 1.4, capZ, { collide: false });
  k.cyl(2.6, 2.2, 12, 'stone', capX, 26.5 + 1.1, capZ, { collide: false });
  k.cyl(1.1, 3.2, 8, 'stoneLight', capX, 28.7 + 1.6, capZ, { collide: false });
  k.cyl(0.18, 3.2, 6, 'steelLight', capX, 31.9 + 1.6, capZ, { collide: false });

  // Arched 2-Storey Colonial Colonnade Facades flanking SW Fountain Plaza (step_76_shot_1)!
  bldg(-46, 13.5, -31.5, 23.8, 8.2, 'colonnade', 'roof', L.plaza);
  k.aabb(-46.4, L.plaza + 3.9, 13.5, -31.1, L.plaza + 4.25, 24.3, 'stoneLight', { collide: false });
  bldg(-38, 48.2, -24, 58, 8.2, 'colonnade', 'roof', L.plaza);
  k.aabb(-38.4, L.plaza + 3.9, 47.7, -23.6, L.plaza + 4.25, 58, 'stoneLight', { collide: false });

  // Out-of-Bounds Malecón Stone Coastal Archway & Domed Gazebo Watchtower right beyond SW Fountain Plaza (step_76_shot_1)!
  const archX = -56;
  const archZ = 44;
  k.aabb(archX - 1.1, L.plaza, archZ - 4.6, archX + 1.1, L.plaza + 5.8, archZ - 2.6, 'stoneLight', { collide: false, hide: ['ny'] });
  k.aabb(archX - 1.1, L.plaza, archZ + 2.6, archX + 1.1, L.plaza + 5.8, archZ + 4.6, 'stoneLight', { collide: false, hide: ['ny'] });
  k.aabb(archX - 1.2, L.plaza + 5.8, archZ - 4.9, archX + 1.2, L.plaza + 7.4, archZ + 4.9, 'stoneLight', { collide: false });
  k.aabb(archX - 0.9, L.plaza + 7.4, archZ - 2.4, archX + 0.9, L.plaza + 8.6, archZ + 2.4, 'stone', { collide: false });

  // Domed Coastal Gazebo Tower (Torreón / Malecón Mirador) overlooking the Caribbean Sea!
  const gzX = -57;
  const gzZ = 28;
  k.aabb(gzX - 2.7, L.plaza, gzZ - 2.7, gzX + 2.7, L.plaza + 6.2, gzZ + 2.7, 'stone', { collide: false, hide: ['ny'] });
  k.aabb(gzX - 3.0, L.plaza + 6.2, gzZ - 3.0, gzX + 3.0, L.plaza + 6.7, gzZ + 3.0, 'stoneLight', { collide: false });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    k.cyl(0.28, 3.6, 8, 'stoneLight', gzX + Math.cos(a) * 2.1, L.plaza + 6.7 + 1.8, gzZ + Math.sin(a) * 2.1, { collide: false });
  }
  k.cyl(2.7, 0.55, 8, 'stoneLight', gzX, L.plaza + 10.3 + 0.275, gzZ, { collide: false });
  k.cyl(2.25, 1.6, 8, 'stone', gzX, L.plaza + 10.85 + 0.8, gzZ, { collide: false });
  k.cyl(1.35, 1.1, 8, 'stoneLight', gzX, L.plaza + 12.45 + 0.55, gzZ, { collide: false });
  k.cyl(0.22, 1.1, 6, 'stone', gzX, L.plaza + 13.55 + 0.55, gzZ, { collide: false });

  // West colonial blocks behind B1/C1 (leaving SW Malecón sea vista wide open) + White Star "VIVE" Rooftop Sign (step_46_shot_1)!
  bldg(-52, -46, -34, -22, 9.5, 'facadeBlue');
  bldg(-52, -20, -35, 8, 11.0, 'facade');
  k.wallDecal(6.4, 4.8, 'signVive', -35.8, 11.3, 1.5, PI / 2, { uv: 'raw', seg: 1 });

  // Out-of-bounds palms around the city & Malecón seafront.
  for (const [x, z] of [[-46, 50], [-36, 54], [-50, 24], [46, -2], [44, 24], [18, -50], [-22, -52]] as const) {
    palm(k, x, z, 8.5 + hash(x, z) * 2.5, x < -30 && z > 24 ? L.plaza : 0, false);
  }

  // Distant Havana skyline ring on the horizon.
  k.backdropRing('skyline', 155, 16, 68, 28, -2, 0.2);
}

// ---------------------------------------------------------------------------------------------
// Spawns, Objectives, Hotspots, Time-of-Day Presets
// ---------------------------------------------------------------------------------------------

function spawns(): MapData['spawns'] {
  const s = (x: number, y: number, z: number, tx: number, tz: number): SpawnPoint => ({ x, y, z, yaw: yawTo(x, z, tx, tz) });
  // Team 0 (Op 40): 10 spawns across North Spawn Yard & NE Courtyard.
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
  // Team 1 (Tropas): 10 spawns across Lower SW Fountain Plaza (y = -0.8) & South Boulevard (y = 0).
  const t1: SpawnPoint[] = [
    s(px(74), L.plaza, pz(382), px(150), pz(375)),
    s(px(74), L.plaza, pz(412), px(150), pz(390)),
    s(px(96), L.plaza, pz(434), px(160), pz(390)),
    s(px(122), L.plaza, pz(432), px(180), pz(380)),
    s(px(122), L.plaza, pz(394), px(200), pz(380)),
    s(px(122), L.plaza, pz(368), px(200), pz(370)),
    s(px(196), 0, pz(396), px(250), pz(360)),
    s(px(228), 0, pz(396), px(256), pz(300)),
    s(px(244), 0, pz(432), px(256), pz(320)),
    s(px(312), 0, pz(406), px(270), pz(320)),
  ];
  // FFA: 18 spawns spread over every wing, courtyard, patio, alley, and 2nd floor.
  const ffa: SpawnPoint[] = [
    s(px(236), L.floor2, pz(44), px(250), pz(248)),
    s(px(286), 0, pz(74), px(250), pz(200)),
    s(px(374), 0, pz(116), px(350), pz(180)),
    s(px(292), L.floor2, pz(144), px(246), pz(200)),
    s(px(178), 0, pz(116), px(220), pz(140)),
    s(px(128), 0, pz(164), px(128), pz(240)),
    s(px(184), 0, pz(236), px(246), pz(240)),
    s(px(186), L.floor2, pz(216), px(290), pz(240)),
    s(px(164), L.patio, pz(306), px(220), pz(290)), // West Courtyard Raised Terracotta Patio
    s(px(246), 0, pz(168), px(252), pz(260)),
    s(px(296), L.floor2, pz(208), px(246), pz(220)),
    s(px(326), 0, pz(272), px(260), pz(272)),
    s(px(324), L.floor2, pz(294), px(250), pz(294)),
    s(px(376), 0, pz(276), px(376), pz(340)),
    s(px(216), L.floor2, pz(344), px(256), pz(280)),
    s(px(80), L.plaza, pz(374), px(150), pz(380)), // SW Fountain Plaza Lower Terrace
    s(px(166), 0, pz(432), px(166), pz(380)),
    s(px(274), L.floor2, pz(446), px(256), pz(260)),
  ];
  return { teams: [t0, t1], ffa };
}

function modeSpawns(): MapData['modeSpawns'] {
  const s = (x: number, y: number, z: number, tx: number, tz: number): SpawnPoint => ({ x, y, z, yaw: yawTo(x, z, tx, tz) });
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
  const defenders: SpawnPoint[] = [
    s(px(74), L.plaza, pz(382), px(150), pz(340)),
    s(px(74), L.plaza, pz(412), px(150), pz(360)),
    s(px(116), L.plaza, pz(432), px(180), pz(360)),
    s(px(122), L.plaza, pz(388), px(200), pz(340)),
    s(px(196), 0, pz(396), px(240), pz(320)),
    s(px(228), 0, pz(396), px(256), pz(280)),
    s(px(244), 0, pz(432), px(256), pz(300)),
    s(px(312), 0, pz(406), px(312), pz(320)),
  ];
  return { sd: { attackers, defenders } };
}

function objectives(): MapData['objectives'] {
  const dom: ObjectivePoint[] = [
    { id: 'A', x: px(284), y: 0, z: pz(92), radius: 3 },
    { id: 'B', x: px(252), y: 0, z: pz(238), radius: 3 },
    { id: 'C', x: px(118), y: L.plaza, z: pz(392), radius: 3 }, // Lower SW Fountain Plaza beside 4-step fountain
  ];
  const sd: ObjectivePoint[] = [
    { id: 'A', x: px(164), y: L.patio, z: pz(290), radius: 1.6, team: 1 }, // West Courtyard Raised Terracotta Patio
    { id: 'B', x: px(326), y: 0, z: pz(318), radius: 1.6, team: 1 }, // Grand Hotel "El Bolivar" South Lobby
  ];
  const hq: ObjectivePoint[] = [
    { id: 'hq1', x: px(252), y: 0, z: pz(238), radius: 3.0 },
    { id: 'hq2', x: px(118), y: L.plaza, z: pz(386), radius: 3.2 },
    { id: 'hq3', x: px(326), y: 0, z: pz(276), radius: 3.0 },
    { id: 'hq4', x: px(182), y: 0, z: pz(228), radius: 2.8 },
    { id: 'hq5', x: px(374), y: 0, z: pz(138), radius: 3.0 },
    { id: 'hq6', x: px(162), y: L.patio, z: pz(306), radius: 2.8 },
    { id: 'hq7', x: px(282), y: 0, z: pz(94), radius: 3.0 },
    { id: 'hq8', x: px(266), y: 0, z: pz(356), radius: 3.0 },
  ];
  return { dom, sd, hq };
}

function hotspots(): Vec3[] {
  const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
  return [
    v(px(236), L.floor2, pz(56)),
    v(px(284), 0, pz(92)),
    v(px(374), 0, pz(138)),
    v(px(292), L.floor2, pz(144)),
    v(px(178), 0, pz(116)),
    v(px(128), 0, pz(196)),
    v(px(184), 0, pz(228)),
    v(px(214), L.floor2, pz(216)),
    v(px(164), L.patio, pz(290)),
    v(px(252), 0, pz(238)),
    v(px(294), L.floor2, pz(208)),
    v(px(326), 0, pz(318)),
    v(px(300), L.floor2, pz(276)),
    v(px(300), L.floor2, pz(312)),
    v(px(376), 0, pz(286)),
    v(px(218), L.floor2, pz(344)),
    v(px(118), L.plaza, pz(392)),
    v(px(274), L.floor2, pz(434)),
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
      name: 'Malecón Sunset',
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
