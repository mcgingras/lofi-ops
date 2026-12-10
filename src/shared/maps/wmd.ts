/**
 * WMD (recreation of Black Ops 1's WMD, `mp_russianbase`: the abandoned Soviet Nova 6 chemical
 * facility on snowy Mount Yamantau; owner: the wmd map). Traced from the BO1 Prima colour overhead
 * with its A1..E5 grid (512 px, `Map_WMD_BO.png`), cross-checked against the BO1 minimap, bird's-eye
 * screenshot and loading screen; see docs/maps/wmd-reference.md.
 *
 * Coordinates are written in overhead pixels and converted with `px`/`pz` (0.27 m per pixel, origin
 * at overhead pixel (256, 256)). Metres, +x east, +z south (north is up on the BO1 overhead), yaw 0
 * faces north (-z).
 *
 *   North Compound    A3–A4 (team 0 spawn): concrete blast walls with bent yellow pipe, overhead
 *                     pipe bridge, Pump House, circular Silo Base, north snow yard, twin tall silos
 *                     "1" & "2" towering outside the NE fence
 *   NW Warehouse      B2: snow-roofed industrial bay flanking the north-west corner
 *   West Catwalk      B2–C2: elevated steel pipe bridge (y 3.4) with yellow safety railings & east
 *                     stairs, linked south into the two-storey West Guardhouse & snowy C2 deck
 *   West Loading Dock C1: raised concrete loading dock (y 0.85) with black-and-yellow hazard curb,
 *                     shipping container, covered dock bay; freight railway outside the west fence
 *   Central Processing C3: the iconic two-storey blue-corrugated rail & boiler hall with twin massive
 *                     ringed smokestacks "4" & "3" above the pitched snow roof, open 1F recessed
 *                     rail floor & consoles, 2F diamond-plate catwalk with yellow railings (y 3.6)
 *   Curved Rail Road  B3–C4–D3: sweeping muddy-snowy railway loop with flatbed cable-reel truck,
 *                     weathered wooden fence gap & thick yellow overhead pipe from Building "3"
 *   East Wing "2"     C4–C5: two-storey brick & concrete sniper building with ringed "2", low north
 *                     utility shed with AC unit, stacked twin horizontal fuel tanks, and walkable
 *                     C4 roofed loading deck (y 3.6) beneath the thick rusted overhead pipe
 *   Building 3        D2–D3: brown gabled rail-trench warehouse ("3" & AC unit on east gable,
 *                     rooftop dormer cupola, open 1F recessed rails & barrel platform, 2F balcony)
 *   Sniper Catwalk    D3–D4: elevated metal-grating sniper catwalk & torn-roof conveyor bridge
 *                     (y 3.6) with open pass-through underneath, linking SE stairs & South Hall 2F
 *   South Command     E2–E4 (team 1 spawn): two-storey white-roofed South Command Hall with rooftop
 *                     HVAC units, yellow-railed interior stairs to 2F (y 3.6) opening onto the
 *                     D3–D4 Sniper Catwalk, and wide E4 spawn plaza
 */
import type { Vec3 } from '../math';
import { MapKit, yawTo, type Hole } from './bo-kit';
import { unitVec, type Brush, type MapData, type MaterialDef, type ObjectivePoint, type SpawnPoint } from './types';

const PI = Math.PI;
type P2 = [number, number];
type BrushOpts = Partial<Omit<Brush, 'min' | 'max' | 'mat'>>;

/** Metres per pixel of the 512 px BO1 overhead (`Map_WMD_BO.png`). */
export const WMD_SCALE = 0.27;
/** Overhead pixel x -> world x (metres, +x east). */
export const px = (x: number): number => Math.round((x - 256) * WMD_SCALE * 1000) / 1000;
/** Overhead pixel y -> world z (metres, +z south). */
export const pz = (y: number): number => Math.round((y - 256) * WMD_SCALE * 1000) / 1000;
const pt = (p: P2): P2 => [px(p[0]), pz(p[1])];
const poly = (ps: P2[]): P2[] => ps.map(pt);

/** Key heights (metres). */
export const WMD_LEVELS = {
  /** West sniper catwalk, overhead pipe bridge and West Guardhouse upper floor. */
  bridge: 3.4,
  /** Central Processing upper walkway and East Wing sniper gallery / C4 dock roof. */
  upper: 3.6,
  /** Building 3 (SW Brown Warehouse) upper balcony floor. */
  barracksUpper: 3.4,
  /** Central Processing main eaves height. */
  hallRoof: 7.6,
} as const;
const L = WMD_LEVELS;
const T = 0.3;

export const WMD_BOUNDS = { min: { x: -50, y: -4, z: -60 }, max: { x: 48, y: 36, z: 60 } };

/** Playable outline in 512 px overhead coordinates, clockwise on `Map_WMD_BO.png` (north up). */
export const WMD_OUTLINE_PX: P2[] = [
  [218, 48], [248, 48], [248, 62], [300, 62], [314, 70], [348, 70],
  [354, 76], [348, 86], [350, 96], [360, 102], [370, 96], [374, 92],
  [388, 92], [388, 168], [380, 168], [380, 188], [394, 188], [394, 224],
  [412, 224], [412, 308], [418, 308], [418, 348], [408, 348], [408, 374],
  [370, 374], [364, 368], [352, 368], [352, 422], [342, 422], [342, 468],
  [222, 468], [222, 458], [176, 458], [176, 422], [160, 422], [160, 404],
  [142, 404], [142, 290], [84, 290], [84, 228], [92, 214], [124, 206],
  [124, 168], [148, 168], [148, 128], [218, 128],
];

/** Playable outline in world metres. */
export const WMD_OUTLINE: P2[] = poly(WMD_OUTLINE_PX);

const MATERIALS: Record<string, MaterialDef> = {
  snow: { texture: 'sm_snow', uvMul: [1 / 4, 1 / 4], segment: 4, worldUV: true },
  snowDirty: { texture: 'sm_snowDirty', uvMul: [1 / 4, 1 / 4] },
  pave: { texture: 'sm_pave', tint: 0xe6eaf0, uvMul: [1 / 4, 1 / 4] },
  railRoad: { texture: 'wm_railRoad', uvMul: [1 / 3.2, 1 / 3.2] },
  rails: { texture: 'lc_rails', uvMul: [1 / 2.4, 1 / 2.4] },
  roofSnow: { texture: 'sm_snow', tint: 0xe6ebf2, uvMul: [1 / 4, 1 / 4] },
  brownRoof: { texture: 'wm_brownRoof', uvMul: [1 / 2.8, 1 / 2.8] },
  blueCorr: { texture: 'wm_blueCorr', uvMul: [1 / 2.6, 1 / 2.6] },
  corr: { texture: 'lc_corr', tint: 0x9aa4ae, uvMul: [1 / 2.6, 1 / 2.6] },
  corrDark: { texture: 'lc_corr', tint: 0x6a727a, uvMul: [1 / 2.6, 1 / 2.6] },
  concrete: { texture: 'bo_concrete', tint: 0xb6bac0, uvMul: [1 / 3, 1 / 3] },
  concreteDark: { texture: 'bo_concrete', tint: 0x848a90, uvMul: [1 / 3, 1 / 3] },
  wallWhite: { texture: 'lc_wall', tint: 0xd0d4d8, uvMul: [1 / 3, 1 / 3] },
  brickDark: { texture: 'wm_brickDark', uvMul: [1 / 2.6, 1 / 2.6] },
  panel: { texture: 'wm_panel', uvMul: [1 / 3, 1 / 3] },
  floor: { texture: 'wm_floor', uvMul: [1 / 3, 1 / 3] },
  ceiling: { texture: 'bo_concrete', tint: 0x7e8286, uvMul: [1 / 3, 1 / 3] },
  novaTank: { texture: 'wm_novaTank', uvMul: [1 / 2.4, 1 / 2.4] },
  silo: { texture: 'bo_concrete', tint: 0xc2c6ca, uvMul: [1 / 4, 1 / 4] },
  steel: { texture: 'steel', uvMul: [1 / 2, 1 / 2] },
  steelDark: { texture: 'steel', tint: 0x686e74, uvMul: [1 / 2, 1 / 2] },
  pipe: { texture: 'rust_pipe', uvMul: [1 / 2.2, 1 / 2.2] },
  pipeYellow: { texture: 'rust_pipe', tint: 0xd4a45a, uvMul: [1 / 2.2, 1 / 2.2] },
  grate: { texture: 'sm_grate', uvMul: [1 / 1.6, 1 / 1.6] },
  diamondPlate: { texture: 'wm_diamondPlate', uvMul: [1 / 2, 1 / 2] },
  indoorRails: { texture: 'wm_indoorRails', uvMul: [1 / 2.2, 1 / 2.2] },
  dockCurb: { texture: 'wm_dockCurb', uvMul: [1 / 2.4, 1 / 0.85] },
  woodFence: { texture: 'wm_woodFence', uvMul: [1 / 2.4, 1 / 2.4] },
  rail: { texture: 'sm_rail', side: 'double', uvMul: [1 / 1.2, 1 / 1.1] },
  railYellow: { texture: 'wm_railYellow', side: 'double', uvMul: [1 / 1.2, 1 / 1.1] },
  stairs: { texture: 'rust_stairs', tint: 0x9aa4ae, uvMul: [1 / 1.2, 1 / 1.2] },
  glass: { texture: 'bo_glass', tint: 0xb2c4d0, emissive: 0.14 },
  glassWarm: { texture: 'bo_glass', tint: 0xe2b682, emissive: 0.28 },
  console: { texture: 'sm_console', uvMul: [1 / 2, 1 / 1] },
  screens: { texture: 'sm_screens', emissive: 0.55 },
  crate: { texture: 'crate', uvMul: [1 / 1.2, 1 / 1.2] },
  barrel: { texture: 'barrel', tint: 0x5d7252, uvMul: [2, 1] },
  barrelRed: { texture: 'barrel', tint: 0xa63a2c, uvMul: [2, 1] },
  barrelYellow: { texture: 'barrel', tint: 0xc8a436, uvMul: [2, 1] },
  hazard: { texture: 'hazard', uvMul: [1 / 1.2, 1 / 1.2] },
  sandbag: { texture: 'bo_sandbag', tint: 0xd4d2cc, uvMul: [1 / 1.6, 1 / 0.9] },
  container0: { texture: 'container0', uvMul: [1 / 2.4, 1 / 2.4] },
  container2: { texture: 'container2', uvMul: [1 / 2.4, 1 / 2.4] },
  truck: { texture: 'bo_carpaint', tint: 0x52604c },
  truckBlue: { texture: 'bo_carpaint', tint: 0x4e6478 },
  capsule: { texture: 'bo_carpaint', tint: 0xd8dcd8 },
  wood: { texture: 'crate', tint: 0x9c8264, uvMul: [1 / 1.4, 1 / 1.4] },
  chain: { texture: 'fence', side: 'double' },
  warning: { texture: 'wm_warning', side: 'double', emissive: 0.12 },
  num1: { texture: 'wm_siloNum1', side: 'double' },
  num2: { texture: 'wm_siloNum2', side: 'double' },
  num3: { texture: 'wm_siloNum3', side: 'double' },
  num4: { texture: 'wm_siloNum4', side: 'double' },
  bldgNum3: { texture: 'wm_bldgNum3', side: 'double' },
  wingNum2: { texture: 'wm_wingNum2', side: 'double' },
  pine: { texture: 'sm_pine', side: 'double' },
  mountains: { texture: 'sm_mountains', side: 'double', fog: false, tint: 0xd6dce4 },
  mountainsFar: { texture: 'sm_mountains', side: 'double', fog: false, tint: 0xb6c0cc },
  lamp: { texture: 'lamp', emissive: 1 },
  beacon: { texture: 'lamp', tint: 0xff5040, emissive: 1 },
  clip: { texture: 'none' },
};

