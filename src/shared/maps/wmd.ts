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
 *   North Compound    A3–A4 (team 0 spawn): the Pump House, circular Silo Base, north snow yard,
 *                     twin tall silos "1" & "2" towering outside the NE fence, overhead steam pipe
 *   NW Warehouse      B2: snow-roofed industrial bay flanking the north-west corner
 *   West Catwalk      B2–C2: elevated steel pipe bridge (y 3.4) with east stairs, linked south into
 *                     the two-storey West Guardhouse sniper tower overlooking mid
 *   West Loading Bay  C1: snowy loading yard, shipping container, covered dock bay; freight railway
 *                     running north-south outside the west fence
 *   Central Processing C3: the iconic two-storey blue-corrugated Steam Hall with twin giant vats and
 *                     smokestacks "4" & "3" rising through the pitched snow roof, exterior west
 *                     stairs and interior east stairs to the upper walkway (y 3.6), space capsule
 *   Curved Rail Track B3–C4–D3: sweeping muddy-snowy railway loop curving around Central Processing
 *   East Wing "2"     C4–C5: two-storey brick & concrete warehouse with upper sniper gallery (y 3.6)
 *                     and C4 covered loading dock looking west over the curved road and mid
 *   Building 3        D2–D3: long two-storey pitched brown-roofed warehouse ("3" on east gable) with
 *                     exterior west stairs and interior east stairs to the north-facing upper balcony
 *   SE Shed & Yard    D3–D4: semi-open corrugated brown garage shed, SE Pump Room, snow flank yard
 *   South Compound    E2–E4 (team 1 spawn): white-roofed South Command Hall with rooftop HVAC units,
 *                     wide SE spawn plaza and SW flank yard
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
  rail: { texture: 'sm_rail', side: 'double', uvMul: [1 / 1.2, 1 / 1.1] },
  stairs: { texture: 'rust_stairs', tint: 0x9aa4ae, uvMul: [1 / 1.2, 1 / 1.2] },
  glass: { texture: 'bo_glass', tint: 0xb2c4d0, emissive: 0.14 },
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
function railing(k: MapKit, ax: number, az: number, bx: number, bz: number, y = 0, h = 1.0, clip = false): void {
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

  lampPost(k, px(234), pz(68));
  lampPost(k, px(304), pz(104));
  lampPost(k, px(374), pz(140));
}

