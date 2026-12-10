/**
 * Crisis (recreation of Black Ops 1's Crisis, `mp_crisis`: the hidden Cuban coastal missile
 * facility from 1961; owner: maps-bo). Traced from the BO1 Prima-style A1..E5 colour overhead
 * (512 px, Map_Crisis_BO.png), BO1 minimap, aerial overview screenshot and loading screen; see
 * docs/maps/crisis-reference.md.
 *
 * Coordinates are traced in overhead pixels and converted with `px`/`pz` (0.26 m per pixel,
 * origin at overhead pixel (250, 256)). Metres, +x east, +z south (north is up on the overhead),
 * yaw 0 faces north (-z).
 *
 *   North Beach      A2/A3 coastal landing zone: shallow wadeable Caribbean turquoise surf, timber
 *                    dock, two beached landing craft (Higgins boats); team 0 (Op 40) spawn
 *   Jungle Canyon    A2..B4 tropical coastal limestone outcrops topped with palms, splitting the
 *                    north half into three lanes (West Barracks, Center Canyon, East B4 Cove)
 *   West Compound    B2/C2/D2 west lane: camo-netted guard shed and long supply barracks, west
 *                    coastal watch-post, terracotta Cuban Villa (bookshelf Easter egg), jeep yard
 *   Central Bunker   C3/C4 massive brutalist coastal concrete bunker: ground-level command post
 *                    and east missile warhead room (Domination B, barred window into the hidden
 *                    nuclear warhead warehouse), broad stairs up to the elevated concrete roof
 *                    deck (y 3.6 m) with sandbag cover, firing parapets and coastal radar dish
 *   Main HQ          D2/D3 two-storey terracotta-roofed Cuban headquarters (ground + upper floor
 *                    at y 3.6 m, covered east veranda, interior and exterior staircases)
 *   Rocket Hangar    D3/E3 battle-damaged concrete/corrugated warehouse from the loading screen
 *                    with the Cuban flag by the door and the rocket nosecone cradled inside
 *   Convoy Road      D3/E3 central dirt road lined with olive military cargo trucks, a tan jeep
 *                    and the tall cylindrical water silo/tank
 *   East Hangar      D4/E4 industrial missile assembly hall with interior steel catwalk (y 3.4 m)
 *                    connecting directly out onto the elevated balcony around the brick Chimney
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
  water: -0.18,
  /** Main ground level (beach, dirt road, bunker ground floor). */
  ground: 0,
  /** East Hangar catwalk and Brick Chimney balcony height. */
  catwalk: 3.4,
  /** Central Bunker Roof Deck and Main HQ 2nd floor height. */
  upper: 3.6,
  /** Main HQ terracotta roof height. */
  hqRoof: 7.4,
} as const;
const L = CRISIS_LEVELS;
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
  rock: { texture: 'bo_rock', tint: 0xb6b09e, uvMul: [1 / 4, 1 / 4] },
  rockTop: { texture: 'fr_grass', tint: 0x7e8e62, uvMul: [1 / 4, 1 / 4] },
  bunker: { texture: 'cs_bunker', uvMul: [1 / 3.2, 1 / 3.2] },
  bunkerDark: { texture: 'cs_bunker', tint: 0x868a84, uvMul: [1 / 3.2, 1 / 3.2] },
  bunkerFloor: { texture: 'cs_bunkerFloor', uvMul: [1 / 3.5, 1 / 3.5] },
  concrete: { texture: 'bo_concrete', tint: 0xbab6aa, uvMul: [1 / 3, 1 / 3] },
  plaster: { texture: 'cs_plaster', uvMul: [1 / 3, 1 / 3] },
  plasterInner: { texture: 'cs_plaster', tint: 0xc2b8a4, uvMul: [1 / 3, 1 / 3] },
  tiles: { texture: 'cs_tiles', uvMul: [1 / 2.2, 1 / 2.2] },
  brick: { texture: 'cs_brick', uvMul: [1 / 2.4, 1 / 2.4] },
  corr: { texture: 'fr_corr', tint: 0x9ca098, uvMul: [1 / 2.6, 1 / 2.6] },
  corrRust: { texture: 'fr_corr', tint: 0x9c765c, uvMul: [1 / 2.6, 1 / 2.6] },
  tin: { texture: 'fr_tin', tint: 0xa4a69e, uvMul: [1 / 2.6, 1 / 2.6] },
  planks: { texture: 'bo_planks', tint: 0xa49078, uvMul: [1 / 2.2, 1 / 2.2] },
  wood: { texture: 'bo_wood', uvMul: [1 / 1.4, 1 / 1.4] },
  sandbag: { texture: 'bo_sandbag', tint: 0xc8ba9c, uvMul: [1 / 1.6, 1 / 0.9] },
  camoNet: { texture: 'cs_camoNet', side: 'double' },
  steel: { texture: 'steel', uvMul: [1 / 2, 1 / 2] },
  steelDark: { texture: 'steel', tint: 0x6a7074, uvMul: [1 / 2, 1 / 2] },
  grate: { texture: 'sm_grate', uvMul: [1 / 1.6, 1 / 1.6] },
  rail: { texture: 'sm_rail', side: 'double', uvMul: [1 / 1.2, 1 / 1.1] },
  stairs: { texture: 'rust_stairs', tint: 0x9ea29e, uvMul: [1 / 1.2, 1 / 1.2] },
  console: { texture: 'sm_console', uvMul: [1 / 2, 1 / 1] },
  screens: { texture: 'sm_screens', emissive: 0.55 },
  glass: { texture: 'bo_glass', tint: 0x9cb4be, emissive: 0.14 },
  fence: { texture: 'fence', side: 'double' },
  crate: { texture: 'crate', uvMul: [1 / 1.2, 1 / 1.2] },
  barrel: { texture: 'barrel', tint: 0x5c6a4a, uvMul: [2, 1] },
  barrelRed: { texture: 'barrel', tint: 0xa03c2e, uvMul: [2, 1] },
  hazard: { texture: 'hazard', uvMul: [1 / 1.2, 1 / 1.2] },
  containerGreen: { texture: 'container0', uvMul: [1 / 3, 1 / 2.5] },
  containerRed: { texture: 'container2', uvMul: [1 / 3, 1 / 2.5] },
  hull: { texture: 'bo_carpaint', tint: 0x5c665c },
  hullDark: { texture: 'bo_carpaint', tint: 0x3e4642 },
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

function inside(P: P2[], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i]!;
    const [xj, zj] = P[j]!;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** True when (x, z) lies inside the traced BO1 Crisis playable outline. */
export const insideOutline = (x: number, z: number): boolean => inside(CRISIS_OUTLINE, x, z);

function edgeDist(P: P2[], x: number, z: number): number {
  let d = Infinity;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[j]!;
    const [bx, bz] = P[i]!;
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
  const y0 = o.y0 ?? 0;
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
  if (o.floor && y0 === 0) k.flatDecal(x1 - x0 - 2 * t, z1 - z0 - 2 * t, o.floor, (x0 + x1) / 2, 0.02, (z0 + z1) / 2);
}

function railing(k: MapKit, ax: number, az: number, bx: number, bz: number, y = 0, h = 1.0, clip = false): void {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.1) return;
  const ry = Math.atan2(-(bz - az), bx - ax);
  k.wallDecal(len, h, 'rail', (ax + bx) / 2, y, (az + bz) / 2, ry, { seg: Math.max(1, Math.round(len / 3)) });
  if (clip) k.aabb(Math.min(ax, bx) - 0.06, y, Math.min(az, bz) - 0.06, Math.max(ax, bx) + 0.06, y + h, Math.max(az, bz) + 0.06, 'clip', { noRender: true, players: true, bullets: false, sight: false, tag: 'rail' });
}

function crate(k: MapKit, x: number, z: number, s = 1.15, y = 0): void {
  k.box(s, s, s, 'crate', x, y, z, { uv: 'raw' });
}

function sandbag(k: MapKit, x0: number, z0: number, x1: number, z1: number, y = 0, h = 1.05): void {
  k.aabb(x0, y, z0, x1, y + h, z1, 'sandbag');
}