// ---------------------------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------------------------

const door = (a: number, w = 2.0, h = 2.6): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0: 0, y1: h });
const upperDoor = (a: number, y0: number, w = 2.0, h = 2.5): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0, y1: y0 + h });
const win = (a0: number, a1: number, y0 = 1.1, y1 = 2.4): Hole => ({ a0, a1, y0, y1 });

export function inside(polyPts: P2[], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = polyPts.length - 1; i < polyPts.length; j = i++) {
    const [xi, zi] = polyPts[i]!;
    const [xj, zj] = polyPts[j]!;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

export const insideOutline = (x: number, z: number): boolean => inside(WMD_OUTLINE, x, z);

export function edgeDist(polyPts: P2[], x: number, z: number): number {
  let d = Infinity;
  for (let i = 0, j = polyPts.length - 1; i < polyPts.length; j = i++) {
    const [ax, az] = polyPts[j]!;
    const [bx, bz] = polyPts[i]!;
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
}

/** Rectangular room: N/S walls full span, W/E walls inset by `t` at ends (zero corner overlap). */
function room(k: MapKit, x0: number, z0: number, x1: number, z1: number, h: number, mat: string, o: RoomOpts = {}): void {
  const t = o.t ?? T;
  const za = o.n === null ? z0 : z0 + t;
  const zb = o.s === null ? z1 : z1 - t;
  const fm = (f: 'px' | 'nx' | 'pz' | 'nz'): BrushOpts => (o.inner ? { faceMats: { [f]: o.inner } } : {});
  if (o.n !== null) k.wall('x', x0, x1, z0 + t / 2, 0, h, t, mat, o.n ?? [], fm('pz'));
  if (o.s !== null) k.wall('x', x0, x1, z1 - t / 2, 0, h, t, mat, o.s ?? [], fm('nz'));
  if (o.w !== null) k.wall('z', za, zb, x0 + t / 2, 0, h, t, mat, o.w ?? [], fm('px'));
  if (o.e !== null) k.wall('z', za, zb, x1 - t / 2, 0, h, t, mat, o.e ?? [], fm('nx'));
  const e = o.eave ?? 0.15;
  if (o.roof !== null) k.aabb(x0 - e, h, z0 - e, x1 + e, h + 0.25, z1 + e, o.roof ?? 'roofSnow', { faceMats: { ny: 'ceiling' } });
  if (o.floor) k.flatDecal(x1 - x0 - 2 * t - 0.04, z1 - z0 - 2 * t - 0.04, o.floor, (x0 + x1) / 2, 0.015, (z0 + z1) / 2);
}

/** Railing card along a line with optional waist-high player-only clip. */
function railing(k: MapKit, ax: number, az: number, bx: number, bz: number, y = 0, h = 1.0, clip = false, mat: 'rail' | 'railYellow' = 'rail'): void {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.1) return;
  const ry = Math.atan2(-(bz - az), bx - ax);
  k.wallDecal(len, h, mat, (ax + bx) / 2, y, (az + bz) / 2, ry, { seg: Math.max(1, Math.round(len / 3)) });
  if (clip) k.aabb(Math.min(ax, bx) - 0.06, y, Math.min(az, bz) - 0.06, Math.max(ax, bx) + 0.06, y + h, Math.max(az, bz) + 0.06, 'clip', { noRender: true, players: true, bullets: false, sight: false, tag: 'rail' });
}

function crate(k: MapKit, x: number, z: number, s = 1.2, y = 0): void {
  k.box(s, s, s, 'crate', x, y, z, { uv: 'raw' });
}

function barrels(k: MapKit, pts: [number, number][], mat = 'barrel'): void {
  for (const [x, z] of pts) k.cyl(0.32, 0.94, 8, mat, x, 0.47, z);
}

function truck(k: MapKit, cx: number, cz: number, axis: 'x' | 'z', mat = 'truck'): void {
  if (axis === 'z') {
    k.aabb(cx - 1.15, 0, cz - 2.6, cx + 1.15, 0.55, cz + 2.6, 'steelDark', { hide: ['ny'] });
    k.aabb(cx - 1.2, 0.55, cz - 2.6, cx + 1.2, 2.0, cz + 0.8, mat);
    k.aabb(cx - 1.1, 0.55, cz + 0.85, cx + 1.1, 2.35, cz + 2.55, mat);
    k.trim(1.8, 0.65, 0.08, 'glass', cx, 1.55, cz + 2.59);
  } else {
    k.aabb(cx - 2.6, 0, cz - 1.15, cx + 2.6, 0.55, cz + 1.15, 'steelDark', { hide: ['ny'] });
    k.aabb(cx - 2.6, 0.55, cz - 1.2, cx + 0.8, 2.0, cz + 1.2, mat);
    k.aabb(cx + 0.85, 0.55, cz - 1.1, cx + 2.55, 2.35, cz + 1.1, mat);
    k.trim(0.08, 0.65, 1.8, 'glass', cx + 2.59, 1.55, cz);
  }
}

function lampPost(k: MapKit, x: number, z: number, h = 4.8): void {
  k.box(0.14, h, 0.14, 'steelDark', x, 0, z);
  k.trim(0.6, 0.12, 0.28, 'steelDark', x, h - 0.1, z);
  k.trim(0.4, 0.06, 0.2, 'lamp', x, h - 0.16, z);
  k.light(x, h - 0.4, z, [1.25, 1.15, 0.95], 12, 'lamp');
  k.glow(x, h - 0.25, z, [1, 0.92, 0.78], 1.2, 'lamp');
}

function ceilingLamp(k: MapKit, x: number, z: number, y: number, r = 9): void {
  k.trim(1.2, 0.06, 0.2, 'lamp', x, y - 0.08, z);
  k.light(x, y - 0.4, z, [1.15, 1.12, 1.0], r, 'lamp');
}

function pine(k: MapKit, x: number, z: number, h: number, y = 0): void {
  const w = h * 0.52;
  const r = hash(x, z) * PI;
  k.wallDecal(w, h, 'pine', x, y, z, r, { uv: 'raw', seg: 1 });
  k.wallDecal(w, h, 'pine', x, y, z, r + PI / 2, { uv: 'raw', seg: 1 });
}

// ---------------------------------------------------------------------------------------------
// Ground, perimeter clips, roads & curved railway track
// ---------------------------------------------------------------------------------------------

function groundAndRoads(k: MapKit): void {
  // Single seamless snow ground slab extending far past the perimeter for the Yamantau surround.
  k.aabb(-135, -2, -135, 135, 0, 135, 'snow', { hide: ['ny'] });

  // Outdoor paved aprons & trampled snow lanes (non-overlapping, y = 0.012).
  const pave = (x0: number, z0: number, x1: number, z1: number) =>
    k.flatDecal(x1 - x0, z1 - z0, 'pave', (x0 + x1) / 2, 0.012, (z0 + z1) / 2, { seg: Math.max(2, Math.round(Math.max(x1 - x0, z1 - z0) / 5)) });
  const dirt = (x0: number, z0: number, x1: number, z1: number) =>
    k.flatDecal(x1 - x0, z1 - z0, 'snowDirty', (x0 + x1) / 2, 0.012, (z0 + z1) / 2, { seg: Math.max(2, Math.round(Math.max(x1 - x0, z1 - z0) / 5)) });

  // North yard paths & A3–A4 compound apron.
  dirt(-9.8, -55.0, -3.5, -22.0);
  pave(7.5, -49.5, 29.0, -34.0);
  // Central courtyard between Central Processing (z = +3.8) and Building 3 (z = +13.5).
  pave(-18.0, 4.2, 2.2, 13.0);
  // West yard (C1) & west alley (D2).
  dirt(-45.5, -11.5, -29.5, 2.2);
  dirt(-30.3, 13.8, -28.1, 39.5);
  // South alley & E4 South-East Spawn Plaza.
  pave(-20.5, 30.0, 2.8, 43.0);
  pave(13.0, 41.2, 22.8, 56.5);
  // SE yard east of SE Pump Room.
  dirt(27.0, 17.5, 41.0, 31.2);

  // Sweeping Curved Rail Track looping around the east side of Central Processing (B3 -> C4 -> D3).
  // Built as clean end-to-end segments along the traced curve on Map_WMD_BO.png.
  const railPts: P2[] = [
    pt([274, 152]), pt([302, 166]), pt([320, 186]), pt([327, 212]),
    pt([327, 240]), pt([320, 266]), pt([302, 286]), pt([276, 297]),
  ];
  for (let i = 0; i < railPts.length - 1; i++) {
    const [ax, az] = railPts[i]!;
    const [bx, bz] = railPts[i + 1]!;
    const len = Math.hypot(bx - ax, bz - az);
    const ry = Math.atan2(bx - ax, bz - az);
    k.flatDecal(3.4, len - 0.15, 'railRoad', (ax + bx) / 2, 0.013, (az + bz) / 2, { ry, seg: 2 });
  }
}

function perimeter(k: MapKit): void {
  const b = WMD_BOUNDS;
  // Airtight rasterized player clips for every 0.5 m cell outside WMD_OUTLINE.
  for (const r of raster(b.min.x, b.min.z, b.max.x, b.max.z, 0.5, (x, z) => !insideOutline(x, z))) {
    k.clip(r.x0, b.min.y, r.z0, r.x1, 18, r.z1, 'perimeter');
  }
  k.perimeter(b, 18, 0.5);

  // Chain-link security fencing along open perimeter segments (skipping flush building backs).
  const P = WMD_OUTLINE;
  for (let i = 0; i < P.length; i++) {
    const [ax, az] = P[i]!;
    const [bx, bz] = P[(i + 1) % P.length]!;
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.4) continue;
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;
    // Skip edges flush with perimeter-hugging buildings (NW Warehouse, East Wing, South Hall, C1 Dock).
    if (mx > 36 && mz > -18.5 && mz < 17.0) continue;
    if (mx < -10 && mz < -23.5 && mz > -35.0) continue;
    if (mz > 53.5 && mx < 12.6) continue;
    if (mx > -42 && mx < -30.5 && mz > 8.8 && mz < 9.6) continue;
    const ry = Math.atan2(-(bz - az), bx - ax);
    k.wallDecal(len, 3.0, 'chain', mx, 0, mz, ry, { seg: Math.max(1, Math.round(len / 4)) });
  }
}

// ---------------------------------------------------------------------------------------------
// Zone A: North Compound & Silos (A3–A4–B3–B4, Team 0 Spawn)
// ---------------------------------------------------------------------------------------------