// ---------------------------------------------------------------------------------------------
// Zone B: NW Warehouse (B2), West Catwalk/Bridge, West Guardhouse (C2), West Loading Bay (C1)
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
  k.stairs(-15.6, 0, brZ0 + 0.15, -9.6, L.bridge, brZ1 - 0.15, '-x', 'stairs', 15);
  // Railings along bridge (leaving open south-west link to Guardhouse and an east drop gap).
  railing(k, brX0, brZ0, brX1, brZ0, L.bridge, 1.0, true);
  railing(k, brX0, brZ1, -26.8, brZ1, L.bridge, 1.0, true);
  railing(k, -24.0, brZ1, -18.2, brZ1, L.bridge, 1.0, true);

  // Connector catwalk from Bridge south into West Guardhouse upper level (x = -26.8..-24.0, z = -19.8..-17.28).
  k.aabb(-26.8, L.bridge - 0.25, brZ1, -24.0, L.bridge, pz(192), 'grate', { faceMats: { ny: 'steelDark' } });
  railing(k, -26.8, brZ1, -26.8, pz(192), L.bridge, 1.0, true);
  railing(k, -24.0, brZ1, -24.0, pz(192), L.bridge, 1.0, true);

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

  // South Sniper Wing / Raised Deck of C2 (x = -24.2..-18.9, z = -8.64..-2.70):
  // Ground floor open garage/shelter, walkable upper grated balcony at y = L.bridge (3.4) with clear drop edge!
  const swX0 = -24.2;
  const swZ1 = pz(246); // -2.70
  k.aabb(swX0, L.bridge - 0.25, ghZ1, ghX1, L.bridge, swZ1, 'grate', { faceMats: { ny: 'steelDark' } });
  for (const x of [swX0 + 0.2, ghX1 - 0.2]) k.box(0.28, L.bridge - 0.25, 0.28, 'steelDark', x, 0, swZ1 - 0.2);
  // Waist-high cover wall on east side of upper deck + open drop-off on south/west edge.
  k.aabb(ghX1 - 0.25, L.bridge, ghZ1, ghX1, L.bridge + 1.05, swZ1 - 1.8, 'concreteDark');
  railing(k, swX0, ghZ1, swX0, swZ1 - 2.0, L.bridge, 1.0, true);

  // West Loading Bay & Yard (C1): container + south covered loading bay flush on south outline (z = pz(290) = +9.18).
  k.aabb(px(122), 0, pz(240), px(146), 2.55, pz(250), 'container0'); // 6.48 x 2.70 m container
  const dkX0 = px(102); // -41.58
  const dkX1 = px(142); // -30.78 (flush on east corner)
  const dkZ0 = pz(266); // +2.70
  const dkZ1 = pz(290); // +9.18 (flush on south outline)
  room(k, dkX0, dkZ0, dkX1, dkZ1, 3.8, 'corrDark', {
    n: [{ a0: dkX0 + 1.6, a1: dkX1 - 1.6, y0: 0, y1: 3.0 }], // wide open loading bay
    s: [],
    w: [door((dkZ0 + dkZ1) / 2, 2.2)],
    e: [],
    inner: 'corr',
    floor: 'floor',
  });
  crate(k, dkX0 + 2.0, dkZ1 - 1.2, 1.2);
  barrels(k, [[dkX1 - 1.4, dkZ1 - 1.2], [dkX1 - 2.1, dkZ1 - 1.4]], 'barrelRed');
  k.aabb(px(92), 0, pz(228), px(98), 1.0, pz(242), 'sandbag');
  lampPost(k, px(112), pz(220));
  lampPost(k, px(152), pz(262));
}