function ceilingLamp(k: MapKit, x: number, z: number, y: number, r = 9, color: [number, number, number] = [1.2, 1.08, 0.85]): void {
  k.trim(1.0, 0.06, 0.22, 'lamp', x, y - 0.08, z);
  k.light(x, y - 0.35, z, color, r, 'lamp');
}

function lampPost(k: MapKit, x: number, z: number, h = 4.6): void {
  k.box(0.14, h, 0.14, 'steelDark', x, 0, z, { collide: false });
  k.trim(0.55, 0.1, 0.28, 'steelDark', x, h - 0.08, z);
  k.trim(0.36, 0.06, 0.18, 'lamp', x, h - 0.14, z);
  k.light(x, h - 0.4, z, [1.3, 1.1, 0.82], 12, 'lamp');
  k.glow(x, h - 0.22, z, [1.0, 0.88, 0.65], 1.1, 'lamp');
}

/** Tropical palm tree: curved-looking segmented trunk + crossed frond crown (render-only canopy). */
function palm(k: MapKit, x: number, z: number, h = 8.0, y = 0, collide = false): void {
  k.cyl(0.22, h, 6, 'bark', x, y + h / 2, z, { collide });
  const r = hash(x, z) * PI;
  const cw = h * 0.52;
  k.flatDecal(cw, cw, 'frondTop', x, y + h + 0.06, z, { ry: r, uv: 'raw', seg: 1 });
  k.wallDecal(cw, 2.2, 'frondSide', x, y + h - 1.4, z, r, { uv: 'raw', seg: 1 });
  k.wallDecal(cw, 2.2, 'frondSide', x, y + h - 1.4, z, r + PI / 2, { uv: 'raw', seg: 1 });
}

/** Military cargo truck facing +z or -z (`dir = 1` faces south, `-1` faces north), crisp axis-aligned cover. */
function cargoTruck(k: MapKit, cx: number, cz: number, dir: 1 | -1): void {
  // Cargo bed (back) and cab (front).
  const bedZ0 = dir === 1 ? cz - 2.6 : cz - 0.9;
  const bedZ1 = dir === 1 ? cz + 0.9 : cz + 2.6;
  const cabZ0 = dir === 1 ? cz + 0.9 : cz - 2.6;
  const cabZ1 = dir === 1 ? cz + 2.5 : cz - 0.9;
  k.aabb(cx - 1.15, 0.45, bedZ0, cx + 1.15, 1.35, bedZ1, 'truckOlive');
  k.aabb(cx - 1.1, 1.35, bedZ0 + 0.05, cx + 1.1, 2.5, bedZ1 - 0.05, 'truckCanvas');
  k.aabb(cx - 1.05, 0.45, cabZ0, cx + 1.05, 1.35, cabZ1, 'truckOlive');
  const windZ0 = dir === 1 ? cabZ0 : cabZ0 + 0.55;
  const windZ1 = dir === 1 ? cabZ1 - 0.55 : cabZ1;
  k.aabb(cx - 0.98, 1.35, windZ0, cx + 0.98, 2.25, windZ1, 'truckOlive', { faceMats: { pz: 'glass', nz: 'glass' } });
  // Wheels and solid under-chassis clip so players never get wedged under axles.
  k.aabb(cx - 1.05, 0, cz - 2.4, cx + 1.05, 0.45, cz + 2.4, 'rubber');
}

/** Light Cuban military jeep (`w = 1.9, d = 3.8`). */
function jeep(k: MapKit, cx: number, cz: number, mat = 'jeepTan'): void {
  k.aabb(cx - 0.9, 0, cz - 1.7, cx + 0.9, 0.42, cz + 1.7, 'rubber');
  k.aabb(cx - 0.95, 0.42, cz - 1.85, cx + 0.95, 1.15, cz + 1.85, mat);
  k.aabb(cx - 0.88, 1.15, cz - 0.95, cx + 0.88, 1.82, cz + 0.65, mat, { faceMats: { pz: 'glass', nz: 'glass' } });
}