function northCompound(k: MapKit): void {
  // Pump / Guard House (A3/B3): x = 244..282, y = 74..114 -> world (-3.24..7.02, -49.14..-38.34).
  const x0 = px(244);
  const x1 = px(282);
  const z0 = pz(74);
  const z1 = pz(114);
  room(k, x0, z0, x1, z1, 4.2, 'concrete', {
    n: [door((x0 + x1) / 2, 2.2), win(x0 + 1.2, x0 + 3.0), win(x1 - 3.0, x1 - 1.2)],
    s: [door((x0 + x1) / 2, 2.2), win(x0 + 1.2, x0 + 3.0)],
    w: [door((z0 + z1) / 2, 2.0), win(z0 + 1.4, z0 + 3.2)],
    e: [door((z0 + z1) / 2, 2.0), win(z1 - 3.4, z1 - 1.4)],
    inner: 'panel',
    floor: 'floor',
  });
  // Interior Nova 6 pressurized vats & control console.
  k.cyl(0.85, 2.6, 10, 'novaTank', x0 + 1.6, 1.3, z0 + 2.0);
  k.cyl(0.85, 2.6, 10, 'novaTank', x1 - 1.6, 1.3, z0 + 2.0);
  k.box(2.4, 1.0, 0.8, 'console', (x0 + x1) / 2, 0, z0 + 1.0);
  k.trim(1.2, 0.9, 1.2, 'steelDark', x1 - 2.2, 4.45, z0 + 2.4); // rooftop vent
  ceilingLamp(k, (x0 + x1) / 2, (z0 + z1) / 2, 4.2);

  // Circular Silo Base inside the NE court (A4): traced at (322, 92) -> (17.82, -44.28).
  const sx = px(322);
  const sz = pz(92);
  k.cyl(3.2, 10.5, 14, 'silo', sx, 5.25, sz);
  k.cyl(3.35, 0.5, 14, 'concreteDark', sx, 0.25, sz, { collide: false });
  k.cyl(3.0, 0.45, 14, 'roofSnow', sx, 10.72, sz, { collide: false });
  k.cyl(0.35, 4.0, 8, 'novaTank', sx - 2.0, 1.8, sz + 2.6, { collide: false });

  // Small Generator / Transformer Shed (B3): x = 276..294, y = 132..148 -> (5.40..10.26, -33.48..-29.16).
  room(k, px(276), pz(132), px(294), pz(148), 3.0, 'corrDark', {
    w: [door(pz(140), 1.8)],
    e: [door(pz(140), 1.8)],
    n: [win(px(280), px(290), 1.2, 2.2)],
    s: [win(px(280), px(290), 1.2, 2.2)],
    inner: 'corr',
    floor: 'floor',
  });
  k.wallDecal(1.3, 0.8, 'warning', px(285), 1.4, pz(132) - 0.03, PI, { uv: 'raw', seg: 1 });

  // North Yard Cover: Soviet ZIL cargo truck at B4 (x ~ 352, y ~ 138), sandbags, crates & barriers.
  truck(k, px(354), pz(138), 'z', 'truck');
  k.aabb(px(308), 0, pz(120), px(326), 1.05, pz(124), 'sandbag');
  crate(k, px(230), pz(110), 1.3);
  crate(k, px(230), pz(115), 1.1);
  barrels(k, [[px(336), pz(156)], [px(340), pz(158)]], 'barrelYellow');
  k.aabb(px(236), 0, pz(144), px(244), 1.0, pz(147), 'concreteDark');

  // Iconic Overhead Steam Pipe running south from A3 (y=48) straight to Central Processing (y=180).
  const pipeX = px(250);
  k.cyl(0.45, pz(180) - pz(48), 8, 'pipeYellow', pipeX, 4.9, (pz(48) + pz(180)) / 2, { axis: 'z', collide: false });
  for (const py of [70, 128, 162]) {
    k.box(0.28, 4.5, 0.28, 'steelDark', pipeX - 0.55, 0, pz(py));
    k.trim(1.3, 0.22, 0.28, 'steelDark', pipeX, 4.45, pz(py));
  }

  // A3/B3 North Spawn Road high concrete blast wall & overhead pipe bridge (BO1 opening tour shot).
  k.aabb(-10.16, 0, -54.8, -9.76, 3.8, -35.2, 'concreteDark');
  for (const bz of [-51.0, -45.0, -39.0]) k.trim(0.28, 3.8, 0.5, 'concrete', -9.62, 0, bz);
  // Overhead steel pipe bridge spanning the A3/B3 road from the west blast wall to Pump House.
  k.trim(6.8, 0.34, 1.4, 'steelDark', -6.6, 4.55, -43.5);
  k.cyl(0.36, 7.2, 8, 'pipe', -6.6, 5.18, -43.15, { axis: 'x', collide: false });
  k.cyl(0.28, 7.2, 8, 'pipeYellow', -6.6, 5.12, -43.85, { axis: 'x', collide: false });
  railing(k, -9.8, -44.1, -3.4, -44.1, 4.88, 0.9, false, 'rail');

  // A4 North Silo Yard concrete blast wall with yellow horizontal pipe bending 90 deg into the snow.
  k.aabb(15.8, 0, -50.12, 24.4, 3.4, -49.72, 'concreteDark');
  k.cyl(0.2, 6.2, 8, 'pipeYellow', 19.0, 1.55, -49.45, { axis: 'x', collide: false });
  k.cyl(0.2, 1.6, 8, 'pipeYellow', 22.1, 0.8, -49.45, { axis: 'y', collide: false });
  k.trim(0.46, 0.46, 0.46, 'steelDark', 22.1, 1.35, -49.45);

  lampPost(k, px(234), pz(68));
  lampPost(k, px(304), pz(104));
  lampPost(k, px(374), pz(140));
}

// ---------------------------------------------------------------------------------------------
// Zone B: NW Warehouse (B2), West Catwalk/Bridge, West Guardhouse (C2), West Loading Dock (C1)
// ---------------------------------------------------------------------------------------------