// ---------------------------------------------------------------------------------------------
// Zone C: Central Processing / Steam Hall (C3) — Iconic Heart of WMD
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
    win(-15.2, -9.8, U + 0.9, U + 2.5), // sniper windows facing East Wing & Curved Road
    win(-7.6, -2.0, U + 0.9, U + 2.5),
  ];
  k.wall('x', x0, x1, z0 + T / 2, 0, H, T, 'blueCorr', nwHoles, { faceMats: { pz: 'panel' } });
  k.wall('x', x0, x1, z1 - T / 2, 0, H, T, 'blueCorr', swHoles, { faceMats: { nz: 'panel' } });
  k.wall('z', z0 + T, z1 - T, x0 + T / 2, 0, H, T, 'blueCorr', wwHoles, { faceMats: { px: 'panel' } });
  k.wall('z', z0 + T, z1 - T, x1 - T / 2, 0, H, T, 'blueCorr', ewHoles, { faceMats: { nx: 'panel' } });
  k.flatDecal(x1 - x0 - 2 * T - 0.04, z1 - z0 - 2 * T - 0.04, 'floor', (x0 + x1) / 2, 0.015, (z0 + z1) / 2, { seg: 6 });

  // Stepped pitched snow-covered roof (signature silhouette on Bird's Eye View & Load Screen).
  k.aabb(x0 - 0.2, H, z0 - 0.2, x1 + 0.2, H + 0.3, z1 + 0.2, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.aabb(x0 + 1.8, H + 0.3, z0 + 2.2, x1 - 1.8, H + 1.3, z1 - 2.2, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.aabb(x0 + 4.4, H + 1.3, z0 + 5.0, x1 - 4.4, H + 2.2, z1 - 5.0, 'roofSnow', { faceMats: { ny: 'ceiling' } });

  // TWO GIANT CIRCULAR STEAM VATS & SMOKESTACKS ("4" and "3") traced at (253, 218) & (276, 218).
  const vats: [number, number, string][] = [
    [px(253), pz(218), 'num4'],
    [px(276), pz(218), 'num3'],
  ];
  for (const [vx, vz, numMat] of vats) {
    // Ground-to-roof pressurized chemical vat core (radius 2.0 m -> 2.21 m aisle between them!).
    k.cyl(2.0, H, 14, 'novaTank', vx, H / 2, vz);
    // Giant concrete smokestack rising straight through the snow roof up to y = 21 m!
    k.cyl(1.85, 13.4, 14, 'silo', vx, H + 6.7, vz, { collide: false });
    k.cyl(1.92, 1.2, 14, 'steelDark', vx, H + 7.2, vz, { collide: false });
    // Stenciled "4" and "3" ringed numbers facing south & east (just like the loading screen!).
    k.wallDecal(2.6, 2.6, numMat, vx, H + 9.4, vz + 1.92, 0, { uv: 'raw', seg: 1 });
    k.wallDecal(2.6, 2.6, numMat, vx + 1.92, H + 9.4, vz, PI / 2, { uv: 'raw', seg: 1 });
  }

  // Upper Perimeter Catwalk / Mezzanine at y = U (3.6 m):
  // West gallery (x0+T .. -7.6), North gallery (z0+T .. -13.6), South gallery (-4.2 .. z1-T), East gallery (+8.6 .. x1-T).
  // Leaves a dramatic open central atrium around the twin vats so upper & lower floors fight each other!
  const slabB = U - 0.25;
  k.aabb(x0 + T, slabB, z0 + T, -7.6, U, z1 - T, 'grate', { faceMats: { ny: 'steelDark' } }); // West gallery
  k.aabb(-7.6, slabB, z0 + T, x1 - T, U, -13.6, 'grate', { faceMats: { ny: 'steelDark' } }); // North gallery
  k.aabb(-7.6, slabB, -4.0, x1 - T, U, z1 - T, 'grate', { faceMats: { ny: 'steelDark' } }); // South gallery
  k.aabb(8.8, slabB, -13.6, x1 - T, U, -4.0, 'grate', { faceMats: { ny: 'steelDark' } }); // East gallery
  // Support columns under the catwalk corners.
  for (const [cx, cz] of [[-7.8, -13.8], [-7.8, -4.2], [9.0, -13.8], [9.0, -4.2]] as const) {
    k.box(0.28, slabB, 0.28, 'steelDark', cx, 0, cz);
  }
  // Catwalk inner railings with open drop gaps so players/bots can drop cleanly to ground floor!
  railing(k, -7.6, -13.6, -7.6, -8.8, U, 1.0, true);
  railing(k, -7.6, -6.2, -7.6, -4.0, U, 1.0, true);
  railing(k, -7.6, -13.6, 4.0, -13.6, U, 1.0, true);
  railing(k, -3.5, -4.0, 5.5, -4.0, U, 1.0, true);

  // 1) Exterior West Staircase (traced on Map_WMD_BO.png at x=196..204, y=208..236!).
  const stX0 = x0 - 2.16; // -16.20 (2.70 m clear to West Guardhouse!)
  k.aabb(stX0, slabB, -15.4, x0, U, -12.8, 'grate', { faceMats: { ny: 'steelDark' } }); // upper landing
  k.box(0.24, slabB, 0.24, 'steelDark', stX0 + 0.16, 0, -15.2);
  k.box(0.24, slabB, 0.24, 'steelDark', stX0 + 0.16, 0, -12.95);
  k.stairs(stX0 + 0.06, 0, -12.8, x0 - 0.06, U, -5.6, '-z', 'stairs', 16); // run 7.2 m for 3.6 m rise
  railing(k, stX0, -15.4, x0, -15.4, U, 1.0, true);
  railing(k, stX0, -15.4, stX0, -12.8, U, 1.0, true);

  // 2) Interior South-West Staircase rising west (-x) into the West Gallery (clean second route up!).
  // Bottom at x = -1.6, top at x = -7.6 along z = -6.0..-4.0 (2.0 m wide, 6.0 m run for 3.6 m rise!).
  k.stairs(-7.6, 0, -6.0, -1.6, U, -4.0, '-x', 'stairs', 16);

  // Space Capsule / Nova 6 Containment Pod on the ground floor west bay (BO1 WMD trivia!).
  k.cyl(1.15, 2.2, 10, 'capsule', -10.8, 1.1, -9.2);
  k.cyl(0.7, 0.8, 10, 'steelDark', -10.8, 2.6, -9.2, { collide: false });
  k.aabb(-12.2, 0, -10.6, -9.4, 0.25, -7.8, 'hazard', { collide: false });

  // Ground floor cover: control screens, Nova 6 barrels, crates.
  k.aabb(-5.4, 0, -16.6, -1.2, 1.1, -15.8, 'console', { faceMats: { py: 'steel' } });
  k.aabb(5.0, 0, -1.2, 8.6, 1.1, -0.4, 'console', { faceMats: { py: 'steel' } });
  barrels(k, [[6.8, -14.8], [7.5, -15.2], [-11.6, -2.0]], 'barrelYellow');
  crate(k, -12.2, -15.2, 1.2);
  crate(k, 10.6, -15.2, 1.1, U); // upper floor cover

  // Weathered timber lean-to porch on SE exterior (seen on Bare Load Screen WMD BO.jpg!).
  k.aabb(x1, 2.6, -2.8, x1 + 2.4, 2.8, 0.0, 'brownRoof');
  k.box(0.2, 2.6, 0.2, 'wood', x1 + 2.2, 0, -2.6);
  k.box(0.2, 2.6, 0.2, 'wood', x1 + 2.2, 0, -0.2);

  ceilingLamp(k, -10.8, -8.6, slabB, 8);
  ceilingLamp(k, 2.0, -8.6, H, 12);
  ceilingLamp(k, -10.8, -8.6, H, 10);
  ceilingLamp(k, 10.4, -8.6, H, 9);
}

// ---------------------------------------------------------------------------------------------
// Zone D: East Wing "2" (C4–C5), C4 Covered Loading Dock, SE Guard Shack & SE Pump Room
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
    w: [door(-13.5, 2.4, 2.8), win(-16.8, -10.2, U + 0.9, U + 2.5)],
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
    upperDoor(6.2, U, 2.2, 2.6), // exits west onto C4 Covered Dock Roof!
    win(-7.0, 2.8, U + 0.9, U + 2.5), // iconic upper sniper window bank overlooking Curved Road!
    win(9.2, 14.8, U + 0.9, U + 2.5),
  ], { faceMats: { px: 'panel' } });
  k.wall('z', ewZMid + T, ewZ1 - T, ewX1S - T / 2, 0, H, T, 'brickDark', [], { faceMats: { nx: 'panel' } });
  k.aabb(ewX0 - 0.15, H, ewZMid, ewX1S + 0.15, H + 0.25, ewZ1 + 0.15, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.flatDecal(ewX1S - ewX0 - 2 * T - 0.04, ewZ1 - ewZMid - 2 * T - 0.04, 'floor', (ewX0 + ewX1S) / 2, 0.015, (ewZMid + ewZ1) / 2, { seg: 5 });

  // Stenciled "2" on west brick wall facing Central Processing (Bare Load Screen WMD BO.jpg!).
  k.wallDecal(2.8, 2.8, 'num2', ewX0 - 0.03, 4.4, -8.5, -PI / 2, { uv: 'raw', seg: 1 });

  // Upper Sniper Gallery inside East Wing (y = 3.6) along the west wall (ewX0+T .. 35.6).
  k.aabb(ewX0 + T, slabB, ewZ0 + T, 35.6, U, ewZ1 - T, 'concreteDark', { faceMats: { ny: 'ceiling' } });
  for (const z of [-10.0, -1.0, 8.0]) k.box(0.28, slabB, 0.28, 'steelDark', 35.4, 0, z);
  railing(k, 35.6, ewZ0 + T, 35.6, 5.2, U, 1.0, true);
  railing(k, 35.6, 11.4, 35.6, ewZ1 - T, U, 1.0, true);
  // Interior staircase rising north (-z) along the east side of the gallery (width 2.2 m, run 6.4 m).
  k.aabb(35.6, slabB, 5.2, 37.8, U, 7.2, 'grate', { faceMats: { ny: 'steelDark' } }); // top landing
  k.stairs(35.6, 0, 7.2, 37.8, U, 13.6, '-z', 'stairs', 16);

  // Ground floor cover in East Wing: pallet crates, Nova 6 drums, steel shelves.
  crate(k, 39.8, -5.0, 1.4);
  crate(k, 39.8, -3.5, 1.2);
  crate(k, 39.8, 2.5, 1.4);
  barrels(k, [[31.4, -15.4], [32.1, -15.0], [39.6, 12.6]], 'barrel');
  ceilingLamp(k, 33.2, -13.5, H, 10);
  ceilingLamp(k, 35.6, 4.0, H, 11);
  ceilingLamp(k, 33.2, 4.0, slabB, 9);

  // C4 Covered Loading Dock (west of East Wing south half, x = 23.0..29.16, z = +1.0..+13.5):
  // Open ground floor loading shelter with walkable upper deck at y = U (3.6) accessible from East Wing!
  const dkX0 = 23.0;
  const dkZ0 = 1.0;
  const dkZ1 = 13.5;
  k.aabb(dkX0, slabB, dkZ0, ewX0, U, dkZ1, 'concreteDark', { faceMats: { ny: 'ceiling', py: 'roofSnow' } });
  for (const z of [dkZ0 + 0.3, (dkZ0 + dkZ1) / 2, dkZ1 - 0.3]) k.box(0.32, slabB, 0.32, 'steelDark', dkX0 + 0.25, 0, z);
  // Railings around C4 deck with an open west drop-down gap onto the curved road!
  railing(k, dkX0, dkZ0, ewX0, dkZ0, U, 1.0, true);
  railing(k, dkX0, dkZ1, ewX0, dkZ1, U, 1.0, true);
  railing(k, dkX0, dkZ0, dkX0, 5.2, U, 1.0, true);
  railing(k, dkX0, 8.6, dkX0, dkZ1, U, 1.0, true);
  // Iconic giant wooden cable spool on the curved road (Bare Load Screen foreground!).
  k.cyl(1.15, 1.35, 12, 'wood', px(308), 1.15, pz(286), { axis: 'x' });
  k.cyl(0.65, 1.5, 10, 'steelDark', px(308), 1.15, pz(286), { axis: 'x', collide: false });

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

  // Covered overhead insulated pipe spanning from SE Guard Shack (+7.0) east to SE Pump Room (+18.5).
  k.cyl(0.55, 11.5, 8, 'pipe', 12.75, 3.8, 14.4, { axis: 'x', collide: false });
  k.aabb(7.0, 3.25, 13.4, 18.5, 3.45, 15.4, 'corrDark', { collide: false });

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
// Zone E: Building 3 — SW Brown-Roofed Warehouse (D2–D3) & West Annex
// ---------------------------------------------------------------------------------------------

function building3(k: MapKit): void {
  const x0 = px(160); // -25.92
  const x1 = px(256); // 0.00
  const z0 = pz(306); // +13.50
  const z1 = pz(364); // +29.16
  const U = L.barracksUpper; // 3.4
  const slabB = U - 0.25;
  const H = 6.8;

  // Outer walls of Building 3 (concrete/wood industrial base + dark siding, full 0..H).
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
    door(21.4, 2.8, 2.8), // wide east warehouse doorway
    win(16.0, 20.0, U + 0.9, U + 2.4), // east sniper windows over SE Plaza!
    win(22.4, 26.6, U + 0.9, U + 2.4),
  ], { faceMats: { nx: 'panel' } });

  // Ground-floor dividing wall separating West & East bays (stops cleanly below upper slab).
  k.wall('z', z0 + T, z1 - T, -12.6, 0, slabB, 0.25, 'panel', [door(17.5, 2.4), door(25.2, 2.4)]);
  k.flatDecal(x1 - x0 - 2 * T - 0.04, z1 - z0 - 2 * T - 0.04, 'floor', (x0 + x1) / 2, 0.015, (z0 + z1) / 2, { seg: 6 });

  // Stepped Pitched Rusty-Brown Corrugated Roof (iconic centrepiece on Bird's Eye View!).
  k.aabb(x0 - 0.25, H, z0 - 0.25, x1 + 0.25, H + 0.35, z1 + 0.25, 'brownRoof', { faceMats: { ny: 'ceiling' } });
  k.aabb(x0 + 0.2, H + 0.35, z0 + 2.4, x1 - 0.2, H + 1.15, z1 - 2.4, 'brownRoof', { faceMats: { ny: 'ceiling' } });
  k.aabb(x0 + 0.5, H + 1.15, z0 + 5.2, x1 - 0.5, H + 1.9, z1 - 5.2, 'brownRoof', { faceMats: { ny: 'ceiling' } });
  // Stenciled "3" on the east gable end (exact match to Bird's Eye View!).
  k.wallDecal(2.6, 2.6, 'num3', x1 + 0.04, 4.1, (z0 + z1) / 2, PI / 2, { uv: 'raw', seg: 1 });

  // Upper Balcony Floor (y = 3.4) along north & east interior, leaving south-center stairwell atrium.
  k.aabb(x0 + T, slabB, z0 + T, x1 - T, U, 19.6, 'grate', { faceMats: { ny: 'steelDark' } }); // full north upper gallery
  k.aabb(x0 + T, slabB, 19.6, -21.0, U, z1 - T, 'grate', { faceMats: { ny: 'steelDark' } }); // west upper return
  k.aabb(-4.6, slabB, 19.6, x1 - T, U, z1 - T, 'grate', { faceMats: { ny: 'steelDark' } }); // east upper return
  for (const x of [-21.2, -4.8]) k.box(0.28, slabB, 0.28, 'steelDark', x, 0, 19.8);
  // Railings along balcony edges (with open drop gap in center!).
  railing(k, -21.0, 19.6, -14.2, 19.6, U, 1.0, true);
  railing(k, -11.0, 19.6, -6.8, 19.6, U, 1.0, true);

  // 1) Exterior West Staircase (traced on Map_WMD_BO.png at x=152..160, y=316..344!).
  const stX0 = x0 - 2.0; // -27.92 (2.86 m clear in West Alley to perimeter -30.78!)
  k.aabb(stX0, slabB, 13.8, x0, U, 16.2, 'grate', { faceMats: { ny: 'steelDark' } }); // upper landing
  k.box(0.24, slabB, 0.24, 'steelDark', stX0 + 0.16, 0, 14.0);
  k.box(0.24, slabB, 0.24, 'steelDark', stX0 + 0.16, 0, 16.05);
  k.stairs(stX0 + 0.06, 0, 16.2, x0 - 0.06, U, 23.4, '-z', 'stairs', 15); // 7.2 m run for 3.4 m rise
  railing(k, stX0, 13.8, x0, 13.8, U, 1.0, true);
  railing(k, stX0, 13.8, stX0, 16.2, U, 1.0, true);

  // 2) Interior East Staircase rising north (-z) into the East/North Balcony (width 2.0 m, run 6.2 m).
  k.stairs(-6.6, 0, 19.6, -4.6, U, 25.8, '-z', 'stairs', 15);

  // Interior cover: Nova 6 crates, tables, barrels.
  crate(k, -23.8, 22.0, 1.3);
  crate(k, -15.6, 27.6, 1.2);
  crate(k, -1.8, 15.6, 1.2);
  barrels(k, [[-9.6, 15.2], [-8.9, 15.4], [-22.4, 27.6]], 'barrelRed');
  ceilingLamp(k, -19.2, 21.4, H, 10);
  ceilingLamp(k, -6.6, 21.4, H, 10);
  ceilingLamp(k, -19.2, 16.5, slabB, 8);

  // Overhead yellow steam pipe exiting Building 3's east gable north-east toward C4 (Bird's Eye View!).
  k.cyl(0.4, 14.0, 8, 'pipeYellow', 3.5, 4.6, 18.0, { axis: 'x', collide: false });

  // Small Storage Hut north-west of Building 3 (traced at x=168..188, y=268..296, clear >= 2.8 m all sides).
  room(k, px(170), pz(270), px(188), pz(294), 3.4, 'corr', {
    n: [door(px(179), 1.8)],
    s: [door(px(179), 1.8)],
    w: [win(pz(276), pz(288))],
    e: [door(pz(282), 1.8)],
    inner: 'panel',
    floor: 'floor',
  });
  crate(k, px(208), pz(284), 1.2);
  lampPost(k, px(154), pz(302));
  lampPost(k, px(218), pz(300));
}