/** Nuclear warhead / rocket nosecone resting horizontally on a steel cradle (icon of Crisis). */
function warheadProp(k: MapKit, cx: number, cz: number, y = 0, axis: 'x' | 'z' = 'z', collide = true): void {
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
// Ground, Caribbean beach shoreline, shallows, perimeter
// ---------------------------------------------------------------------------------------------

/** Gently curving Cuban north shoreline (world z where dry beach meets wet shallows). */
function shoreZ(x: number): number {
  return -47.0 + 2.2 * Math.sin((x + 6) * 0.085);
}

/** Ground floor height at (x, z): smoothly stepped beach -> wet sand -> wadeable seabed. */
export function crisisGroundLevel(x: number, z: number): number {
  const s = shoreZ(x);
  if (z < s - 5.0) return L.seabed;
  if (z < s) return L.shallows;
  return L.ground;
}

function ground(k: MapKit): void {
  const b = CRISIS_BOUNDS;
  const x0 = b.min.x;
  const x1 = b.max.x;
  const z0 = b.min.z;
  const z1 = b.max.z;

  // Out-of-bounds surrounding Caribbean ocean (north & NW) and coastal Cuban jungle (east, south, SW).
  // Partitioned cleanly around [x0, x1] x [z0, z1] so no slabs ever overlap.
  k.aabb(-260, -2.5, -260, 260, L.water, z0, 'water', { collide: false, hide: ['ny'] });
  k.aabb(-260, -2.5, z0, x0, L.water, -14, 'water', { collide: false, hide: ['ny'] });
  k.aabb(-260, -2.5, -14, x0, 0, z1, 'jungleFloor', { collide: false, hide: ['ny'] });
  k.aabb(x1, -2.5, z0, 260, 0, z1, 'jungleFloor', { collide: false, hide: ['ny'] });
  k.aabb(-260, -2.5, z1, 260, 0, 260, 'jungleFloor', { collide: false, hide: ['ny'] });

  // Playable ground raster (2 m cells along the curved shoreline keep brush count crisp & low).
  const cells = raster(x0, z0, x1, z1, 2.0, () => true, (x, z) => {
    const lv = crisisGroundLevel(x, z);
    if (lv < 0) return lv;
    // Beach sand north of z = -22, dirt/grass inland.
    return z < -22 ? 0.001 : 0;
  });
  for (const r of cells) {
    const isSand = r.level === 0.001;
    const top = isSand ? 0 : r.level;
    const mat = r.level < -0.45 ? 'wetSand' : r.level < 0 ? 'wetSand' : isSand ? 'sand' : 'dirt';
    k.aabb(r.x0, -2.5, r.z0, r.x1, top, r.z1, mat, { hide: ['ny'] });
  }

  // Render-only turquoise Caribbean water surface strictly over submerged cells (y = -0.18 > -0.30).
  const wet = raster(x0, z0, x1, z1, 2.0, (x, z) => crisisGroundLevel(x, z) < 0);
  for (const r of wet) k.aabb(r.x0, L.water - 0.015, r.z0, r.x1, L.water, r.z1, 'water', { collide: false, hide: ['ny', 'px', 'nx', 'pz', 'nz'] });

  // Non-overlapping exterior ground detail decals (at y = 0.012): Main Convoy Dirt Road, grass patches, concrete aprons.
  k.flatDecal(13.0, 44.0, 'dirtRoad', 11.0, 0.012, 36.0, { seg: 8 });
  k.flatDecal(12.0, 12.0, 'sand', -18.0, 0.012, -28.0, { seg: 3 });
  k.flatDecal(10.0, 10.0, 'grass', 22.0, 0.012, -18.5, { seg: 3 });
  k.flatDecal(10.0, 12.0, 'bunkerFloor', -23.0, 0.012, 14.0, { seg: 3 });
  k.flatDecal(14.0, 7.0, 'dirtRoad', 12.0, 0.012, 10.5, { seg: 4 });
}

/** Airtight perimeter clip outside CRISIS_OUTLINE + outer bounds box. */
function perimeter(k: MapKit): void {
  const b = CRISIS_BOUNDS;
  for (const r of raster(b.min.x, b.min.z, b.max.x, b.max.z, 1.0, (x, z) => !insideOutline(x, z))) {
    k.clip(r.x0, b.min.y, r.z0, r.x1, 18, r.z1, 'perimeter');
  }
  k.perimeter(b, 18, 0.5);
}

// ---------------------------------------------------------------------------------------------
// North Beach: Landing Craft (Higgins Boats), Timber Dock & Coastal Rocks
// ---------------------------------------------------------------------------------------------

/** Beached landing craft (Higgins boat / LCVP) with open troop well and lowered south ramp. */
function landingCraft(k: MapKit, cx: number, cz: number, floorY: number): void {
  const hw = 1.75;
  const hd = 3.5;
  const t = 0.25;
  const wh = 1.15;
  // Solid hull base from seabed up to troop well floor (smooth step onto well from beach).
  k.aabb(cx - hw, -1.2, cz - hd, cx + hw, floorY, cz + hd, 'hullDark');
  // North stern & West/East gunwale walls (non-overlapping corners, strictly above floorY).
  k.aabb(cx - hw, floorY, cz - hd, cx + hw, floorY + wh, cz - hd + t, 'hull');
  k.aabb(cx - hw, floorY, cz - hd + t, cx - hw + t, floorY + wh, cz + hd, 'hull');
  k.aabb(cx + hw - t, floorY, cz - hd + t, cx + hw, floorY + wh, cz + hd, 'hull');
  // Lowered steel bow ramp on south end (+z), flush against hull so you walk right in and out.
  k.aabb(cx - hw + t, floorY - 0.12, cz + hd, cx + hw - t, floorY, cz + hd + 1.2, 'steelDark');
}

function northBeach(k: MapKit): void {
  // West beached landing craft (A2, px 158, 90 -> x -23.9, z -43.2), clear >= 2.8 m from west edge.
  landingCraft(k, -22.2, -41.5, 0.22);
  // North-Center landing craft in shallow surf (A3, px 232, 62 -> x -4.7, z -50.4).
  landingCraft(k, -4.5, -50.2, 0.05);

  // Wooden coastal dock/pier jutting north into the turquoise shallows (A2, x -19.8..-16.2, z -55.4..-47.0).
  k.aabb(-19.8, -0.1, -55.4, -16.2, 0.12, -47.2, 'planks', { faceMats: { ny: 'wood' } });
  // Timber pilings underneath (collide: false inside the dock footprint so nobody catches).
  for (const x of [-19.5, -16.5]) {
    for (const z of [-55.0, -51.5, -48.0]) k.cyl(0.14, 1.4, 6, 'wood', x, -0.45, z, { collide: false });
  }
  // Smooth step transition onto the beach at z = -47.2 (0.12 m drop to beach y = 0, effortless!).
  // Sandbag beach cover facing south towards the canyon.
  sandbag(k, 6.0, -44.2, 10.2, -43.4, 0, 1.0);
  sandbag(k, -14.5, -45.4, -10.5, -44.6, 0, 1.0);
  crate(k, 10.6, -49.5, 1.1, L.shallows);

  // Beach palms (well clear in open sand).
  palm(k, -14.5, -50.0, 7.5, L.shallows, false);
  palm(k, 12.2, -41.5, 8.2, 0, false);
  palm(k, 1.0, -40.5, 7.8, 0, false);
}

// ---------------------------------------------------------------------------------------------
// Tropical Limestone Rock Outcrops (traced from Map Crisis BO.png A2..C3)
// ---------------------------------------------------------------------------------------------

interface RockDef {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  h: number;
  palms?: [number, number, number][];
}

/**
 * Clean tiered coastal limestone mass with player clip above (no standing on rock tops,
 * zero tight crevices). Every outcrop is either >= 2.4 m clear of neighbors or fused into perimeter.
 */
function rockMass(k: MapKit, r: RockDef): void {
  const { x0, z0, x1, z1, h } = r;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const w = x1 - x0;
  const d = z1 - z0;
  // Base rock mass (solid) + inset upper tier (strictly above base to prevent coplanar z-fight).
  k.aabb(x0, -0.8, z0, x1, h * 0.62, z1, 'rock', { hide: ['ny'], faceMats: { py: 'rockTop' } });
  if (w > 2.6 && d > 2.6) {
    const ix = Math.min(1.0, w * 0.22);
    const iz = Math.min(1.0, d * 0.22);
    k.aabb(x0 + ix, h * 0.62, z0 + iz, x1 - ix, h, z1 - iz, 'rock', { hide: ['ny'], faceMats: { py: 'rockTop' } });
  }
  // Tall player clip over the exact footprint so players slide off cleanly without getting trapped.
  k.clip(x0, 0.5, z0, x1, 14, z1, 'rock');
  for (const [px0, pz0, ph] of r.palms ?? []) palm(k, cx + px0, cz + pz0, ph, h, false);
}

function rockOutcrops(k: MapKit): void {
  const rocks: RockDef[] = [
    // A2/B2 North outcrop (px 194..226, 88..112)
    { x0: -14.6, z0: -43.0, x1: -6.8, z1: -37.2, h: 4.0, palms: [[-1.2, 0.4, 7.5], [1.4, -0.5, 6.8]] },
    // B2/B3 Large West-Center outcrop (px 180..228, 120..148)
    { x0: -17.2, z0: -34.2, x1: -5.8, z1: -27.8, h: 5.2, palms: [[-2.0, 0.2, 8.2], [2.2, -0.4, 7.4]] },
    // B2 West Coastal Knoll (px 146..168, 134..156) — >= 3.2 m from west outline & >= 4.2 m from B2/B3 rock
    { x0: -25.6, z0: -31.8, x1: -21.2, z1: -26.2, h: 3.4, palms: [[0, 0, 7.0]] },
    // B3 East Ridge (px 276..316, 124..160) — fused cleanly into east outline (x = +19.0) so zero trap gap
    { x0: 7.4, z0: -34.0, x1: 19.0, z1: -25.2, h: 5.8, palms: [[-2.4, 0.8, 8.6], [1.8, -0.6, 7.8]] },
    // B2/B3 Center-West Mass (px 196..232, 160..198) — gap to B2 Barracks (-16.6) is 2.6 m!
    { x0: -14.0, z0: -24.4, x1: -5.2, z1: -15.4, h: 5.8, palms: [[-1.5, 1.0, 8.4], [1.8, -1.2, 7.6]] },
    // B3/C3 East-Center Crag (px 266..298, 194..222) — divides Center Canyon from East B4 Cove
    { x0: 4.2, z0: -15.6, x1: 12.2, z1: -9.4, h: 5.0, palms: [[0.5, 0.2, 8.0]] },
    // C2/C3 Central Spine ("Sniper Rock Wall" between West Villa and Central Bunker, px 202..226, 214..288)
    // Gap to C2 Villa (-15.4) = 2.8 m, gap to Central Bunker (-4.0) = 2.6 m!
    { x0: -12.6, z0: -10.8, x1: -6.6, z1: 8.6, h: 6.4, palms: [[0, -4.0, 8.5], [0.4, 3.2, 7.8]] },
  ];
  for (const r of rocks) rockMass(k, r);
}

// ---------------------------------------------------------------------------------------------
// West Lane: Camo Barracks, Coastal Watch-Post, Cuban Villa (B2 / C2 / D2)
// ---------------------------------------------------------------------------------------------

function westCompound(k: MapKit): void {
  // B2 Camo-Netted Guard Shed (px 136..158, 196..210)
  room(k, -29.2, -15.2, -23.6, -11.6, 3.0, 'planks', {
    n: [win(-28.0, -25.0)],
    s: [door(-26.4, 2.0, 2.5)],
    w: [win(-14.2, -12.6)],
    e: [door(-13.4, 1.8, 2.5)],
    inner: 'planks',
    roof: 'tin',
    floor: 'bunkerFloor',
  });
  // Overhead camo net stretching cleanly east from the guard shed across the supply lane.
  k.aabb(-29.2, 3.35, -15.2, -20.4, 3.4, -11.6, 'camoNet', { collide: false });

  // B2 Long Camo Supply Barracks (px 172..188, 186..226)
  room(k, -20.4, -18.0, -16.6, -7.8, 3.2, 'bunker', {
    n: [door(-18.5, 1.8, 2.5)],
    s: [door(-18.5, 1.8, 2.5)],
    w: [door(-12.8, 2.0, 2.5), win(-16.8, -14.8), win(-10.8, -9.0)],
    e: [win(-15.5, -11.0)],
    inner: 'plasterInner',
    roof: 'corr',
    floor: 'bunkerFloor',
  });
  k.aabb(-20.6, 3.55, -18.2, -16.4, 3.6, -7.6, 'camoNet', { collide: false });
  ceilingLamp(k, -18.5, -12.9, 3.2, 8);

  // C2 West Coastal Watch-Post (flush against west outline x = -32.4, px 124..144, 240..274)
  room(k, -32.4, -4.0, -27.6, 4.4, 3.2, 'bunker', {
    n: [win(-31.2, -28.8)],
    s: [win(-31.2, -28.8)],
    w: [],
    e: [door(0.2, 2.2, 2.6), win(-3.0, -1.5), win(1.9, 3.4)],
    inner: 'bunkerDark',
    roof: 'bunker',
    floor: 'bunkerFloor',
  });
  k.box(0.8, 1.1, 2.2, 'console', -31.6, 0, 0.2); // flush against west interior wall
  ceilingLamp(k, -30.0, 0.2, 3.2, 8);

  // C2 Terracotta-Roofed Cuban Villa ("small building right of flag A", px 162..198, 242..294)
  room(k, -22.6, -3.4, -15.4, 9.6, 3.6, 'plaster', {
    n: [door(-19.0, 2.0, 2.6)],
    s: [door(-19.0, 2.0, 2.6)],
    w: [door(-0.4, 2.0, 2.6), door(6.2, 2.0, 2.6), win(1.8, 4.2)],
    e: [door(3.0, 2.0, 2.6), win(-2.0, 0.4), win(5.8, 8.0)],
    inner: 'plasterInner',
    roof: 'tiles',
    roofH: 0.35,
    floor: 'bunkerFloor',
  });
  // Interior partition wall with wide central doorway (non-overlapping with exterior walls).
  k.wall('x', -22.25, -15.75, 3.0, 0, 3.6, 0.25, 'plasterInner', [door(-19.0, 2.2, 2.6)]);
  // Dr. Richtofen bookshelf & table flush against interior east wall (BO1 Crisis trivia!).
  k.aabb(-16.25, 0, -2.6, -15.75, 2.2, -0.4, 'wood');
  k.aabb(-22.25, 0, 7.4, -20.6, 0.85, 9.25, 'wood');
  ceilingLamp(k, -19.0, -0.2, 3.6, 9);
  ceilingLamp(k, -19.0, 6.4, 3.6, 9);

  // Parked tan Cuban jeep in the wide C2 courtyard (x = -25.4, z = 6.2; >= 2.2 m clear from Villa & perimeter).
  jeep(k, -25.4, 6.6, 'jeepTan');
  // C2/D2 South Courtyard concrete L-wall cover (px 150..176, 304..316).
  k.aabb(-25.8, 0, 12.6, -20.0, 1.15, 13.3, 'bunker');
  k.aabb(-25.8, 0, 13.3, -25.1, 1.15, 15.6, 'bunker');
  lampPost(k, -26.8, -6.5);
  lampPost(k, -20.5, 11.4);
}

// ---------------------------------------------------------------------------------------------
// B4 East Coastal Cove (px 318..362, 158..210)
// ---------------------------------------------------------------------------------------------

function eastCove(k: MapKit): void {
  // Elevated sandbag outpost overlooking the northern lane and B4 coastal cliff.
  sandbag(k, 21.0, -21.2, 24.8, -20.4, 0, 1.05);
  crate(k, 24.4, -16.8, 1.15);
  palm(k, 25.8, -21.5, 8.0, 0, false);
  palm(k, 16.5, -17.0, 7.6, 0, false);
  lampPost(k, 20.5, -13.0);
}

// ---------------------------------------------------------------------------------------------
// Central Coastal Concrete Bunker Complex (C3 / C4: ground missile room + elevated roof y 3.6 m)
// ---------------------------------------------------------------------------------------------

function centralBunker(k: MapKit): void {
  const x0 = -4.0;
  const xMid = 6.0;
  const x1 = 26.8; // flush against east C4 outline!
  const z0 = -6.0;
  const z1 = 7.0;
  const H = L.upper - 0.3; // 3.3 m wall height, strictly under the 3.3..3.6 roof slab!
  const t = 0.4;

  // Outer brutalist concrete walls (N/S full span, W/E inset by t -> zero overlapping corners).
  k.wall('x', x0, x1, z0 + t / 2, 0, H, t, 'bunker', [
    win(-3.0, -1.2, 1.1, 2.2),
    door(0.6, 2.4, 2.7),
    win(2.8, 5.0, 1.1, 2.2),
    win(7.6, 11.2, 1.1, 2.2),
    door(16.5, 2.6, 2.7),
    win(20.0, 23.6, 1.1, 2.2),
  ], { faceMats: { pz: 'bunkerDark' } });

  k.wall('x', x0, x1, z1 - t / 2, 0, H, t, 'bunker', [
    win(-3.0, -1.0, 1.1, 2.2),
    door(1.0, 2.6, 2.7),
    win(3.2, 5.2, 1.1, 2.2),
    win(7.6, 10.6, 1.1, 2.2),
    door(20.0, 2.6, 2.7),
    win(23.0, 25.4, 1.1, 2.2),
  ], { faceMats: { nz: 'bunkerDark' } });

  k.wall('z', z0 + t, z1 - t, x0 + t / 2, 0, H, t, 'bunker', [
    win(-4.8, -2.4, 1.1, 2.2),
    door(0.5, 2.4, 2.7),
    win(3.4, 5.6, 1.1, 2.2),
  ], { faceMats: { px: 'bunkerDark' } });

  // East wall (x1 = 26.8): large barred observation window looking east into the Hidden Warhead Warehouse!
  k.wall('z', z0 + t, z1 - t, x1 - t / 2, 0, H, t, 'bunker', [
    win(-3.2, 4.2, 1.0, 2.6),
  ], { faceMats: { nx: 'bunkerDark' } });
  k.wallDecal(7.4, 1.6, 'fence', x1 - t / 2, 1.0, 0.5, -PI / 2, { seg: 3 });

  // Interior dividing wall separating West Command Vestibule from East Missile Warhead Room (Dom B).
  k.wall('z', z0 + t, z1 - t, xMid, 0, H, 0.35, 'bunkerDark', [door(0.5, 3.2, 2.7), door(-3.6, 2.0, 2.6)]);

  // Ground floor concrete slab decal (inside walls).
  k.flatDecal(x1 - x0 - 2 * t, z1 - z0 - 2 * t, 'bunkerFloor', (x0 + x1) / 2, 0.02, (z0 + z1) / 2, { seg: 6 });

  // Elevated Concrete Bunker Roof Deck (strictly y = 3.3 .. 3.6, zero overlap with walls!).
  k.aabb(x0, H, z0, x1, L.upper, z1, 'bunker', { faceMats: { ny: 'bunkerDark' } });

  // Interior props: West Command Post consoles & screens (flush against dividing wall / corner).
  k.aabb(3.4, 0, -5.6, 5.8, 1.05, -4.6, 'console', { faceMats: { py: 'steel' } });
  k.aabb(3.4, 1.05, -5.6, 5.8, 2.45, -5.3, 'steelDark', { faceMats: { pz: 'screens' } });
  k.aabb(-3.6, 0, 5.4, -1.2, 1.0, 6.6, 'console', { faceMats: { py: 'steel' } });

  // East Missile Room (C4): iconic open nuclear warhead on a steel cradle + control banks (flush on N wall).
  warheadProp(k, 16.2, 0.5, 0, 'z', true);
  k.aabb(7.2, 0, -5.6, 13.4, 1.05, -4.7, 'console', { faceMats: { py: 'steel' } });
  k.aabb(8.2, 1.05, -5.6, 12.6, 2.5, -5.3, 'steelDark', { faceMats: { pz: 'screens' } });
  crate(k, 23.6, -4.8, 1.15);
  crate(k, 23.6, 5.6, 1.15);

  // Bunker interior lighting.
  ceilingLamp(k, 1.0, 0.5, H, 11);
  ceilingLamp(k, 11.5, 0.5, H, 12, [1.25, 1.05, 0.78]);
  ceilingLamp(k, 20.8, 0.5, H, 12, [1.25, 0.96, 0.72]);

  // Scenic out-of-bounds Hidden Nuclear Warhead Warehouse visible through the east C4 viewing window!
  const wx0 = 27.4;
  const wx1 = 41.0;
  k.aabb(wx0, -0.4, -7.0, wx1, 0, 8.0, 'bunkerFloor', { collide: false, hide: ['ny'] });
  k.aabb(wx0, 5.4, -7.0, wx1, 5.8, 8.0, 'bunkerDark', { collide: false });
  k.aabb(wx1, 0, -7.0, wx1 + 0.4, 5.4, 8.0, 'bunker', { collide: false });
  k.aabb(wx0, 0, -7.4, wx1 + 0.4, 5.4, -7.0, 'bunker', { collide: false });
  k.aabb(wx0, 0, 8.0, wx1 + 0.4, 5.4, 8.4, 'bunker', { collide: false });
  warheadProp(k, 31.5, -3.2, 0, 'x', false);
  warheadProp(k, 31.5, 0.5, 0, 'x', false);
  warheadProp(k, 31.5, 4.2, 0, 'x', false);
  k.light(32.5, 4.4, 0.5, [1.5, 0.85, 0.45], 16, 'lamp');

  // --- TWO BROAD CONCRETE STAIRCASES UP TO THE BUNKER ROOF DECK (y = 0 -> 3.6) ---
  // 1) North-West stairs (flush against north bunker wall z0 = -6.0, climbing east +x, width 2.2 m, run 6.0 m).
  k.stairs(-2.0, 0, z0 - 2.2, 4.0, L.upper, z0, '+x', 'stairs', 16);
  // Top landing platform flush against north bunker wall (x 4.0..6.6, z -8.2..-6.0, strictly non-overlapping).
  k.aabb(4.0, H, z0 - 2.2, 6.6, L.upper, z0, 'bunker', { faceMats: { ny: 'bunkerDark' } });
  k.box(0.35, H, 0.35, 'bunkerDark', 6.4, 0, z0 - 2.0);
  railing(k, 4.0, z0 - 2.2, 6.6, z0 - 2.2, L.upper, 1.0, false);

  // 2) South-East stairs (flush against south bunker wall z1 = 7.0, climbing west -x, width 2.2 m, run 6.0 m).
  k.stairs(10.0, 0, z1, 16.0, L.upper, z1 + 2.2, '-x', 'stairs', 16);
  // Top landing platform flush against south bunker wall (x 7.4..10.0, z 7.0..9.2).
  k.aabb(7.4, H, z1, 10.0, L.upper, z1 + 2.2, 'bunker', { faceMats: { ny: 'bunkerDark' } });
  k.box(0.35, H, 0.35, 'bunkerDark', 7.6, 0, z1 + 2.0);
  railing(k, 7.4, z1 + 2.2, 10.0, z1 + 2.2, L.upper, 1.0, false);

  // --- BUNKER ROOF DECK (y = 3.6 m): parapets with wide drop edges, sandbags, vent hatch & coastal radar ---
  const pH = 1.05;
  // North parapet segments (leaving wide open stair entrance x 4.0..6.8 AND open drop edge x 13.0..17.5!).
  k.aabb(x0, L.upper, z0, 3.8, L.upper + pH, z0 + 0.35, 'bunker');
  k.aabb(7.0, L.upper, z0, 13.0, L.upper + pH, z0 + 0.35, 'bunker');
  k.aabb(17.5, L.upper, z0, x1, L.upper + pH, z0 + 0.35, 'bunker');
  // South parapet segments (leaving open drop edge x -1.0..+3.5 AND wide stair entrance x 7.2..10.2!).
  k.aabb(x0, L.upper, z1 - 0.35, -1.0, L.upper + pH, z1, 'bunker');
  k.aabb(3.5, L.upper, z1 - 0.35, 7.2, L.upper + pH, z1, 'bunker');
  k.aabb(10.2, L.upper, z1 - 0.35, 19.5, L.upper + pH, z1, 'bunker');
  // West parapet segments (leaving 3.6 m wide central drop edge z -1.5..+2.1!).
  k.aabb(x0, L.upper, z0 + 0.35, x0 + 0.35, L.upper + pH, -1.5, 'bunker');
  k.aabb(x0, L.upper, 2.1, x0 + 0.35, L.upper + pH, z1 - 0.35, 'bunker');
  // East solid parapet along perimeter edge (keeps roof sightlines clean).
  k.aabb(x1 - 0.35, L.upper, z0 + 0.35, x1, L.upper + pH, z1 - 0.35, 'bunker');

  // Roof tactical cover: concrete vent shaft hatch (C3 square on overhead) + sandbag bunkers.
  k.aabb(7.8, L.upper, -1.2, 10.6, L.upper + 1.05, 1.6, 'bunkerDark', { faceMats: { py: 'grate' } });
  sandbag(k, -1.2, -3.2, 2.4, -2.4, L.upper, 1.0);
  sandbag(k, 13.5, 2.8, 17.0, 3.6, L.upper, 1.0);
  crate(k, 1.2, 2.8, 1.1, L.upper);

  // Coastal Radar Dish & Mast on the east bunker roof (iconic coastal military landmark!).
  k.aabb(21.4, L.upper, -2.4, 24.4, L.upper + 1.6, 0.6, 'bunkerDark');
  k.cyl(0.28, 3.8, 8, 'steel', 22.9, L.upper + 3.5, -0.9, { collide: false });
  k.cyl(2.1, 0.35, 12, 'dish', 22.9, L.upper + 5.6, -1.6, { axis: 'z', collide: false });
  k.trim(0.18, 0.18, 1.6, 'steelDark', 22.9, L.upper + 5.6, -2.5);
  k.glow(22.9, L.upper + 7.6, -0.9, [1.0, 0.22, 0.16], 1.3, 'beacon', true);
  k.light(22.9, L.upper + 7.2, -0.9, [1.2, 0.25, 0.18], 6, 'beacon');
  k.light(11.0, L.upper + 3.2, 0.5, [1.1, 1.02, 0.86], 12, 'lamp');
}

// ---------------------------------------------------------------------------------------------
// Main Two-Storey Cuban HQ Building (D2 / D3, px 184..252, 318..374)
// ---------------------------------------------------------------------------------------------

function mainHQ(k: MapKit): void {
  const x0 = -16.2;
  const x1 = 0.4;
  const z0 = 16.4;
  const z1 = 30.4;
  const gH = L.upper - 0.3; // 3.3 m
  const uH = L.hqRoof - 0.3 - L.upper; // 3.5 m (walls y = 3.6..7.1, roof y = 7.1..7.4)

  // --- Ground Floor (y = 0 .. 3.3) ---
  room(k, x0, z0, x1, z1, gH, 'plaster', {
    n: [door(-11.0, 2.2, 2.6), door(-4.0, 2.2, 2.6), win(-8.4, -6.2)],
    s: [door(-10.5, 2.2, 2.6), door(-3.5, 2.2, 2.6), win(-7.8, -5.8)],
    w: [door(24.8, 2.2, 2.6), win(18.0, 20.6), win(27.2, 29.0)],
    e: [door(20.0, 2.4, 2.6), door(26.8, 2.4, 2.6), win(22.2, 24.6)],
    inner: 'plasterInner',
    roof: null,
    floor: 'bunkerFloor',
  });
  // Interior ground divider with wide central archway.
  k.wall('z', z0 + T, z1 - T, -8.0, 0, gH, 0.28, 'plasterInner', [door(23.4, 2.8, 2.6)]);
  // Ground floor cover: radio table & crates flush against walls.
  k.aabb(-7.85, 0, 17.0, -5.8, 0.9, 18.2, 'wood');
  k.aabb(-15.85, 0, 28.4, -13.6, 1.0, 30.05, 'console', { faceMats: { py: 'steel' } });
  crate(k, -0.7, 17.5, 1.1);
  ceilingLamp(k, -12.0, 23.4, gH, 10);
  ceilingLamp(k, -4.0, 23.4, gH, 10);

  // --- 2nd Floor Slab (y = 3.3 .. 3.6) partitioned cleanly around the NW stairwell cutout ---
  // Stairwell opening: x in [-15.85, -13.85], z in [17.4, 23.8].
  k.aabb(x0, gH, z0, x1, L.upper, 17.4, 'concrete', { faceMats: { ny: 'bunkerDark' } });
  k.aabb(-13.85, gH, 17.4, x1, L.upper, 23.8, 'concrete', { faceMats: { ny: 'bunkerDark' } });
  k.aabb(x0, gH, 23.8, x1, L.upper, z1, 'concrete', { faceMats: { ny: 'bunkerDark' } });
  // Thin west rim outside the stairwell so the exterior wall sits cleanly on slab.
  k.aabb(x0, gH, 17.4, -15.85, L.upper, 23.8, 'concrete', { faceMats: { ny: 'bunkerDark' } });

  // Interior West Staircase: climbs south (+z) from z 18.0 -> 23.8 (run 5.8 m >= 1.6 * rise, width 1.9 m!).
  k.stairs(-15.8, 0, 18.0, -13.9, L.upper, 23.8, '+z', 'stairs', 16);
  railing(k, -13.85, 17.4, -13.85, 23.8, L.upper, 1.0, true);

  // --- East Covered Veranda & Exterior Staircase up to 2nd Floor Balcony ---
  // Balcony deck (x 0.4..3.4, z 16.8..23.8, strictly non-overlapping with main slab x0..0.4!).
  k.aabb(x1, gH, 16.8, 3.4, L.upper, 23.8, 'planks', { faceMats: { ny: 'wood' } });
  // Exterior stairs climbing north (-z) from z 29.6 -> 23.8 onto the balcony (width 2.0 m, run 5.8 m).
  k.stairs(1.0, 0, 23.8, 3.0, L.upper, 29.6, '-z', 'stairs', 16);
  // Veranda posts along east edge (x = 3.25) and roof canopy over north veranda.
  for (const z of [17.0, 20.4, 23.6]) k.box(0.24, gH, 0.24, 'wood', 3.25, 0, z);
  // Balcony railing on north side only — east side stays open as a clean drop-off onto Convoy Road!
  railing(k, x1, 16.8, 3.4, 16.8, L.upper, 1.0, false);

  // --- 2nd Floor Walls (y = 3.6 .. 7.1) & Terracotta Tiled Roof (y = 7.1 .. 7.4) ---
  room(k, x0, z0, x1, z1, uH, 'plaster', {
    y0: L.upper,
    n: [win(-13.6, -10.0), win(-7.0, -2.4)],
    s: [win(-13.2, -9.6), win(-6.6, -2.4)],
    w: [win(25.2, 28.4)],
    e: [door(20.4, 2.2, 2.6), win(24.4, 28.4)],
    inner: 'plasterInner',
    roof: null,
  });
  // Terracotta tiled roof with two authentic battle-damaged roof skylights (3 non-overlapping roof bands).
  const rY0 = L.hqRoof - 0.3;
  k.aabb(x0 - 0.25, rY0, z0 - 0.25, x1 + 0.25, L.hqRoof, 21.4, 'tiles', { faceMats: { ny: 'wood' } });
  k.aabb(x0 - 0.25, rY0, 21.4, -10.5, L.hqRoof, 25.0, 'tiles', { faceMats: { ny: 'wood' } });
  k.aabb(-7.5, rY0, 21.4, -4.5, L.hqRoof, 25.0, 'tiles', { faceMats: { ny: 'wood' } });
  k.aabb(-1.5, rY0, 21.4, x1 + 0.25, L.hqRoof, 25.0, 'tiles', { faceMats: { ny: 'wood' } });
  k.aabb(x0 - 0.25, rY0, 25.0, x1 + 0.25, L.hqRoof, z1 + 0.25, 'tiles', { faceMats: { ny: 'wood' } });
  // Exposed timber rafters across the two battle-damaged roof holes (render only).
  for (const x of [-9.5, -8.5, -3.5, -2.5]) k.trim(0.16, 0.18, 3.6, 'wood', x, rY0 + 0.08, 23.2);

  // 2nd floor cover (sandbags & crate by windows).
  sandbag(k, -6.4, 17.2, -3.2, 17.9, L.upper, 1.0);
  crate(k, -4.2, 27.6, 1.1, L.upper);
  ceilingLamp(k, -8.0, 20.4, rY0, 10);
  ceilingLamp(k, -6.0, 27.2, rY0, 10);
}

// ---------------------------------------------------------------------------------------------
// Rocket-Head Warehouse / Battle-Damaged Missile Shed (D3 / E3, loading screen left foreground!)
// ---------------------------------------------------------------------------------------------

function rocketHangar(k: MapKit): void {
  const x0 = -4.4; // flush against west E3 outline!
  const x1 = 4.2;
  const z0 = 38.0;
  const z1 = 49.0;
  const H = 4.5;

  // Main shed body with blown-out upper south-east opening & wide double doors onto Convoy Road.
  room(k, x0, z0, x1, z1, H, 'plaster', {
    n: [door(-0.2, 2.4, 2.8), win(-3.4, -2.0)],
    s: [door(0.2, 2.4, 2.8), win(-3.4, -1.8, 1.0, 3.4)],
    w: [door(40.2, 2.2, 2.8)], // connects straight into west wing!
    e: [door(43.5, 3.0, 3.0), win(39.0, 41.2, 1.1, 2.8), win(46.0, 48.2, 1.2, 3.8)],
    inner: 'bunkerDark',
    roof: null,
    floor: 'bunkerFloor',
  });
  // Half-torn corrugated metal roof & exposed dark steel roof beams (matching Bare Load Screen Crisis BO.jpg!).
  k.aabb(x0 - 0.15, H, z0 - 0.15, x1 + 0.15, H + 0.25, 44.6, 'corrRust', { faceMats: { ny: 'steelDark' } });
  for (const z of [45.6, 47.0, 48.2]) k.trim(x1 - x0, 0.22, 0.2, 'steelDark', (x0 + x1) / 2, H + 0.02, z);

  // West wing alcove (E2/E3, px 208..232, 396..418 -> x -10.6..-4.4, z 36.6..42.2).
  room(k, -10.6, 36.6, x0, 42.2, 3.6, 'plaster', {
    n: [door(-7.6, 2.2, 2.6)],
    s: [win(-9.4, -5.8)],
    w: [win(38.0, 40.8)],
    e: null, // shared wall with main shed
    inner: 'bunkerDark',
    roof: 'corr',
    floor: 'bunkerFloor',
  });

  // Stepped concrete east porch (y = 0 .. 0.22, effortless step!).
  k.aabb(x1, 0, 41.4, x1 + 1.3, 0.22, 45.6, 'concrete');
  // Iconic Cuban flag hanging on the east facade beside the entrance (offset +0.03 m outward!).
  k.wallDecal(1.8, 1.15, 'flag', x1 + 0.03, 2.35, 40.4, PI / 2, { uv: 'raw', seg: 1 });

  // Inside: the rocket nosecone / warhead cradled in the center of the damaged warehouse!
  warheadProp(k, -0.3, 43.5, 0, 'z', true);
  crate(k, -3.5, 47.8, 1.1);
  ceilingLamp(k, 0.0, 42.2, H, 11, [1.35, 0.95, 0.65]);

  // Wrecked dark truck chassis outside the south-east corner (loading screen foreground, >= 2.2 m clear!).
  k.aabb(5.6, 0, 49.4, 7.2, 0.45, 52.8, 'rubber');
  k.aabb(5.6, 0.45, 49.4, 7.2, 1.15, 51.0, 'hullDark');
  k.aabb(5.8, 0.45, 51.0, 7.0, 0.72, 52.8, 'steelDark');
}

// ---------------------------------------------------------------------------------------------
// Main Dirt Convoy Road, Trucks & Cylindrical Water Silo (D3 / E3)
// ---------------------------------------------------------------------------------------------

function convoyRoad(k: MapKit): void {
  // Four convoy vehicles traced directly from Map Crisis BO.png & Bare Load Screen Crisis BO.jpg.
  // Every vehicle has >= 2.4 m walkable clearance on all sides!
  cargoTruck(k, 12.2, 19.8, 1);   // North road cargo truck (D3)
  cargoTruck(k, 8.8, 29.0, 1);    // Mid road cargo truck (D3)
  jeep(k, 8.2, 39.2, 'jeepTan');  // Center tan jeep (E3, center of loading screen)
  cargoTruck(k, 13.4, 45.2, 1);   // South road cargo truck (E3, right foreground of loading screen)

  // Iconic cylindrical wooden/steel water tank / silo (D3/D4, px 310, 370 -> x 15.0, z 29.5).
  // Clearance: x = 15.0, r = 1.65 -> east edge 16.65 (2.15 m clear from East Hangar 18.8!),
  // west edge 13.35 (3.4 m clear from Mid Truck 9.95!).
  k.cyl(1.65, 5.8, 12, 'planks', 15.0, 2.9, 29.5);
  k.cyl(1.75, 0.35, 12, 'tin', 15.0, 5.95, 29.5, { collide: false });
  k.cyl(1.7, 0.16, 12, 'steelDark', 15.0, 1.5, 29.5, { collide: false });
  k.cyl(1.7, 0.16, 12, 'steelDark', 15.0, 4.2, 29.5, { collide: false });

  // Road floodlights.
  lampPost(k, 5.0, 18.0);
  lampPost(k, 17.6, 23.0);
  lampPost(k, 17.6, 42.0);
}

// ---------------------------------------------------------------------------------------------
// East Missile Assembly Hangar & Tall Brick Chimney Balcony (D4 / E4)
// ---------------------------------------------------------------------------------------------

function eastHangar(k: MapKit): void {
  const x0 = 18.8;
  const x1 = 30.4; // flush against east outline!
  const z0 = 24.5;
  const z1 = 43.5;
  const H = 6.2;
  const C = L.catwalk; // 3.4 m

  // Main industrial corrugated assembly hall.
  room(k, x0, z0, x1, z1, H, 'corr', {
    n: [door(24.5, 2.8, 3.0), win(20.0, 22.0, 4.2, 5.4)],
    s: [door(25.8, 2.8, 3.0), door(20.8, 2.2, 2.4, C)], // upper south door onto Chimney Balcony!
    w: [
      door(28.0, 3.0, 3.0),
      door(38.5, 3.0, 3.0),
      win(31.8, 35.0, 1.1, 2.5),
      win(26.2, 30.0, C + 0.9, C + 2.1),
      win(33.0, 37.5, C + 0.9, C + 2.1),
    ],
    e: [],
    inner: 'bunkerDark',
    roof: 'corrRust',
    roofH: 0.3,
    floor: 'bunkerFloor',
  });

  // Interior West Steel Catwalk (y = 3.4 m) & Interior Staircase up to it (run 5.4 m, rise 3.4 m, width 1.9 m).
  k.aabb(x0 + T, C - 0.25, z0 + T, 22.2, C, z1 - T, 'grate', { faceMats: { ny: 'steelDark' } });
  k.aabb(22.2, C - 0.25, 31.6, 24.6, C, 34.0, 'grate', { faceMats: { ny: 'steelDark' } });
  k.stairs(22.6, 0, 26.2, 24.5, C, 31.6, '+z', 'stairs', 15);
  for (const z of [26.0, 35.5, 42.5]) k.box(0.22, C - 0.25, 0.22, 'steelDark', 22.05, 0, z);
  railing(k, 22.2, 24.85, 22.2, 31.6, C, 1.0, true);
  railing(k, 22.2, 34.0, 22.2, 43.15, C, 1.0, false); // open south drop edge inside hangar!

  // Industrial cargo container & crates inside the east bay (flush against east wall).
  k.aabb(27.2, 0, 29.0, 30.0, 2.5, 35.2, 'containerGreen');
  crate(k, 29.2, 38.0, 1.2);
  ceilingLamp(k, 24.6, 29.0, H, 12);
  ceilingLamp(k, 24.6, 38.5, H, 12);

  // --- ICONIC TALL BRICK CHIMNEY & WALKABLE STEEL BALCONY (E4, px 328, 432 -> x 21.5, z 46.8) ---
  // Tall cylindrical brick smokestack (r = 1.65 m, h = 16.5 m) rising right out of the balcony center!
  const cx = 21.5;
  const cz = 46.8;
  k.cyl(1.65, 16.5, 14, 'brick', cx, 8.25, cz);
  k.cyl(1.82, 0.45, 14, 'bunkerDark', cx, 0.225, cz, { collide: false });
  k.cyl(1.8, 0.35, 14, 'steelDark', cx, 16.4, cz, { collide: false });

  // 4-slab steel balcony (y = 3.4 m) wrapping cleanly around the chimney (x 18.4..24.6, z 43.5..49.8)
  // leaving center shaft cutout x 19.8..23.2, z 45.1..48.5 — zero z-fighting, full 360 walkaround!
  k.aabb(18.4, C - 0.25, 43.5, 24.6, C, 45.1, 'grate', { faceMats: { ny: 'steelDark' } });
  k.aabb(18.4, C - 0.25, 48.5, 24.6, C, 49.8, 'grate', { faceMats: { ny: 'steelDark' } });
  k.aabb(18.4, C - 0.25, 45.1, 19.8, C, 48.5, 'grate', { faceMats: { ny: 'steelDark' } });
  k.aabb(23.2, C - 0.25, 45.1, 24.6, C, 48.5, 'grate', { faceMats: { ny: 'steelDark' } });
  // Four corner steel columns supporting the balcony from y = 0 to y = C - 0.25.
  for (const [px0, pz0] of [[18.55, 43.7], [24.45, 43.7], [18.55, 49.65], [24.45, 49.65]] as const) {
    k.box(0.24, C - 0.25, 0.24, 'steelDark', px0, 0, pz0);
  }
  // Upper canopy posts & open drop-off edges on west/south facing the Convoy Road & Tropas spawn!
  railing(k, 24.6, 43.5, 24.6, 49.8, C, 1.0, true);
  railing(k, 18.4, 49.8, 21.2, 49.8, C, 1.0, false);
  k.light(cx, C + 2.4, cz + 2.0, [1.25, 1.05, 0.78], 10, 'lamp');
}

// ---------------------------------------------------------------------------------------------
// South Compound / Tropas Spawn Defenses (E3 / E4)
// ---------------------------------------------------------------------------------------------

function southCompound(k: MapKit): void {
  // Defensive sandbags & military container at the south staging road (well cleared >= 2.5 m).
  sandbag(k, 14.5, 53.8, 18.5, 54.6, 0, 1.05);
  sandbag(k, 1.0, 54.4, 5.2, 55.2, 0, 1.05);
  // Concrete blast wall hugging the SE curved perimeter in E4 (render + cover).
  k.aabb(24.5, 0, 52.8, 28.0, 2.2, 53.5, 'bunker');
  crate(k, 22.2, 55.0, 1.15);
  lampPost(k, 10.5, 55.2);
  lampPost(k, 22.8, 52.2);
  palm(k, 26.2, 51.0, 8.2, 0, false);
}

// ---------------------------------------------------------------------------------------------
// Scenic Coastal & Jungle Backdrop (out of bounds: Caribbean sea, Easter egg island, jungle hills)
// ---------------------------------------------------------------------------------------------

function backdrop(k: MapKit): void {
  // Distant tropical Cuban hills encircling the eastern, southern, and south-western horizon.
  k.backdropRing('hills', 155, 12, 92, 44, -2, 0.4);
  // Distant coastal boulders in the north Caribbean surf (render only).
  for (const [x, z, w, h, d] of [
    [-46, -68, 10, 4.5, 8],
    [-34, -84, 14, 6.2, 10],
    [22, -76, 12, 5.4, 9],
    [42, -62, 16, 7.5, 12],
    [-52, -26, 12, 5.5, 10],
  ] as const) {
    k.box(w, h, d, 'rock', x, -1.2, z, { collide: false, faceMats: { py: 'rockTop' } });
  }
  // BO1 Crisis Easter Egg: tiny sandy island north out at sea with a wooden table, chair & palm!
  k.aabb(-10.0, -1.0, -101.5, -2.5, 0.4, -95.5, 'sand', { collide: false, hide: ['ny'] });
  k.box(1.4, 0.85, 0.9, 'wood', -6.2, 0.4, -98.5, { collide: false });
  k.box(0.55, 0.55, 0.55, 'wood', -7.4, 0.4, -98.5, { collide: false });
  palm(k, -4.2, -97.0, 7.2, 0.4, false);

  // Outer coastal jungle cliffs & palm groves ringing the inland perimeter (east, south, SW).
  const ringPalms: [number, number, number][] = [
    [40, -45, 9], [42, -28, 10], [44, -8, 9.5], [44, 16, 10], [42, 38, 9], [38, 56, 10],
    [20, 68, 9.5], [0, 68, 9], [-16, 62, 10], [-28, 44, 9], [-38, 22, 10], [-40, 2, 9],
  ];
  for (const [x, z, h] of ringPalms) palm(k, x, z, h, 0, false);
  // Lush hillside ridges east & south-west (render only).
  for (const [x0, z0, x1, z1, h] of [
    [38, -46, 56, -12, 9],
    [44, -4, 62, 52, 11],
    [-56, 12, -38, 54, 10],
    [-26, 64, 34, 82, 9],
  ] as const) {
    k.aabb(x0, -1, z0, x1, h, z1, 'rock', { collide: false, hide: ['ny'], faceMats: { py: 'foliage' } });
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

  // ---- Spawns (all inside CRISIS_OUTLINE, exact floor height, >= 1.2 m clear) ----
  const sp = (x: number, y: number, z: number, yaw = 0): SpawnPoint => ({ x, y, z, yaw });

  // Team 0 (Op 40): 10 spawns on the North Beach landing zone (A2/A3, facing south +z = PI).
  const team0Coords: [number, number][] = [
    [-12.0, -54.0], [-8.2, -55.0], [1.5, -54.5], [5.5, -54.0], [9.5, -54.0],
    [-12.5, -49.5], [1.8, -49.5], [6.2, -49.5], [10.5, -46.5], [-16.0, -45.5],
  ];
  const team0 = team0Coords.map(([x, z]) => sp(x, crisisGroundLevel(x, z), z, PI));

  // Team 1 (Tropas): 10 spawns on the South Compound road & staging yard (E3/E4, facing north = 0).
  const team1Coords: [number, number][] = [
    [-1.0, 52.0], [2.5, 52.5], [9.0, 52.0], [12.5, 53.0], [16.5, 51.5],
    [1.0, 56.5], [6.0, 56.5], [10.5, 56.5], [15.5, 56.5], [20.5, 55.5],
  ];
  const team1 = team1Coords.map(([x, z]) => sp(x, 0, z, 0));

  // FFA: 18 spawns across every zone including Bunker Roof, Main HQ 2nd Floor, Chimney Balcony & Beach.
  const ffaAt: [number, number, number][] = [
    [-10.0, crisisGroundLevel(-10.0, -52.0), -52.0], // North Beach shallows
    [7.5, 0, -41.0],                                  // North-East Beach
    [-25.5, 0, -21.0],                                // West Beach Lane
    [-1.0, 0, -24.0],                                 // Center Jungle Canyon
    [23.0, 0, -18.0],                                 // B4 East Cove
    [-26.0, 0, -8.5],                                 // B2 Barracks Yard
    [-19.0, 0, 0.0],                                  // C2 Cuban Villa
    [-24.5, 0, 15.5],                                 // D2 West Courtyard
    [1.0, 0, 0.5],                                    // Central Bunker West Vestibule
    [12.0, 0, 2.5],                                   // Central Bunker Missile Room
    [4.0, L.upper, 0.5],                              // Central Bunker Roof Deck (y 3.6)
    [15.0, L.upper, -2.0],                            // Central Bunker Roof East (y 3.6)
    [-11.5, 0, 23.0],                                 // Main HQ Ground Floor
    [-5.0, L.upper, 21.0],                            // Main HQ 2nd Floor (y 3.6)
    [11.5, 0, 12.5],                                  // Bunker-Road Crossroads
    [0.0, 0, 40.5],                                   // Rocket-Head Warehouse
    [25.0, 0, 38.5],                                  // East Missile Hangar
    [21.5, L.catwalk, 44.3],                          // Brick Chimney Balcony (y 3.4)
  ];
  const ffa = ffaAt.map(([x, y, z]) => sp(x, y, z, yawTo(x, z, 6, 0)));

  // S&D spawns: 8 Attackers (Op 40 on North Beach), 8 Defenders (Tropas in South Compound).
  const attackers = team0.slice(0, 8);
  const defenders = team1.slice(0, 8);

  // ---- Objectives ----
  const P = (id: string, x: number, y: number, z: number, radius: number, team?: 0 | 1): ObjectivePoint =>
    team === undefined ? { id, x, y, z, radius } : { id, x, y, z, radius, team };

  // Domination: A on Op 40 north side (NW Jungle/Barracks entrance), B inside Central Bunker C4
  // warhead room (~51 m from both team spawns!), C in South Convoy Courtyard (Tropas side).
  const dom = [
    P('A', -15.5, 0, -26.0, 3),
    P('B', 11.5, 0, 0.5, 3),
    P('C', 9.5, 0, 35.0, 3),
  ];

  // S&D: A inside Central Bunker Missile Room (> 48 m from attackers), B in Rocket Hangar Courtyard (> 82 m).
  const sd = [
    P('A', 12.0, 0, 3.0, 1.6, 1),
    P('B', 5.8, 0, 34.5, 1.6, 1),
  ];

  // HQ: 8 rotating hardpoints across landmarks & upper decks.
  const hq = [
    P('hq1', 11.5, 0, 0.5, 3.2),          // Central Bunker Missile Room
    P('hq2', 4.5, L.upper, 0.5, 3.0),     // Central Bunker Roof Deck
    P('hq3', -4.0, 0, 23.4, 3.0),         // Main HQ Ground Floor
    P('hq4', -5.5, L.upper, 22.0, 2.8),   // Main HQ 2nd Floor
    P('hq5', -19.0, 0, 6.2, 2.8),         // C2 Cuban Villa
    P('hq6', 23.0, 0, -18.0, 3.0),        // B4 East Coastal Cove
    P('hq7', 24.5, 0, 37.5, 3.0),         // East Missile Hangar
    P('hq8', 0.5, 0, -41.5, 3.2),         // North Beach Landing Zone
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
      hot(0.5, 0, -41.5),                // North Beach
      hot(-18.0, 0.12, -51.0),           // Timber Dock
      hot(-15.5, 0, -26.0),              // NW Jungle / Dom A
      hot(-1.0, 0, -22.0),               // Center Jungle Canyon
      hot(23.0, 0, -18.0),               // B4 East Cove
      hot(-18.5, 0, -13.0),              // B2 Long Camo Barracks
      hot(-19.0, 0, 1.0),                // C2 Cuban Villa
      hot(-25.0, 0, 14.5),               // West Courtyard
      hot(1.0, 0, 0.5),                  // Central Bunker Vestibule
      hot(11.5, 0, 0.5),                 // Central Bunker Warhead Room (Dom B)
      hot(4.5, L.upper, 0.5),            // Central Bunker Roof West
      hot(15.0, L.upper, -1.0),          // Central Bunker Roof East
      hot(-4.0, 0, 23.4),                // Main HQ Ground Floor
      hot(-5.5, L.upper, 22.0),          // Main HQ 2nd Floor
      hot(1.8, L.upper, 20.5),           // Main HQ East Balcony
      hot(9.5, 0, 35.0),                 // Main Convoy Road / Dom C
      hot(0.0, 0, 41.5),                 // Rocket-Head Warehouse
      hot(24.5, 0, 37.5),                // East Missile Hangar
      hot(21.5, L.catwalk, 44.3),        // Brick Chimney Balcony
    ],
  };
}