function westZone(k: MapKit): void {
  // NW Warehouse (B2): flush against north/west outline [148, 128]..[218, 166].
  const nwx0 = px(148);
  const nwx1 = px(218);
  const nwz0 = pz(128);
  const nwz1 = pz(166);
  room(k, nwx0, nwz0, nwx1, nwz1, 5.4, 'wallWhite', {
    n: [],
    w: [],
    s: [door(px(164), 2.4, 2.8), door(px(196), 2.4, 2.8), win(px(174), px(188), 1.2, 2.8)],
    e: [door(pz(148), 2.4, 2.8), win(pz(134), pz(142), 1.2, 2.8)],
    inner: 'panel',
    floor: 'floor',
  });
  // Interior Nova 6 crates & steel tanks.
  crate(k, nwx0 + 2.2, nwz0 + 2.2, 1.4);
  crate(k, nwx0 + 3.7, nwz0 + 2.2, 1.2);
  k.cyl(0.9, 2.8, 10, 'novaTank', nwx1 - 2.6, 1.4, nwz0 + 2.2);
  k.box(3.2, 1.1, 1.0, 'steel', (nwx0 + nwx1) / 2, 0, nwz0 + 4.4);
  ceilingLamp(k, px(170), pz(147), 5.4, 10);
  ceilingLamp(k, px(200), pz(147), 5.4, 10);

  // West Overhead Catwalk / Pipe Bridge (B2–C2) at y = L.bridge (3.4 m).
  // Runs east-west south of NW Warehouse with east exterior stairs (traced at x=196..210, y=170..180).
  const brZ0 = -22.2;
  const brZ1 = -19.8;
  const brX0 = -29.2;
  const brX1 = -15.6;
  k.aabb(brX0, L.bridge - 0.25, brZ0, brX1, L.bridge, brZ1, 'grate', { faceMats: { ny: 'steelDark' } });
  // Support columns under bridge (clear of walk-under path).
  for (const x of [-28.8, -22.4, -16.0]) {
    k.box(0.28, L.bridge - 0.25, 0.28, 'steelDark', x, 0, brZ0 + 0.2);
    k.box(0.28, L.bridge - 0.25, 0.28, 'steelDark', x, 0, brZ1 - 0.2);
  }
  // Overhead dark steam pipe running parallel beside the bridge.
  k.cyl(0.32, brX1 - brX0 + 8, 8, 'pipe', (brX0 + brX1) / 2 + 2, L.bridge + 1.8, brZ0 - 0.5, { axis: 'x', collide: false });
  // East stairs climbing west (-x) from ground x = -9.6 up to bridge x = -15.6 (run 6.0 m for 3.4 m rise).
  k.stairs(-15.6, 0, brZ0 + 0.15, -9.6, L.bridge, brZ1 - 0.15, '-x', 'stairs', 14);
  // Yellow tubular safety railings along bridge (leaving open south-west link to Guardhouse & east drop gap).
  railing(k, brX0, brZ0, brX1, brZ0, L.bridge, 1.0, true, 'railYellow');
  railing(k, brX0, brZ1, -26.8, brZ1, L.bridge, 1.0, true, 'railYellow');
  railing(k, -24.0, brZ1, -18.2, brZ1, L.bridge, 1.0, true, 'railYellow');

  // Connector catwalk from Bridge south into West Guardhouse upper level (x = -26.8..-24.0, z = -19.8..-17.28).
  k.aabb(-26.8, L.bridge - 0.25, brZ1, -24.0, L.bridge, pz(192), 'grate', { faceMats: { ny: 'steelDark' } });
  railing(k, -26.8, brZ1, -26.8, pz(192), L.bridge, 1.0, true, 'railYellow');
  railing(k, -24.0, brZ1, -24.0, pz(192), L.bridge, 1.0, true, 'railYellow');

  // West Guardhouse / Two-Storey Sniper Building (C2): L-shaped block at x=140..186, y=192..246.
  const ghX0 = px(140); // -31.32
  const ghX1 = px(186); // -18.90 (2.7 m clear to Central Processing stairs!)
  const ghZ0 = pz(192); // -17.28
  const ghZ1 = pz(224); // -8.64
  const ghH = 6.8;
  room(k, ghX0, ghZ0, ghX1, ghZ1, ghH, 'brickDark', {
    n: [door(-25.4, 2.2), upperDoor(-25.4, L.bridge, 2.4, 2.5), win(-22.2, -19.8, L.bridge + 1.0, L.bridge + 2.4)],
    s: [door(-28.4, 2.2), door(-21.6, 2.2), upperDoor(-21.6, L.bridge, 2.4, 2.5), win(-29.8, -26.8, L.bridge + 1.0, L.bridge + 2.4)],
    w: [door(-13.0, 2.2), win(-15.6, -10.4, L.bridge + 1.0, L.bridge + 2.4)],
    e: [door(-13.0, 2.2), win(-16.0, -10.0, L.bridge + 1.0, L.bridge + 2.4)],
    inner: 'panel',
    floor: 'floor',
  });
  // Upper floor slab inside West Guardhouse (inset by T, full room walkable from north bridge).
  k.aabb(ghX0 + T, L.bridge - 0.25, ghZ0 + T, ghX1 - T, L.bridge, ghZ1 - T, 'concreteDark', { faceMats: { ny: 'ceiling' } });
  ceilingLamp(k, (ghX0 + ghX1) / 2, (ghZ0 + ghZ1) / 2, L.bridge - 0.25, 8);
  ceilingLamp(k, (ghX0 + ghX1) / 2, (ghZ0 + ghZ1) / 2, ghH, 8);

  // South Snowy Rooftop Deck of C2 (x = -24.8..-18.9, z = -8.64..-2.70):
  // Accessed via C2 upper south doorway; snowy deck wrapped with iconic yellow tubular railings facing corrugated roof.
  const swX0 = -24.8;
  const swZ1 = pz(246); // -2.70
  k.aabb(swX0, L.bridge - 0.25, ghZ1, ghX1, L.bridge, swZ1, 'concreteDark', { faceMats: { py: 'roofSnow', ny: 'ceiling' } });
  for (const x of [swX0 + 0.2, ghX1 - 0.2]) k.box(0.28, L.bridge - 0.25, 0.28, 'steelDark', x, 0, swZ1 - 0.2);
  // Yellow tubular railings along west & south-west edge, low east cover wall, open drop-off on SE corner.
  k.aabb(ghX1 - 0.25, L.bridge, ghZ1, ghX1, L.bridge + 1.05, swZ1 - 2.0, 'concreteDark');
  railing(k, swX0, ghZ1, swX0, swZ1, L.bridge, 1.0, true, 'railYellow');
  railing(k, swX0, swZ1, -21.6, swZ1, L.bridge, 1.0, true, 'railYellow');

  // West Loading Dock & Yard (C1): container + raised 0.85 m concrete loading dock with black-and-yellow hazard curb!
  k.aabb(px(122), 0, pz(240), px(146), 2.55, pz(250), 'container0'); // 6.48 x 2.70 m container
  const dkX0 = px(102); // -41.58
  const dkX1 = px(142); // -30.78 (flush on east corner)
  const dkZ0 = pz(266); // +2.70
  const dkZ1 = pz(290); // +9.18 (flush on south outline)
  const dockH = 0.85;
  // Raised concrete loading dock apron with black-and-yellow hazard top curb + smooth west & NE ramps (zero traps!).
  k.aabb(dkX0, 0, 0.0, dkX1, dockH, dkZ0, 'dockCurb', { faceMats: { py: 'roofSnow' }, hide: ['ny'] });
  k.ramp(dkX0 - 2.2, 0, 0.2, dkX0, dockH, 2.5, '+x', 'concreteDark', { faceMats: { py: 'roofSnow' }, hide: ['ny'] });
  k.ramp(-33.4, 0, -2.2, -31.0, dockH, 0.0, '+z', 'concreteDark', { faceMats: { py: 'roofSnow' }, hide: ['ny'] });
  // Covered Loading Bay raised to dockH = 0.85 with solid snow roof and west exit ramp.
  k.aabb(dkX0, 0, dkZ0, dkX1, dockH, dkZ1, 'concreteDark', { faceMats: { py: 'floor' }, hide: ['ny'] });
  k.ramp(dkX0 - 2.2, 0, 4.8, dkX0, dockH, 7.1, '+x', 'concreteDark', { faceMats: { py: 'roofSnow' }, hide: ['ny'] });
  k.wall('x', dkX0, dkX1, dkZ0 + T / 2, dockH, 3.8, T, 'corrDark', [{ a0: dkX0 + 1.8, a1: dkX1 - 1.8, y0: 0, y1: 3.0 }], { faceMats: { pz: 'corr' } });
  k.wall('x', dkX0, dkX1, dkZ1 - T / 2, dockH, 3.8, T, 'corrDark', [], { faceMats: { nz: 'corr' } });
  k.wall('z', dkZ0 + T, dkZ1 - T, dkX0 + T / 2, dockH, 3.8, T, 'corrDark', [door((dkZ0 + dkZ1) / 2, 2.2, 2.6)], { faceMats: { px: 'corr' } });
  k.wall('z', dkZ0 + T, dkZ1 - T, dkX1 - T / 2, dockH, 3.8, T, 'corrDark', [], { faceMats: { nx: 'corr' } });
  k.aabb(dkX0 - 0.15, dockH + 3.8, dkZ0 - 0.15, dkX1 + 0.15, dockH + 4.05, dkZ1 + 0.15, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  crate(k, dkX0 + 2.0, dkZ1 - 1.2, 1.2, dockH);
  k.cyl(0.32, 0.94, 8, 'barrelRed', dkX1 - 1.4, dockH + 0.47, dkZ1 - 1.2);
  k.cyl(0.32, 0.94, 8, 'barrelRed', dkX1 - 2.1, dockH + 0.47, dkZ1 - 1.4);
  k.aabb(px(92), 0, pz(228), px(98), 1.0, pz(242), 'sandbag');
  lampPost(k, px(112), pz(220));
  lampPost(k, px(152), pz(262));
}

// ---------------------------------------------------------------------------------------------
// Zone C: Central Processing / Rail & Boiler Hall (C3) — Iconic Heart of WMD
// ---------------------------------------------------------------------------------------------

function centralProcessing(k: MapKit): void {
  const x0 = px(204); // -14.04
  const x1 = px(302); // +12.42
  const z0 = pz(192); // -17.28
  const z1 = pz(256); // 0.00
  const H = L.hallRoof; // 7.6
  const U = L.upper; // 3.6

  // North Vestibule (x = -3.24..+3.78, z = -20.52..-17.28), open south into Main Hall.
  const nvX0 = px(244);
  const nvX1 = px(270);
  const nvZ0 = pz(180);
  room(k, nvX0, nvZ0, nvX1, z0, 4.4, 'blueCorr', {
    n: [door((nvX0 + nvX1) / 2, 2.4, 2.8)],
    s: null,
    w: [door((nvZ0 + z0) / 2, 1.8)],
    e: [door((nvZ0 + z0) / 2, 1.8)],
    inner: 'panel',
    floor: 'floor',
  });

  // South Loading Wing (x = -8.10..+2.70, z = 0.00..+3.78), open north into Main Hall.
  const swX0 = px(226);
  const swX1 = px(266);
  const swZ1 = pz(270);
  room(k, swX0, z1, swX1, swZ1, 4.4, 'blueCorr', {
    n: null,
    s: [door((swX0 + swX1) / 2, 2.8, 3.0), win(swX0 + 1.0, swX0 + 2.8), win(swX1 - 2.8, swX1 - 1.0)],
    w: [door((z1 + swZ1) / 2, 1.8)],
    e: [door((z1 + swZ1) / 2, 1.8)],
    inner: 'panel',
    floor: 'floor',
  });

  // Main Central Processing Hall walls (blue-grey corrugated exterior, industrial panel interior).
  // Features both upper & lower clerestory window banks (BO1 Bare Load Screen!).
  const nwHoles: Hole[] = [
    { a0: nvX0 + T, a1: nvX1 - T, y0: 0, y1: 3.3 }, // opening to North Vestibule
    door(x0 + 4.4, 2.2),
    door(x1 - 4.0, 2.2),
    win(x0 + 1.5, x0 + 8.5, U + 0.9, U + 2.5),
    win(-2.0, 4.5, U + 0.9, U + 2.5),
    win(x1 - 6.5, x1 - 1.5, U + 0.9, U + 2.5),
  ];
  const swHoles: Hole[] = [
    { a0: swX0 + T, a1: swX1 - T, y0: 0, y1: 3.3 }, // opening to South Wing
    door(x1 - 4.4, 2.4, 2.8),
    win(x1 - 9.2, x1 - 6.6, 1.2, 2.5),
    win(x0 + 1.5, x0 + 5.2, U + 0.9, U + 2.5),
    win(-6.5, 1.5, U + 0.9, U + 2.5),
    win(x1 - 8.0, x1 - 1.5, U + 0.9, U + 2.5),
  ];
  const wwHoles: Hole[] = [
    door(-3.2, 2.2, 2.7), // ground entrance south of exterior stairs
    upperDoor(-14.1, U, 2.2, 2.6), // upper entrance from exterior west staircase!
    win(-11.0, -5.5, U + 0.9, U + 2.5),
    win(-4.0, -1.2, U + 0.9, U + 2.5),
  ];
  const ewHoles: Hole[] = [
    door(-12.2, 2.6, 2.8), // wide rolling bay door onto Curved Rail Track
    door(-4.6, 2.6, 2.8),
    win(-10.0, -7.0, 1.2, 2.5), // lower clerestory window between bay doors (Load Screen!)
    win(-15.2, -9.8, U + 0.9, U + 2.5), // upper sniper windows facing East Wing & Curved Road
    win(-7.6, -2.0, U + 0.9, U + 2.5),
  ];
  k.wall('x', x0, x1, z0 + T / 2, 0, H, T, 'blueCorr', nwHoles, { faceMats: { pz: 'panel' } });
  k.wall('x', x0, x1, z1 - T / 2, 0, H, T, 'blueCorr', swHoles, { faceMats: { nz: 'panel' } });
  k.wall('z', z0 + T, z1 - T, x0 + T / 2, 0, H, T, 'blueCorr', wwHoles, { faceMats: { px: 'panel' } });
  k.wall('z', z0 + T, z1 - T, x1 - T / 2, 0, H, T, 'blueCorr', ewHoles, { faceMats: { nx: 'panel' } });
  k.flatDecal(x1 - x0 - 2 * T - 0.04, z1 - z0 - 2 * T - 0.04, 'floor', (x0 + x1) / 2, 0.015, (z0 + z1) / 2, { seg: 6 });

  // Open 1F industrial recessed rail track running cleanly east-west across the hall (BO1 tour shot).
  k.flatDecal(2.5, 22.8, 'indoorRails', -0.8, 0.022, -8.8, { ry: PI / 2, seg: 6 });

  // Stepped pitched snow-covered roof (signature silhouette on Bird's Eye View & Load Screen).
  k.aabb(x0 - 0.2, H, z0 - 0.2, x1 + 0.2, H + 0.3, z1 + 0.2, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.aabb(x0 + 1.8, H + 0.3, z0 + 2.2, x1 - 1.8, H + 1.3, z1 - 2.2, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.aabb(x0 + 4.4, H + 1.3, z0 + 5.0, x1 - 4.4, H + 2.2, z1 - 5.0, 'roofSnow', { faceMats: { ny: 'ceiling' } });

  // Sloped snow-covered mid-level awning on the east facade (Load Screen!) & NE overhead hoist beam.
  k.ramp(x1, 3.2, -16.8, x1 + 1.15, 4.1, -0.4, '-x', 'roofSnow', { collide: false, faceMats: { ny: 'steelDark' } });
  k.trim(1.8, 0.18, 0.22, 'steelDark', x1 + 0.9, 6.2, -16.2); // NE overhead hoist I-beam
  k.trim(0.08, 2.2, 0.08, 'steelDark', x1 + 1.65, 4.0, -16.2); // hanging hoist chain

  // TWIN MASSIVE RINGED SMOKESTACKS ("4" and "3") rising proudly ABOVE the pitched snow roof!
  // Ground floor beneath is now completely open (matching real BO1 open rail/boiler hall!).
  const stacks: [number, number, string][] = [
    [px(253), pz(218), 'num4'],
    [px(276), pz(218), 'num3'],
  ];
  for (const [vx, vz, numMat] of stacks) {
    k.cyl(1.85, 13.8, 14, 'silo', vx, H + 6.9, vz, { collide: false });
    k.cyl(1.94, 1.3, 14, 'steelDark', vx, H + 7.2, vz, { collide: false });
    k.cyl(1.92, 0.6, 14, 'steelDark', vx, H + 13.4, vz, { collide: false });
    // Stenciled ringed "4" and "3" facing south & east (just like the loading screen!).
    k.wallDecal(2.6, 2.6, numMat, vx, H + 9.6, vz + 1.92, 0, { uv: 'raw', seg: 1 });
    k.wallDecal(2.6, 2.6, numMat, vx + 1.92, H + 9.6, vz, PI / 2, { uv: 'raw', seg: 1 });
    // Diagonal guy-wire struts bracing each stack down toward the roof.
    k.trim(0.08, 7.6, 0.08, 'steelDark', vx - 2.3, H + 2.6, vz + 2.3, { ry: PI / 4 });
    k.trim(0.08, 7.6, 0.08, 'steelDark', vx + 2.3, H + 2.6, vz - 2.3, { ry: PI / 4 });
  }

  // 2F Diamond-Plate Perimeter Catwalk at y = U (3.6 m) with iconic yellow safety railings!
  const slabB = U - 0.25;
  k.aabb(x0 + T, slabB, z0 + T, -7.6, U, z1 - T, 'diamondPlate', { faceMats: { ny: 'steelDark' } }); // West gallery
  k.aabb(-7.6, slabB, z0 + T, x1 - T, U, -13.6, 'diamondPlate', { faceMats: { ny: 'steelDark' } }); // North gallery
  k.aabb(-7.6, slabB, -4.0, x1 - T, U, z1 - T, 'diamondPlate', { faceMats: { ny: 'steelDark' } }); // South gallery
  k.aabb(8.8, slabB, -13.6, x1 - T, U, -4.0, 'diamondPlate', { faceMats: { ny: 'steelDark' } }); // East gallery
  for (const [cx, cz] of [[-7.8, -13.8], [-7.8, -4.2], [9.0, -13.8], [9.0, -4.2]] as const) {
    k.box(0.28, slabB, 0.28, 'steelDark', cx, 0, cz);
  }
  // Yellow tubular safety railings overlooking the open rail bay (with open drop gaps!).
  railing(k, -7.6, -13.6, -7.6, -8.8, U, 1.0, true, 'railYellow');
  railing(k, -7.6, -6.2, -7.6, -4.0, U, 1.0, true, 'railYellow');
  railing(k, -7.6, -13.6, 4.0, -13.6, U, 1.0, true, 'railYellow');
  railing(k, -3.5, -4.0, 5.5, -4.0, U, 1.0, true, 'railYellow');

  // 1) Exterior West Staircase (traced on Map_WMD_BO.png at x=196..204, y=208..236!).
  const stX0 = x0 - 2.16; // -16.20 (2.70 m clear to West Guardhouse!)
  k.aabb(stX0, slabB, -15.4, x0, U, -12.8, 'diamondPlate', { faceMats: { ny: 'steelDark' } }); // upper landing
  k.box(0.24, slabB, 0.24, 'steelDark', stX0 + 0.16, 0, -15.2);
  k.box(0.24, slabB, 0.24, 'steelDark', stX0 + 0.16, 0, -12.95);
  k.stairs(stX0 + 0.06, 0, -12.8, x0 - 0.06, U, -5.6, '-z', 'stairs', 14);
  railing(k, stX0, -15.4, x0, -15.4, U, 1.0, true, 'railYellow');
  railing(k, stX0, -15.4, stX0, -12.8, U, 1.0, true, 'railYellow');

  // 2) Interior South-West Staircase rising west (-x) into the West Gallery.
  k.stairs(-7.6, 0, -6.0, -1.6, U, -4.0, '-x', 'stairs', 14);

  // Open 1F Interior Props (BO1 tour shots: raised concrete pad, NW boiler manifold, control consoles):
  // Raised steppable concrete machinery pad (y = 0.40 < stepHeight 0.45 -> zero traps!).
  k.aabb(0.8, 0, -15.4, 6.2, 0.4, -12.6, 'concreteDark', { hide: ['ny'] });
  k.aabb(2.4, 0.4, -14.8, 4.4, 1.25, -13.4, 'concrete');
  // Compact NW boiler & pipe manifold tucked cleanly against NW corner.
  k.cyl(0.85, 3.0, 10, 'pipe', -11.4, 1.5, -15.0);
  k.cyl(0.35, 3.8, 8, 'pipe', -10.8, 5.2, -15.0, { collide: false });
  k.cyl(0.18, 6.4, 8, 'pipeYellow', -4.2, 3.2, -16.8, { collide: false });
  k.cyl(0.18, 8.0, 8, 'pipeYellow', 0.2, 2.8, -16.8, { axis: 'x', collide: false });
  // Control console banks & screens along back wall (step_37_shot_1).
  k.aabb(-5.4, 0, -16.7, -1.2, 1.1, -15.8, 'console', { faceMats: { py: 'steel' } });
  k.trim(3.8, 0.85, 0.12, 'screens', -3.3, 1.1, -16.65);
  k.aabb(4.8, 0, -1.2, 8.6, 1.1, -0.4, 'console', { faceMats: { py: 'steel' } });
  k.trim(3.2, 0.85, 0.12, 'screens', 6.7, 1.1, -0.46);
  // Space Capsule / Nova 6 Containment Pod tucked in SW alcove out of main rail sightline.
  k.cyl(0.95, 2.1, 10, 'capsule', -11.4, 1.05, -2.4);
  k.cyl(0.55, 0.7, 10, 'steelDark', -11.4, 2.45, -2.4, { collide: false });
  barrels(k, [[7.2, -15.0], [7.9, -15.2], [-11.8, -11.4]], 'barrelYellow');
  crate(k, 10.6, -15.2, 1.1, U); // upper floor cover

  // Weathered timber lean-to porch on SE exterior (Bare Load Screen bottom-left!).
  k.aabb(x1, 2.6, -2.8, x1 + 2.4, 2.8, 0.0, 'brownRoof');
  k.box(0.2, 2.6, 0.2, 'wood', x1 + 2.2, 0, -2.6);
  k.box(0.2, 2.6, 0.2, 'wood', x1 + 2.2, 0, -0.2);

  ceilingLamp(k, -10.8, -8.6, slabB, 8);
  ceilingLamp(k, 1.2, -8.6, H, 13);
  ceilingLamp(k, -10.8, -8.6, H, 10);
  ceilingLamp(k, 10.4, -8.6, H, 9);
}

// ---------------------------------------------------------------------------------------------
// Zone D: East Wing "2" (C4–C5), Utility Shed, Twin Tanks, C4 Deck & Cable-Reel Flatbed Truck
// ---------------------------------------------------------------------------------------------

function eastWing(k: MapKit): void {
  const U = L.upper; // 3.6
  const H = 7.4;
  const slabB = U - 0.25;

  // East Wing "2" (C4–C5): stepped flush against east perimeter [394, 188..224] and [412, 224..318].
  const ewX0 = px(364); // +29.16
  const ewX1N = px(394); // +37.26 (flush on NE east outline)
  const ewX1S = px(412); // +42.12 (flush on main east outline)
  const ewZ0 = pz(188); // -18.36
  const ewZMid = pz(224); // -8.64
  const ewZ1 = pz(318); // +16.74

  // North bay of East Wing (open south into Main East Wing).
  room(k, ewX0, ewZ0, ewX1N, ewZMid, H, 'brickDark', {
    n: [door((ewX0 + ewX1N) / 2, 2.4, 2.8), win(ewX0 + 1.2, ewX1N - 1.2, U + 0.9, U + 2.5)],
    s: null,
    w: [door(-15.0, 2.4, 2.6), win(-16.8, -10.2, U + 0.9, U + 2.5)],
    e: [],
    inner: 'panel',
    floor: 'floor',
  });
  // Main hall of East Wing (open north across ewX0..ewX1N, solid wall on jog ewX1N..ewX1S).
  k.wall('x', ewX1N, ewX1S, ewZMid + T / 2, 0, H, T, 'brickDark', [], { faceMats: { pz: 'panel' } });
  k.wall('x', ewX0, ewX1S, ewZ1 - T / 2, 0, H, T, 'brickDark', [
    door(33.2, 2.6, 2.8),
    door(38.6, 2.4, 2.8),
    win(30.4, 35.4, U + 0.9, U + 2.5),
  ], { faceMats: { nz: 'panel' } });
  k.wall('z', ewZMid, ewZ1 - T, ewX0 + T / 2, 0, H, T, 'brickDark', [
    door(-2.5, 2.6, 2.8),
    door(8.5, 2.6, 2.8),
    upperDoor(6.2, U, 2.2, 2.6), // exits west onto walkable C4 Loading Deck!
    win(-7.0, 2.8, U + 0.9, U + 2.5), // iconic warm-lit upper sniper windows over Curved Road!
    win(9.2, 14.8, U + 0.9, U + 2.5),
  ], { faceMats: { px: 'panel' } });
  k.wall('z', ewZMid + T, ewZ1 - T, ewX1S - T / 2, 0, H, T, 'brickDark', [], { faceMats: { nx: 'panel' } });
  k.aabb(ewX0 - 0.15, H, ewZMid, ewX1S + 0.15, H + 0.25, ewZ1 + 0.15, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.flatDecal(ewX1S - ewX0 - 2 * T - 0.04, ewZ1 - ewZMid - 2 * T - 0.04, 'floor', (ewX0 + ewX1S) / 2, 0.015, (ewZMid + ewZ1) / 2, { seg: 5 });

  // Stenciled dark ringed "2" on west brick wall beside upper sniper windows (Bare Load Screen!).
  k.wallDecal(2.6, 2.6, 'wingNum2', ewX0 - 0.03, 5.1, -9.2, -PI / 2, { uv: 'raw', seg: 1 });
  // Warm amber upper transom strips inside sniper windows (matches warm backlit glow in tour shot).
  k.trim(0.08, 0.32, 9.4, 'glassWarm', ewX0 + 0.36, U + 2.25, -2.1);

  // Upper Sniper Gallery inside East Wing (y = 3.6) along west wall with yellow safety railings.
  k.aabb(ewX0 + T, slabB, ewZ0 + T, 35.6, U, ewZ1 - T, 'concreteDark', { faceMats: { ny: 'ceiling' } });
  for (const z of [-10.0, -1.0, 8.0]) k.box(0.28, slabB, 0.28, 'steelDark', 35.4, 0, z);
  railing(k, 35.6, ewZ0 + T, 35.6, 5.2, U, 1.0, true, 'railYellow');
  railing(k, 35.6, 11.4, 35.6, ewZ1 - T, U, 1.0, true, 'railYellow');
  // Interior staircase rising north (-z) along the east side of the gallery.
  k.aabb(35.6, slabB, 5.2, 37.8, U, 7.2, 'grate', { faceMats: { ny: 'steelDark' } });
  k.stairs(35.6, 0, 7.2, 37.8, U, 13.6, '-z', 'stairs', 14);

  // Ground floor cover in East Wing: pallet crates & Nova 6 drums.
  crate(k, 39.8, -5.0, 1.4);
  crate(k, 39.8, -3.5, 1.2);
  crate(k, 39.8, 2.5, 1.4);
  barrels(k, [[31.4, -15.4], [32.1, -15.0], [39.6, 12.6]], 'barrel');
  ceilingLamp(k, 33.2, -13.5, H, 10);
  ceilingLamp(k, 34.4, -2.0, H, 11);
  ceilingLamp(k, 33.2, 5.0, slabB, 9);

  // Low White-Trimmed Utility Shed with Rooftop AC Unit in front of East Wing north bay (step_12_shot_5!).
  room(k, 25.2, -17.6, ewX0, -12.4, 2.85, 'concrete', {
    n: [door(27.2, 2.0, 2.5)],
    s: [door(27.2, 2.0, 2.5)],
    w: [win(-16.4, -13.6, 1.1, 2.2)],
    e: null,
    inner: 'panel',
    roof: 'roofSnow',
    floor: 'floor',
  });
  k.trim(1.3, 0.9, 1.2, 'concrete', 27.6, 3.1, -14.8); // rooftop AC unit (step_12_shot_5)

  // Lone weathered horizontal tank on concrete blocks beside the road (step_12_shot_5 & Load Screen).
  k.aabb(25.6, 0, -10.8, 26.8, 0.45, -8.8, 'concreteDark', { hide: ['ny'] });
  k.cyl(0.54, 2.0, 10, 'steelDark', 26.2, 0.98, -9.8, { axis: 'z' });

  // Stacked Twin Horizontal Fuel Tanks beside the Curved Rail Road (step_12_shot_5 right!).
  k.cyl(0.58, 3.8, 10, 'novaTank', 26.7, 0.82, -5.4, { axis: 'x', collide: false });
  k.cyl(0.58, 3.8, 10, 'novaTank', 26.7, 2.15, -5.4, { axis: 'x', collide: false });
  k.box(0.24, 2.6, 1.2, 'steelDark', 25.5, 0, -5.4, { collide: false });
  k.box(0.24, 2.6, 1.2, 'steelDark', 27.9, 0, -5.4, { collide: false });
  k.clip(24.7, 0, -6.1, 28.7, 2.75, -4.7, 'tanks');

  // Walkable C4 Roofed Loading Deck (x = 23.2..29.16, z = +1.0..+13.5, y = 3.6 — Load Screen & step_14_shot_3).
  const dkX0 = 23.2;
  const dkZ0 = 1.0;
  const dkZ1 = 13.5;
  k.aabb(dkX0, slabB, dkZ0, ewX0, U, dkZ1, 'concreteDark', { faceMats: { ny: 'ceiling', py: 'roofSnow' } });
  for (const z of [dkZ0 + 0.3, (dkZ0 + dkZ1) / 2, dkZ1 - 0.3]) k.box(0.32, slabB, 0.32, 'steelDark', dkX0 + 0.25, 0, z);
  // Partial corrugated loading bay shutter in middle (wide open north & south pass-throughs under deck).
  k.aabb(dkX0 + 0.1, 0, 5.2, dkX0 + 0.36, slabB, 9.2, 'corrDark');
  // Rusted railings around C4 deck with open west drop-down gap onto Curved Rail Road!
  railing(k, dkX0, dkZ0, ewX0, dkZ0, U, 1.0, true, 'rail');
  railing(k, dkX0, dkZ1, ewX0, dkZ1, U, 1.0, true, 'rail');
  railing(k, dkX0, dkZ0, dkX0, 5.2, U, 1.0, true, 'rail');
  railing(k, dkX0, 8.6, dkX0, dkZ1, U, 1.0, true, 'rail');

  // Thick rusted overhead exhaust pipe arching over the Curved Road into East Wing "2" (step_14_shot_3 & Load Screen!).
  k.cyl(0.48, 5.2, 10, 'pipe', 22.6, 2.6, 14.4);
  k.cyl(0.5, 6.8, 10, 'pipe', 25.9, 5.15, 14.4, { axis: 'x', collide: false });

  // Flatbed Truck Carrying the Giant Wooden Cable Reel on the Curved Rail Road (step_14_shot_3 & Load Screen!).
  k.aabb(11.0, 0, 7.1, 16.4, 0.72, 9.3, 'steelDark', { hide: ['ny'] });
  k.aabb(14.6, 0.72, 7.15, 16.35, 2.32, 9.25, 'truck');
  k.trim(0.08, 0.65, 1.7, 'glass', 16.39, 1.5, 8.2);
  k.cyl(1.15, 1.35, 12, 'wood', 12.6, 1.88, 8.2, { axis: 'z' });
  k.cyl(0.62, 1.5, 10, 'steelDark', 12.6, 1.88, 8.2, { axis: 'z', collide: false });

  // SE Guard Shack (C3–D3): x = +2.70..+7.00, z = +9.50..+17.50 (2.7 m clear to Building 3!).
  room(k, 2.7, 9.5, 7.0, 17.5, 3.8, 'concrete', {
    n: [door(4.85, 1.8)],
    s: [door(4.85, 1.8)],
    w: [door(13.5, 1.8)],
    e: [door(13.5, 1.8)],
    inner: 'panel',
    floor: 'floor',
  });
  ceilingLamp(k, 4.85, 13.5, 3.8, 7);

  // Weathered Wooden Plank Fence with wide 4.6 m pass-through gap beneath the thick yellow pipe (step_14_shot_3!).
  k.aabb(7.0, 0, 15.85, 10.6, 2.2, 16.15, 'woodFence');
  k.aabb(15.2, 0, 15.85, 18.5, 2.2, 16.15, 'woodFence');
  // Thick yellow horizontal overhead pipe running east from Building "3"'s east gable across the curved road!
  k.cyl(0.45, 18.8, 10, 'pipeYellow', 9.4, 4.5, 16.0, { axis: 'x', collide: false });
  for (const fx of [3.4, 8.6, 13.8, 17.8]) k.cyl(0.52, 0.25, 10, 'steelDark', fx, 4.5, 16.0, { axis: 'x', collide: false });

  // SE Pump Room / Transformer Block (D4): x = +18.50..+26.50, z = +16.50..+24.50.
  room(k, 18.5, 16.5, 26.5, 24.5, 4.0, 'concreteDark', {
    n: [door(22.5, 2.2)],
    s: [door(22.5, 2.2)],
    w: [door(20.5, 2.0), win(17.4, 19.0)],
    e: [door(20.5, 2.0), win(22.0, 23.6)],
    inner: 'panel',
    floor: 'floor',
  });
  // Two iconic rooftop HVAC/vent units (visible on Map_WMD_BO.png at D4!).
  k.trim(1.6, 1.0, 1.6, 'steelDark', 20.6, 4.25, 20.5);
  k.trim(1.6, 1.0, 1.6, 'steelDark', 24.4, 4.25, 20.5);
  ceilingLamp(k, 22.5, 20.5, 4.0, 8);

  // SE Snow Yard cover (east of SE Pump Room, south of East Wing).
  crate(k, 33.8, 22.5, 1.3);
  crate(k, 35.2, 22.5, 1.1);
  k.aabb(31.2, 0, 28.4, 34.4, 1.0, 29.2, 'sandbag');
  lampPost(k, 18.0, 2.0);
  lampPost(k, 30.2, 25.0);
}

// ---------------------------------------------------------------------------------------------
// Zone E: Building "3" — Brown Gabled Rail-Trench Warehouse (D2–D3) & West Annex
// ---------------------------------------------------------------------------------------------

function building3(k: MapKit): void {
  const x0 = px(160); // -25.92
  const x1 = px(256); // 0.00
  const z0 = pz(306); // +13.50
  const z1 = pz(364); // +29.16
  const U = L.barracksUpper; // 3.4
  const slabB = U - 0.25;
  const H = 6.8;

  // Outer walls of Building "3" (concrete/brick industrial base + dark siding, full 0..H).
  k.wall('x', x0, x1, z0 + T / 2, 0, H, T, 'brickDark', [
    door(-19.2, 2.4, 2.7),
    door(-6.6, 2.4, 2.7),
    win(-23.6, -21.2),
    win(-15.2, -10.8),
    win(-23.6, -17.6, U + 0.9, U + 2.4), // upper north sniper windows over Central Courtyard!
    win(-14.6, -8.6, U + 0.9, U + 2.4),
    win(-5.8, -1.6, U + 0.9, U + 2.4),
  ], { faceMats: { pz: 'panel' } });

  k.wall('x', x0, x1, z1 - T / 2, 0, H, T, 'brickDark', [
    door(-19.2, 2.4, 2.7),
    door(-6.6, 2.4, 2.7),
    win(-14.6, -11.0),
    win(-23.2, -18.0, U + 0.9, U + 2.4),
    win(-11.0, -5.0, U + 0.9, U + 2.4),
  ], { faceMats: { nz: 'panel' } });

  k.wall('z', z0 + T, z1 - T, x0 + T / 2, 0, H, T, 'brickDark', [
    door(25.6, 2.2, 2.7), // ground west door south of exterior stairs
    upperDoor(15.0, U, 2.0, 2.5), // upper door from exterior west staircase!
    win(19.0, 23.0, U + 0.9, U + 2.4),
  ], { faceMats: { px: 'panel' } });

  k.wall('z', z0 + T, z1 - T, x1 - T / 2, 0, H, T, 'brickDark', [
    door(21.3, 3.0, 2.9), // wide east rail-bay doorway
    win(15.6, 19.4, U + 0.9, U + 2.4), // east sniper windows facing Sniper Catwalk!
    win(23.0, 27.0, U + 0.9, U + 2.4),
  ], { faceMats: { nx: 'panel' } });

  // Open 1F industrial rail-trench warehouse floor (step_12_shot_4!): wide steel framing piers only.
  k.box(0.32, slabB, 0.32, 'steelDark', -12.6, 0, 17.8);
  k.box(0.32, slabB, 0.32, 'steelDark', -12.6, 0, 25.0);
  k.flatDecal(x1 - x0 - 2 * T - 0.04, z1 - z0 - 2 * T - 0.04, 'floor', (x0 + x1) / 2, 0.015, (z0 + z1) / 2, { seg: 6 });
  // Recessed grated rail track running cleanly east-west down Building "3"'s 1F bay!
  k.flatDecal(2.6, 24.4, 'indoorRails', -12.96, 0.022, 21.3, { ry: PI / 2, seg: 6 });
  // Raised steppable barrel platform flush against north wall (y = 0.40 < stepHeight 0.45 -> zero traps!).
  k.aabb(-20.4, 0, z0 + T, -13.6, 0.4, 16.4, 'concreteDark', { hide: ['ny'] });
  for (const [bx, bz] of [[-19.2, 14.8], [-18.3, 15.1], [-17.4, 14.8]] as const) {
    k.cyl(0.32, 0.94, 8, 'barrelRed', bx, 0.4 + 0.47, bz);
  }

  // Steep Stepped Gabled Rusty-Brown Corrugated Roof (Bird's Eye View, step_37_shot_4 & step_37_shot_5!).
  k.aabb(x0 - 0.25, H, z0 - 0.25, x1 + 0.25, H + 0.35, z1 + 0.25, 'brownRoof', { faceMats: { ny: 'ceiling' } });
  k.aabb(x0 + 0.1, H + 0.35, z0 + 2.0, x1 - 0.1, H + 1.15, z1 - 2.0, 'brownRoof', { faceMats: { px: 'corrDark', nx: 'corrDark', ny: 'ceiling' } });
  k.aabb(x0 + 0.15, H + 1.15, z0 + 4.2, x1 - 0.15, H + 1.95, z1 - 4.2, 'brownRoof', { faceMats: { px: 'corrDark', nx: 'corrDark', ny: 'ceiling' } });
  k.aabb(x0 + 0.2, H + 1.95, z0 + 6.2, x1 - 0.2, H + 2.65, z1 - 6.2, 'brownRoof', { faceMats: { px: 'corrDark', nx: 'corrDark', ny: 'ceiling' } });
  // Rooftop penthouse dormer/cupola & dark HVAC unit on south roof slope (step_37_shot_4!).
  k.aabb(-7.4, H + 0.35, 22.8, -3.2, H + 2.25, 26.4, 'corrDark', { collide: false, faceMats: { py: 'brownRoof' } });
  k.aabb(-11.2, H + 0.35, 23.4, -7.8, H + 1.75, 26.0, 'steelDark', { collide: false });
  // Crisp faded white "3" & wall-mounted AC unit on east gable facing the Sniper Catwalk (step_37_shot_5!).
  k.wallDecal(2.6, 2.6, 'bldgNum3', x1 + 0.04, 4.4, 21.3, PI / 2, { uv: 'raw', seg: 1 });
  k.trim(0.55, 0.85, 1.0, 'concrete', x1 + 0.28, 5.2, 24.4);

  // Upper Balcony / Mezzanine Floor (y = 3.4) with yellow safety railings.
  k.aabb(x0 + T, slabB, z0 + T, x1 - T, U, 19.6, 'grate', { faceMats: { ny: 'steelDark' } }); // north gallery
  k.aabb(x0 + T, slabB, 19.6, -21.0, U, z1 - T, 'grate', { faceMats: { ny: 'steelDark' } }); // west return
  k.aabb(-4.6, slabB, 19.6, x1 - T, U, z1 - T, 'grate', { faceMats: { ny: 'steelDark' } }); // east return
  for (const x of [-21.2, -4.8]) k.box(0.28, slabB, 0.28, 'steelDark', x, 0, 19.8);
  railing(k, -21.0, 19.6, -14.2, 19.6, U, 1.0, true, 'railYellow');
  railing(k, -11.0, 19.6, -6.8, 19.6, U, 1.0, true, 'railYellow');

  // 1) Exterior West Staircase (traced on Map_WMD_BO.png at x=152..160, y=316..344!).
  const stX0 = x0 - 2.0; // -27.92 (2.86 m clear in West Alley to perimeter -30.78!)
  k.aabb(stX0, slabB, 13.8, x0, U, 16.2, 'grate', { faceMats: { ny: 'steelDark' } }); // upper landing
  k.box(0.24, slabB, 0.24, 'steelDark', stX0 + 0.16, 0, 14.0);
  k.box(0.24, slabB, 0.24, 'steelDark', stX0 + 0.16, 0, 16.05);
  k.stairs(stX0 + 0.06, 0, 16.2, x0 - 0.06, U, 23.4, '-z', 'stairs', 14);
  railing(k, stX0, 13.8, x0, 13.8, U, 1.0, true, 'railYellow');
  railing(k, stX0, 13.8, stX0, 16.2, U, 1.0, true, 'railYellow');

  // 2) Interior East Staircase rising north (-z) into the East/North Balcony.
  k.stairs(-6.6, 0, 19.6, -4.6, U, 25.8, '-z', 'stairs', 14);

  // Interior cover: Nova 6 crates, barrels (including horizontal drum beside the rail trench, step_12_shot_4!).
  crate(k, -23.8, 22.8, 1.2);
  crate(k, -15.6, 27.6, 1.2);
  crate(k, -1.8, 15.6, 1.2);
  k.cyl(0.32, 0.94, 8, 'barrelRed', -8.8, 0.32, 23.2, { axis: 'x' });
  barrels(k, [[-9.6, 15.2], [-22.4, 27.6]], 'barrelRed');
  ceilingLamp(k, -19.2, 21.4, H, 10);
  ceilingLamp(k, -6.6, 21.4, H, 10);
  ceilingLamp(k, -19.2, 16.5, slabB, 8);

  // Small Storage Hut north-west of Building 3 (brown corrugated roof visible from C2 upper doorway, step_14_shot_1!).
  room(k, px(170), pz(270), px(188), pz(294), 3.4, 'corr', {
    n: [door(px(179), 1.8)],
    s: [door(px(179), 1.8)],
    w: [win(pz(276), pz(288))],
    e: [door(pz(282), 1.8)],
    inner: 'panel',
    roof: 'brownRoof',
    floor: 'floor',
  });
  crate(k, px(208), pz(284), 1.2);
  lampPost(k, px(154), pz(302));
  lampPost(k, px(218), pz(300));
}

// ---------------------------------------------------------------------------------------------
// Zone F: Iconic D3–D4 Sniper Catwalk & Conveyor Bridge + 2F South Command Hall (E2–E4, Team 1)
// ---------------------------------------------------------------------------------------------

function southZone(k: MapKit): void {
  const U = L.upper; // 3.6
  const slabB = U - 0.25;

  // 1) ICONIC D3–D4 ELEVATED GRATED SNIPER CATWALK & TORN-ROOF CONVEYOR BRIDGE (y = 3.6)
  // Ground pass-through beneath is WIDE OPEN (Dom C at (12.0, 34.5) sits right under the bridge!).
  const brX0 = 2.0;
  const brX1 = 21.0;
  const brZ0 = 32.4;
  const brZ1 = 37.6;
  const roofY = 6.6;
  k.flatDecal(brX1 - brX0 - 0.4, brZ1 - brZ0 - 0.4, 'floor', (brX0 + brX1) / 2, 0.015, (brZ0 + brZ1) / 2, { seg: 4 });
  // Elevated metal-grating conveyor bridge deck (y = 3.6) on steel support columns.
  k.aabb(brX0, slabB, brZ0, brX1, U, brZ1, 'grate', { faceMats: { ny: 'steelDark' } });
  for (const x of [brX0 + 0.25, 8.4, 14.6, brX1 - 0.25]) {
    k.box(0.28, slabB, 0.28, 'steelDark', x, 0, brZ0 + 0.25);
    k.box(0.28, slabB, 0.28, 'steelDark', x, 0, brZ1 - 0.25);
    // Upper canopy truss columns (non-colliding trim above deck edges so sightlines stay clean).
    k.trim(0.2, roofY - U, 0.2, 'steelDark', x, U, brZ0 + 0.16);
    k.trim(0.2, roofY - U, 0.2, 'steelDark', x, U, brZ1 - 0.16);
  }
  // Solid weathered stepped corrugated canopy roof overhead with exposed dark structural ribs (Bird's Eye & step_14_shot_3).
  k.aabb(brX0 - 0.2, roofY, brZ0 - 0.2, brX1 + 0.2, roofY + 0.26, brZ1 + 0.2, 'brownRoof', { faceMats: { ny: 'ceiling' } });
  k.aabb(brX0 + 0.8, roofY + 0.26, brZ0 + 1.1, brX1 - 0.8, roofY + 0.82, brZ1 - 1.1, 'brownRoof', { faceMats: { ny: 'ceiling' } });
  // Railings along bridge deck (open west-north to Sniper Catwalk, open west-south to South Hall 2F, open north drop gap!).
  railing(k, 4.6, brZ0, 10.6, brZ0, U, 1.0, true, 'rail');
  railing(k, 14.0, brZ0, brX1, brZ0, U, 1.0, true, 'rail');
  railing(k, 4.4, brZ1, brX1, brZ1, U, 1.0, true, 'rail');
  railing(k, brX0, brZ0, brX0, brZ1, U, 1.0, true, 'rail');
  railing(k, brX1, brZ0, brX1, 33.8, U, 1.0, true, 'rail');
  railing(k, brX1, 36.2, brX1, brZ1, U, 1.0, true, 'rail');

  // North Grated Sniper Catwalk Spur (x = 2.0..4.6, z = 22.8..32.4, y = 3.6) looking straight across at Building "3" (step_37_shot_5!).
  k.aabb(2.0, slabB, 22.8, 4.6, U, brZ0, 'grate', { faceMats: { ny: 'steelDark' } });
  for (const cz of [23.0, 27.6]) {
    k.box(0.24, slabB, 0.24, 'steelDark', 2.2, 0, cz);
    k.box(0.24, slabB, 0.24, 'steelDark', 4.4, 0, cz);
  }
  railing(k, 2.0, 22.8, 2.0, brZ0, U, 1.0, true, 'rail');
  railing(k, 2.0, 22.8, 4.6, 22.8, U, 1.0, true, 'rail');
  railing(k, 4.6, 26.2, 4.6, brZ0, U, 1.0, true, 'rail'); // open east drop gap 22.8..26.2!
  // Thick rusted overhead pipe framing the south alley between Building "3" and the catwalk (step_37_shot_4!).
  k.cyl(0.42, 5.2, 8, 'pipe', 1.8, 6.2, 28.4, { axis: 'x', collide: false });

  // South Connector Bridge from Conveyor Bridge straight into South Command Hall 2F (x = 2.0..4.4, z = 37.6..43.74).
  k.aabb(2.0, slabB, brZ1, 4.4, U, pz(418), 'grate', { faceMats: { ny: 'steelDark' } });
  k.box(0.24, slabB, 0.24, 'steelDark', 2.2, 0, 40.6);
  k.box(0.24, slabB, 0.24, 'steelDark', 4.2, 0, 40.6);
  railing(k, 2.0, brZ1, 2.0, pz(418), U, 1.0, true, 'railYellow');
  railing(k, 4.4, brZ1, 4.4, pz(418), U, 1.0, true, 'railYellow');

  // SE Yard Exterior Stairs rising north (-z) onto the Conveyor Bridge east landing (2.72 m clear to east fence!).
  k.aabb(brX1, slabB, 33.8, 23.2, U, 36.2, 'grate', { faceMats: { ny: 'steelDark' } });
  k.box(0.24, slabB, 0.24, 'steelDark', 23.0, 0, 34.0);
  k.box(0.24, slabB, 0.24, 'steelDark', 23.0, 0, 36.0);
  railing(k, brX1, 33.8, 23.2, 33.8, U, 1.0, true, 'railYellow');
  railing(k, 23.2, 33.8, 23.2, 36.2, U, 1.0, true, 'railYellow');
  k.stairs(brX1, 0, 36.2, 23.2, U, 42.6, '-z', 'stairs', 14);

  // Ground-level cover underneath the Conveyor Bridge (clear of Dom C at (12.0, 34.5)!).
  crate(k, 6.2, 35.0, 1.3);
  crate(k, 17.6, 35.2, 1.3);
  barrels(k, [[5.0, 34.6], [18.9, 34.8]], 'barrelYellow');
  ceilingLamp(k, 11.5, 35.0, slabB, 10);
  ceilingLamp(k, 11.5, 35.0, roofY, 9);

  // 2) TWO-STOREY SOUTH COMMAND HALL (E2–E3): flush against south outline (step_37_shot_2 & Bird's Eye View!).
  const scX0 = px(176); // -21.60
  const scXMid = px(222); // -9.18
  const scX1 = px(304); // +12.96
  const scZ0 = pz(418); // +43.74
  const scZ1W = pz(458); // +54.54 (flush with E2 south outline!)
  const scZ1E = pz(468); // +57.24 (flush with E3 south outline!)
  const scHW = 6.0;
  const scHE = 7.4;

  // West wing of South Hall (single-height bay with twin beige rooftop HVAC units, open east into East wing 1F).
  room(k, scX0, scZ0, scXMid, scZ1W, scHW, 'wallWhite', {
    n: [door(-15.4, 2.8, 3.0), win(-20.4, -17.6), win(-13.0, -10.4)],
    s: [],
    w: [door(49.2, 2.6, 3.0), win(45.2, 47.0)],
    e: null,
    inner: 'panel',
    roof: null,
    floor: 'floor',
  });
  k.aabb(scX0 - 0.15, scHW, scZ0 - 0.15, scXMid, scHW + 0.25, scZ1W + 0.15, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  // Two beige rooftop HVAC units on E2 roof (exact match to Map_WMD_BO.png & Bird's Eye View!).
  k.trim(3.2, 1.2, 2.6, 'concrete', -17.6, scHW + 0.25, 48.0);
  k.trim(3.2, 1.2, 2.6, 'concrete', -12.6, scHW + 0.25, 48.0);

  // East wing of South Hall: TRUE TWO-STOREY white-roofed command building with accessible 2F room (y = 3.6)!
  k.wall('x', scXMid, scX1, scZ0 + T / 2, 0, scHE, T, 'wallWhite', [
    door(-3.2, 2.8, 3.0),
    door(7.4, 2.8, 3.0),
    win(-0.4, 3.8),
    upperDoor(3.2, U, 2.4, 2.6), // exits north straight onto D3–D4 Sniper Catwalk!
    win(-7.4, -1.2, U + 0.9, U + 2.4), // upper north windows overlooking South Alley
    win(6.0, 11.4, U + 0.9, U + 2.4), // upper north windows overlooking SE Yard
  ], { faceMats: { pz: 'panel' } });
  k.wall('x', scXMid, scX1, scZ1E - T / 2, 0, scHE, T, 'wallWhite', [], { faceMats: { nz: 'panel' } });
  // West wall of East wing: full height on south jog scZ1W..scZ1E, upper-only (y = slabB..scHE) on scZ0..scZ1W so 1F stays wide open!
  k.wall('z', scZ1W, scZ1E - T, scXMid + T / 2, 0, scHE, T, 'wallWhite', [], { faceMats: { px: 'panel' } });
  k.wall('z', scZ0 + T, scZ1W, scXMid + T / 2, slabB, scHE - slabB, T, 'wallWhite', [], { faceMats: { px: 'panel' } });
  k.wall('z', scZ0 + T, scZ1E - T, scX1 - T / 2, 0, scHE, T, 'wallWhite', [
    door(47.2, 2.6, 3.0),
    door(53.2, 2.6, 3.0),
    win(49.4, 51.2),
    win(45.8, 50.6, U + 0.9, U + 2.4),
    win(52.2, 55.4, U + 0.9, U + 2.4),
  ], { faceMats: { nx: 'panel' } });
  k.aabb(scXMid, scHE, scZ0 - 0.15, scX1 + 0.15, scHE + 0.25, scZ1E + 0.15, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.flatDecal(scX1 - scXMid - 2 * T - 0.04, scZ1E - scZ0 - 2 * T - 0.04, 'floor', (scXMid + scX1) / 2, 0.015, (scZ0 + scZ1E) / 2, { seg: 5 });

  // 2F Concrete Floor Deck (y = 3.6) with interior stairwell & yellow safety railings (step_37_shot_2!).
  k.aabb(scXMid + T, slabB, scZ0 + T, 6.4, U, scZ1E - T, 'concreteDark', { faceMats: { ny: 'ceiling' } }); // main 2F room
  k.aabb(6.4, slabB, scZ0 + T, scX1 - T, U, 46.8, 'concreteDark', { faceMats: { ny: 'ceiling' } }); // north stair landing
  k.aabb(8.8, slabB, 46.8, scX1 - T, U, scZ1E - T, 'concreteDark', { faceMats: { ny: 'ceiling' } }); // east 2F gallery
  k.aabb(6.4, slabB, 53.2, 8.8, U, scZ1E - T, 'concreteDark', { faceMats: { ny: 'ceiling' } }); // south stair return
  k.stairs(6.4, 0, 46.8, 8.8, U, 53.2, '-z', 'stairs', 14);
  railing(k, 6.4, 46.8, 6.4, 53.2, U, 1.0, true, 'railYellow');
  railing(k, 8.8, 46.8, 8.8, 53.2, U, 1.0, true, 'railYellow');
  railing(k, 6.4, 53.2, 8.8, 53.2, U, 1.0, true, 'railYellow');

  // Interior cover in South Hall (1F & 2F).
  crate(k, -17.6, 52.8, 1.3);
  crate(k, 1.6, 54.6, 1.4);
  k.box(3.4, 1.0, 1.0, 'console', 1.0, 0, 50.2);
  crate(k, -5.8, 53.8, 1.2, U);
  ceilingLamp(k, -15.4, 49.0, scHW, 10);
  ceilingLamp(k, 0.5, 50.4, slabB, 10);
  ceilingLamp(k, 0.5, 50.4, scHE, 11);

  // South-East Spawn Plaza (E4) & SW Yard (E2) cover.
  k.aabb(16.6, 0, 45.4, 19.6, 1.0, 46.2, 'sandbag');
  crate(k, 21.6, 50.4, 1.2);
  barrels(k, [[-28.8, 37.6], [-28.2, 38.2]], 'barrel');
  lampPost(k, 14.6, 42.4);
  lampPost(k, 21.8, 54.6);
  lampPost(k, -24.2, 42.0);
}

// ---------------------------------------------------------------------------------------------
// Zone G: Out-of-Bounds Industrial Backdrop, West Railway & Mount Yamantau Surround
// ---------------------------------------------------------------------------------------------

function backdrop(k: MapKit): void {
  // 1) Twin Tall North-East Concrete Silos "1" and "2" (A4 outside NE perimeter — Bare Load Screen!).
  const twinSilos: [number, number, string][] = [
    [px(338), pz(44), 'num1'],
    [px(379), pz(44), 'num2'],
  ];
  for (const [sx, sz, numMat] of twinSilos) {
    k.cyl(4.4, 21.5, 14, 'silo', sx, 10.75, sz, { collide: false });
    k.cyl(4.2, 0.8, 14, 'roofSnow', sx, 21.9, sz, { collide: false });
    k.wallDecal(4.0, 4.0, numMat, sx, 15.2, sz + 4.46, 0, { uv: 'raw', seg: 1 });
  }

  // 2) Big Dark North-West Factory Block (A2 outside outline, x=144..216, y=16..126).
  k.aabb(px(144), 0, pz(16), px(216), 11.5, pz(126), 'corrDark', { collide: false, faceMats: { py: 'roofSnow' } });
  k.aabb(px(154), 11.5, pz(32), px(206), 13.4, pz(110), 'concreteDark', { collide: false, faceMats: { py: 'roofSnow' } });

  // 3) West Out-of-Bounds Railway Line & Soviet Freight Train (wiki trivia + Bird's Eye View!).
  k.flatDecal(3.6, 130, 'rails', -53.5, 0.014, 0, { seg: 12 });
  for (const z of [-28, -10, 8]) {
    k.aabb(-55.2, 0.8, z - 7.5, -51.8, 4.2, z + 7.5, z === -10 ? 'container2' : 'corrDark', { collide: false, faceMats: { py: 'roofSnow' } });
    k.aabb(-54.9, 0.0, z - 7.0, -52.1, 0.8, z + 7.0, 'steelDark', { collide: false });
  }

  // 4) South-West Watchtower (E1, seen at top-center-left of Bird's Eye View!).
  k.aabb(-37.5, 0, 50.5, -31.5, 14.5, 56.5, 'concreteDark', { collide: false });
  k.aabb(-38.2, 14.5, 49.8, -30.8, 15.2, 57.2, 'roofSnow', { collide: false });

  // 5) South & East Out-of-Bounds Industrial Blocks (matching dark silhouettes on Map_WMD_BO.png).
  k.aabb(px(176), 0, pz(472), px(312), 9.0, pz(510), 'corrDark', { collide: false, faceMats: { py: 'roofSnow' } });
  k.aabb(px(90), 0, pz(294), px(136), 8.2, pz(368), 'concreteDark', { collide: false, faceMats: { py: 'roofSnow' } });
  k.aabb(px(426), 0, pz(210), px(482), 9.5, pz(340), 'corrDark', { collide: false, faceMats: { py: 'roofSnow' } });

  // 6) Snow-laden Yamantau spruce forest ringing the compound outside the fence.
  const treeSpots: P2[] = [
    [-58, -56], [-48, -62], [-38, -68], [-22, -72], [4, -70], [18, -68], [46, -64], [54, -48],
    [56, -24], [58, 2], [62, 34], [54, 54], [42, 64], [24, 68], [-8, 72], [-32, 68],
    [-46, 56], [-56, 36], [-62, 14], [-64, -12], [-62, -36], [-42, -46], [48, -34], [48, 42],
  ];
  for (const [tx, tz] of treeSpots) {
    pine(k, tx, tz, 9 + hash(tx, tz) * 6, 0);
  }

  // 7) Towering Mount Yamantau peaks encircling the valley.
  k.backdropRing('mountainsFar', 260, 10, 270, 88, -12, 0.25);
  k.backdropRing('mountains', 185, 12, 195, 62, -8, 0.0);
}

// ---------------------------------------------------------------------------------------------
// Map assembly: spawns, objectives, lighting presets & hotspots
// ---------------------------------------------------------------------------------------------

export function buildWmd(): MapData {
  const k = new MapKit();
  groundAndRoads(k);
  perimeter(k);
  northCompound(k);
  westZone(k);
  centralProcessing(k);
  eastWing(k);
  building3(k);
  southZone(k);
  backdrop(k);

  // ---- spawns ----
  const S = PI;
  const sp = (x: number, y: number, z: number, yaw = 0): SpawnPoint => ({ x, y, z, yaw });

  // Team 0 (North Compound / A3–A4 Silo Yard): 10 spawns, >= 3.5 m apart, facing south.
  const team0Coords: P2[] = [
    [-6.8, -52.8], [-6.8, -47.0], [-6.8, -41.0], [2.0, -50.6], [10.4, -48.6],
    [11.2, -43.2], [17.8, -37.6], [24.6, -39.6], [32.4, -41.8], [31.2, -37.2],
  ];
  const team0 = team0Coords.map(([x, z]) => sp(x, 0, z, S));

  // Team 1 (South Compound / E2–E4 Plaza & Alley): 10 spawns, >= 3.5 m apart, > 72 m from every Team 0 spawn!
  const team1Coords: P2[] = [
    [15.4, 53.6], [19.8, 53.6], [15.4, 48.2], [19.8, 48.2], [16.0, 42.8],
    [20.6, 44.6], [-3.6, 41.2], [-12.0, 41.2], [-23.4, 40.6], [-26.0, 35.2],
  ];
  const team1 = team1Coords.map(([x, z]) => sp(x, 0, z, 0));

  // FFA: 18 spawns across all landmarks including every upper floor & Sniper Catwalk.
  const ffaAt: [number, number, number][] = [
    [-6.5, 0, -48.0], [18.0, 0, -37.5], [-20.0, 0, -29.0], [-36.0, 0, -6.0],
    [-25.4, L.bridge, -13.0], [-20.0, L.bridge, -21.0], [2.0, 0, -5.5], [-10.5, L.upper, -14.8],
    [10.4, L.upper, -8.6], [21.5, 0, -10.5], [34.5, 0, -2.0], [32.5, L.upper, 0.0],
    [34.0, 0, 26.0], [-10.0, 0, 8.5], [-16.0, 0, 21.5], [-16.0, L.barracksUpper, 16.5],
    [3.3, L.upper, 27.5], [17.6, 0, 50.5],
  ];
  const ffa = ffaAt.map(([x, y, z]) => sp(x, y, z, yawTo(x, z, 0, 0)));

  // S&D spawns: 8 attackers north, 8 defenders south.
  const attackers = team0.slice(0, 8);
  const defenders = team1.slice(0, 8);

  // ---- objectives ----
  const P = (id: string, x: number, y: number, z: number, radius: number, team?: 0 | 1): ObjectivePoint =>
    team === undefined ? { id, x, y, z, radius } : { id, x, y, z, radius, team };

  // Domination: A in North Yard, B at Central Processing South Entrance (equidistant within < 2%!), C in South-East Yard.
  const dom = [
    P('A', 12.2, 0, -33.2, 3),
    P('B', -2.0, 0, 0.5, 3),
    P('C', 12.0, 0, 34.5, 3),
  ];

  // Search & Destroy: A in Building 3 west bay, B beside C4 Curved Rail Dock (both > 48 m from attackers).
  const sd = [
    P('A', -16.5, 0, 20.0, 1.6, 1),
    P('B', 20.0, 0, 8.5, 1.6, 1),
  ];

  // Headquarters: 8 points across major landmarks.
  const hq = [
    P('hq1', 2.0, 0, -5.5, 3.5),
    P('hq2', -16.5, 0, 21.5, 3.0),
    P('hq3', 35.0, 0, -2.5, 3.0),
    P('hq4', 12.2, 0, -33.2, 3.0),
    P('hq5', -36.0, 0, -5.0, 3.0),
    P('hq6', 20.5, 0, -9.0, 2.8),
    P('hq7', 12.0, 0, 34.5, 3.0),
    P('hq8', -20.0, 0, -29.0, 3.0),
  ];

  const hot = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
  const hotspots: Vec3[] = [
    hot(12.2, 0, -33.2),
    hot(-2.0, 0, 0.5),
    hot(12.0, 0, 34.5),
    hot(2.0, 0, -5.5),
    hot(-10.5, L.upper, -14.8),
    hot(10.4, L.upper, -8.6),
    hot(-25.4, L.bridge, -13.0),
    hot(-20.0, L.bridge, -21.0),
    hot(-36.0, 0, -5.0),
    hot(-20.0, 0, -29.0),
    hot(20.5, 0, -9.0),
    hot(35.0, 0, -2.5),
    hot(32.5, L.upper, 0.0),
    hot(26.0, L.upper, 6.5),
    hot(-16.5, 0, 21.5),
    hot(-16.0, L.barracksUpper, 16.5),
    hot(-29.2, 0, 24.0),
    hot(3.3, L.upper, 27.5),
    hot(12.0, L.upper, 35.0),
    hot(0.5, L.upper, 48.0),
    hot(34.0, 0, 26.0),
    hot(17.6, 0, 50.5),
  ];

  return {
    id: 'wmd',
    name: 'WMD',
    bounds: WMD_BOUNDS,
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
        id: 'overcast',
        name: 'Overcast',
        clock: '11:40',
        sky: 'wm_skyOvercast',
        unlit: [1, 1, 1],
        skyRot: 0,
        sunDir: unitVec(-0.25, 0.52, -0.82),
        sun: [1.04, 1.02, 0.96],
        amb: [0.54, 0.58, 0.65],
        fog: [0.80, 0.84, 0.88],
        fogNear: 42,
        fogFar: 185,
        lights: { lamp: 0.42, beacon: 1 },
        glow: 0.42,
      },
      {
        id: 'dusk',
        name: 'Yamantau Dusk',
        clock: '17:50',
        sky: 'wm_skyDusk',
        unlit: [0.88, 0.9, 0.96],
        skyRot: PI * 0.45,
        sunDir: unitVec(0.68, 0.24, -0.45),
        sun: [0.64, 0.56, 0.62],
        amb: [0.35, 0.38, 0.47],
        fog: [0.52, 0.55, 0.64],
        fogNear: 18,
        fogFar: 105,
        lights: { lamp: 1, beacon: 1 },
        glow: 1,
      },
    ],
    defaultTime: 'overcast',
    hotspots,
  };
}