// ---------------------------------------------------------------------------------------------
// Zone F: SE Shed / Garage (D3–D4) & South Spawn Compound (E2–E4, Team 1 Spawn)
// ---------------------------------------------------------------------------------------------

function southZone(k: MapKit): void {
  // SE Shed / Covered Garage (D3–D4): open-sided brown corrugated metal shelter at x=3.5..23.2, z=30.0..39.5.
  const shX0 = 3.5;
  const shX1 = 23.2; // 2.72 m clear to east perimeter px(352) = +25.92!
  const shZ0 = 30.0;
  const shZ1 = 39.5;
  const shH = 4.0;
  // Roof on steel columns + partial brick side walls (wide open drive-through bays on all 4 sides!).
  k.aabb(shX0 - 0.2, shH, shZ0 - 0.2, shX1 + 0.2, shH + 0.28, shZ1 + 0.2, 'brownRoof', { faceMats: { ny: 'ceiling' } });
  k.aabb(shX0 + 0.3, shH + 0.28, shZ0 + 2.2, shX1 - 0.3, shH + 0.9, shZ1 - 2.2, 'brownRoof', { faceMats: { ny: 'ceiling' } });
  k.flatDecal(shX1 - shX0 - 0.6, shZ1 - shZ0 - 0.6, 'floor', (shX0 + shX1) / 2, 0.015, (shZ0 + shZ1) / 2, { seg: 4 });
  for (const x of [shX0 + 0.2, 10.0, 16.6, shX1 - 0.2]) {
    k.box(0.28, shH, 0.28, 'steelDark', x, 0, shZ0 + 0.2);
    k.box(0.28, shH, 0.28, 'steelDark', x, 0, shZ1 - 0.2);
  }
  // Partial brick divider & side windbreak walls (wide >= 3.5 m openings everywhere).
  k.wall('z', shZ0 + 2.6, shZ1 - 2.6, shX0 + 0.2, 0, shH, 0.28, 'brickDark');
  k.wall('z', shZ0 + 2.6, shZ1 - 2.6, shX1 - 0.2, 0, shH, 0.28, 'brickDark');
  // Parked military truck & Nova 6 cargo inside the SE Shed.
  truck(k, 17.6, 34.8, 'x', 'truckBlue');
  crate(k, 7.6, 34.8, 1.3);
  barrels(k, [[6.4, 34.4], [6.6, 35.3]], 'barrelYellow');
  ceilingLamp(k, 8.2, 34.8, shH, 9);
  ceilingLamp(k, 18.2, 34.8, shH, 9);

  // South Command / Shipping Hall (E2–E3): flush against south outline (z = 54.54 west, z = 57.24 east).
  // Enterable two-part hall with wide bays facing north (South Alley), east (E4 Spawn Plaza) and west (E2 Yard).
  const scX0 = px(176); // -21.60
  const scXMid = px(222); // -9.18
  const scX1 = px(304); // +12.96
  const scZ0 = pz(418); // +43.74
  const scZ1W = pz(458); // +54.54 (flush with E2 south outline!)
  const scZ1E = pz(468); // +57.24 (flush with E3 south outline!)
  const scH = 5.2;

  // West wing of South Hall (open east into East wing).
  room(k, scX0, scZ0, scXMid, scZ1W, scH, 'wallWhite', {
    n: [door(-15.4, 2.8, 3.0), win(-20.4, -17.6), win(-13.0, -10.4)],
    s: [],
    w: [door(49.2, 2.6, 3.0), win(45.2, 47.0)],
    e: null,
    inner: 'panel',
    floor: 'floor',
  });
  // East wing of South Hall (open west into West wing for z = scZ0..scZ1W).
  k.wall('x', scXMid, scX1, scZ0 + T / 2, 0, scH, T, 'wallWhite', [
    door(-3.2, 2.8, 3.0),
    door(6.6, 2.8, 3.0),
    win(-0.4, 3.8),
  ], { faceMats: { pz: 'panel' } });
  k.wall('x', scXMid, scX1, scZ1E - T / 2, 0, scH, T, 'wallWhite', [], { faceMats: { nz: 'panel' } });
  k.wall('z', scZ1W, scZ1E - T, scXMid + T / 2, 0, scH, T, 'wallWhite', [], { faceMats: { px: 'panel' } });
  k.wall('z', scZ0 + T, scZ1E - T, scX1 - T / 2, 0, scH, T, 'wallWhite', [
    door(47.2, 2.6, 3.0),
    door(53.2, 2.6, 3.0),
    win(49.4, 51.2),
  ], { faceMats: { nx: 'panel' } });
  k.aabb(scXMid, scH, scZ0 - 0.15, scX1 + 0.15, scH + 0.25, scZ1E + 0.15, 'roofSnow', { faceMats: { ny: 'ceiling' } });
  k.flatDecal(scX1 - scXMid - 2 * T - 0.04, scZ1E - scZ0 - 2 * T - 0.04, 'floor', (scXMid + scX1) / 2, 0.015, (scZ0 + scZ1E) / 2, { seg: 5 });

  // Two beige rooftop HVAC units on E2 roof (exact match to Map_WMD_BO.png!).
  k.trim(3.2, 1.2, 2.6, 'concrete', -17.6, scH + 0.25, 48.0);
  k.trim(3.2, 1.2, 2.6, 'concrete', -12.6, scH + 0.25, 48.0);

  // Interior cover in South Hall.
  crate(k, -17.6, 52.8, 1.3);
  crate(k, 1.6, 54.6, 1.4);
  k.box(3.4, 1.0, 1.0, 'console', 2.0, 0, 50.2);
  ceilingLamp(k, -15.4, 49.0, scH, 10);
  ceilingLamp(k, 2.0, 50.4, scH, 11);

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
    [-6.8, -52.8], [-6.8, -47.0], [-6.8, -41.0], [2.0, -51.4], [10.4, -48.6],
    [11.2, -43.2], [17.8, -37.6], [24.6, -39.6], [32.4, -41.8], [31.2, -37.2],
  ];
  const team0 = team0Coords.map(([x, z]) => sp(x, 0, z, S));

  // Team 1 (South Compound / E2–E4 Plaza & Alley): 10 spawns, >= 3.5 m apart, > 72 m from every Team 0 spawn!
  const team1Coords: P2[] = [
    [15.4, 53.6], [19.8, 53.6], [15.4, 48.2], [19.8, 48.2], [16.0, 42.8],
    [20.6, 42.8], [-3.6, 41.2], [-12.0, 41.2], [-23.4, 40.6], [-26.0, 35.2],
  ];
  const team1 = team1Coords.map(([x, z]) => sp(x, 0, z, 0));

  // FFA: 18 spawns across all landmarks including every upper floor.
  const ffaAt: [number, number, number][] = [
    [-6.5, 0, -48.0], [18.0, 0, -37.5], [-20.0, 0, -29.0], [-36.0, 0, -6.0],
    [-25.4, L.bridge, -13.0], [-20.0, L.bridge, -21.0], [2.0, 0, -5.5], [-10.5, L.upper, -14.8],
    [10.4, L.upper, -8.6], [21.5, 0, -10.5], [34.5, 0, -2.0], [32.5, L.upper, 0.0],
    [34.0, 0, 26.0], [-10.0, 0, 8.5], [-16.0, 0, 21.5], [-16.0, L.barracksUpper, 16.5],
    [12.0, 0, 34.5], [17.6, 0, 50.5],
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
