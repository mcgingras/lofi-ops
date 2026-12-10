/**
 * Radiation (recreation of Black Ops 1's Radiation, `mp_radiation`: a Soviet uranium processing
 * plant at Vorkuta, 1963; owner: maps-bo). Traced directly from the BO1 colour overhead with its
 * A1..E5 grid (512 px, Map_Radiation_BO.png), cross-checked against the BO1 minimap, bird's eye
 * view, loading screen, and 19 BO1 Xbox 360 in-game walkthrough screenshots; see
 * docs/maps/radiation-reference.md for sources, scale, elevation tiers and callouts.
 *
 * Coordinates are written in overhead pixels and converted with `px`/`pz` (0.25 m per pixel,
 * origin at overhead pixel (256, 288) — dead centre of the Blast Doors). Metres, +x east, +z south
 * (north is up on the overhead), yaw 0 faces north (-z).
 *
 *   Blast Doors      central steel double-leaf doors (C3, origin 0, 0) with yellow/black hazard
 *                    curbing and angled side blast-door guard rims over the Underground Bunker
 *   Tunnel           underground bunker (y = -2.6) beneath the Blast Doors with 3 wide ramp
 *                    entrances (NW-West C2, SW-West C2, East C4), steel floor grates, overhead
 *                    I-beam ceiling ribs, wire-mesh trim, amber lamps, and red "СТОП!" signs
 *   Main Factory     huge north uranium processing hall (B2–B3): fully roofed with angled
 *                    clerestory skylight roof monitors and south ribbed skylight canopies; 1F
 *                    rows of large horizontal cylindrical grey uranium vats, overhead steam pipes,
 *                    and glowing green waste vat; 2F open-grate catwalk with RED tubular railings
 *                    (y = 3.6) and glass-windowed Control Room overlooking the courtyard
 *   Giant Tanks      two massive rusted orange reaction towers in steel lattice cages (D3) with
 *                    thick yellow front pipeline and the elevated South Switch Balcony (y = 2.2)
 *                    with corrugated hazard-trimmed parapet, yellow railings, waist-high Blast
 *                    Door console, and yellow-railed hazard-riser stairs
 *   West Yard & SW   team 0 (Black Ops) spawn yard (B1–D1, y = 0) with cargo truck, yellow
 *                    bollards, "ШАХТА ВОРКУТА" perimeter gate & red wall chevrons; raised SW
 *                    Concrete Terrace (y = 0.85) with yellow-railed stairs, sawtooth-roofed West
 *                    Warehouse (C2) & SW Workshop (D2), NW Guard Shed, and Center-West Shed (C3)
 *   East Complex     Building "4" with bold black "4" (C3), Olive Flat-Roofed Utility Shed with
 *                    rooftop satellite dish (C3/C4), NE Silo Pump House (B4), roofed East Conveyor
 *                    & Ore Crusher High-Bay Gallery (C5, y = 3.4), Mid-East Pump Shed with twin
 *                    tanks, yellow ground pipes & rooftop safety railings (C4/D4, roof y = 3.6),
 *                    elevated SE Warehouse Entrance Terrace (y = 0.9) climbed via full-width
 *                    concrete stairs with center & side pipe handrails from the SE Spetsnaz Spawn
 *                    Plaza (D5), and the SE Two-Storey Warehouse with circular Soviet emblem &
 *                    two factory wall clocks (D4, 1F y = 0.9, 2F y = 3.6)
 */
import type { Vec3 } from '../math';
import { MapKit, yawTo, type Hole } from './bo-kit';
import { unitVec, type Brush, type MapData, type MaterialDef, type ObjectivePoint, type SpawnPoint } from './types';

const PI = Math.PI;
type P2 = [number, number];
type BrushOpts = Partial<Omit<Brush, 'min' | 'max' | 'mat'>>;

/** Metres per pixel of the 512 px BO1 overhead the layout is traced from (4 px/m). */
export const RADIATION_SCALE = 0.25;
/** Overhead pixel x -> world x (metres; pixel 256 is the Blast Doors centre). */
export const px = (x: number): number => Math.round((x - 256) * RADIATION_SCALE * 1000) / 1000;
/** Overhead pixel y -> world z (metres; pixel 288 is the Blast Doors centre). */
export const pz = (y: number): number => Math.round((y - 288) * RADIATION_SCALE * 1000) / 1000;

/** Key floor elevations (metres). */
export const RADIATION_LEVELS = {
  ground: 0,
  /** Underground conveyor bunker & tunnel beneath the central Blast Doors. */
  tunnel: -2.6,
  /** Elevated SW concrete terrace & workshop pad above the West Spawn Yard. */
  swTerrace: 0.85,
  /** Elevated SE Warehouse entrance terrace climbed via full-width concrete stairs. */
  seTerrace: 0.9,
  /** Raised Blast Door Switch balcony between the two giant reaction towers. */
  switchDeck: 2.2,
  /** East Ore Crusher & Conveyor elevated catwalk. */
  conveyor: 3.4,
  /** Main Factory catwalk, second-floor Control Room, Pump roof & SE Warehouse upper floor. */
  upper: 3.6,
} as const;
const L = RADIATION_LEVELS;

export const RADIATION_BOUNDS = { min: { x: -56, y: -6, z: -54 }, max: { x: 56, y: 58, z: 34 } };

/** Playable outline in 512 px overhead pixels (clockwise, traced from Map Radiation BO.png). */
export const RADIATION_OUTLINE_PX: P2[] = [
  [150, 88], [332, 88], [332, 168], [344, 182], [376, 182], [386, 172], [396, 182], [416, 182],
  [416, 224], [428, 224], [428, 288], [448, 288], [452, 304], [468, 304], [468, 404], [338, 404],
  [338, 360], [320, 360], [320, 392], [190, 392], [190, 356], [178, 356], [178, 378], [46, 378],
  [46, 176], [150, 176],
];

/** Playable outline in world metres. Everything outside is clipped to `perimeter`. */
export const RADIATION_OUTLINE: P2[] = RADIATION_OUTLINE_PX.map(([x, y]) => [px(x), pz(y)]);

const MATERIALS: Record<string, MaterialDef> = {
  dirt: { texture: 'rd_dirt', uvMul: [1 / 6, 1 / 6] },
  asphalt: { texture: 'lc_asphalt', uvMul: [1 / 5, 1 / 5] },
  slab: { texture: 'lc_slab', uvMul: [1 / 4, 1 / 4] },
  concrete: { texture: 'bo_concrete', uvMul: [1 / 3, 1 / 3] },
  concreteDark: { texture: 'bo_concrete', tint: 0x7e7a72, uvMul: [1 / 3, 1 / 3] },
  siloWall: { texture: 'rd_siloWall', uvMul: [1 / 4, 1 / 4] },
  wall: { texture: 'lc_wall', uvMul: [1 / 3, 1 / 3] },
  wallWhite: { texture: 'lc_wall', tint: 0xeae6dc, uvMul: [1 / 3, 1 / 3] },
  interiorWall: { texture: 'rd_interiorWall', uvMul: [1 / 3, 1 / 3] },
  hazardWall: { texture: 'rd_hazardWall', uvMul: [1 / 3, 1 / 3] },
  parapetHazard: { texture: 'rd_parapetHazard', uvMul: [1 / 2.2, 1] },
  brick: { texture: 'rd_brick', uvMul: [1 / 2.6, 1 / 2.6] },
  corr: { texture: 'lc_corr', uvMul: [1 / 2.4, 1 / 2.4] },
  corrRust: { texture: 'lc_corr', tint: 0xb69474, uvMul: [1 / 2.4, 1 / 2.4] },
  corrOlive: { texture: 'rd_corrOlive', uvMul: [1 / 2.4, 1 / 2.4] },
  roof: { texture: 'lc_corr', tint: 0x827e76, uvMul: [1 / 3, 1 / 3] },
  roofPale: { texture: 'lc_corr', tint: 0xc2c0b8, uvMul: [1 / 3, 1 / 3] },
  skylight: { texture: 'rd_skylight', uvMul: [1 / 2.4, 1 / 2.4], emissive: 0.14 },
  ceiling: { texture: 'bo_concrete', tint: 0x908c84, uvMul: [1 / 2.5, 1 / 2.5] },
  blastDoor: { texture: 'rd_blastDoor' },
  rustPlate: { texture: 'rd_rustPlate', uvMul: [1 / 3, 1 / 3] },
  tank: { texture: 'lc_tank', uvMul: [2, 1] },
  tankGrey: { texture: 'rd_tankGrey', uvMul: [2, 1] },
  waste: { texture: 'rd_waste', uvMul: [1 / 2.5, 1 / 2.5], emissive: 0.45 },
  conveyor: { texture: 'rd_conveyor', uvMul: [1 / 1.8, 1 / 1.8] },
  steel: { texture: 'steel' },
  steelGreen: { texture: 'lc_green', tint: 0x707c64, uvMul: [1 / 2, 1 / 2] },
  grate: { texture: 'sm_grate', uvMul: [1 / 1.4, 1 / 1.4] },
  stairs: { texture: 'rust_stairs', uvMul: [1 / 1.2, 1 / 1.2] },
  hazardStairs: { texture: 'rd_hazardStairs', uvMul: [1 / 1.4, 1 / 1.4] },
  rail: { texture: 'rust_rail', side: 'double', uvMul: [1 / 1.6, 1] },
  railRed: { texture: 'rd_railRed', side: 'double', uvMul: [1 / 1.6, 1] },
  railYellow: { texture: 'rd_railYellow', side: 'double', uvMul: [1 / 1.6, 1] },
  pipe: { texture: 'rust_pipe', uvMul: [2, 2] },
  yellow: { texture: 'yellow', uvMul: [1 / 0.8, 1 / 0.8] },
  hazard: { texture: 'hazard', uvMul: [1 / 0.6, 1 / 0.6] },
  console: { texture: 'sm_console', uvMul: [1 / 2, 1] },
  screens: { texture: 'sm_screens', emissive: 0.35 },
  glass: { texture: 'bo_glass' },
  crate: { texture: 'crate', uvMul: [1 / 1.2, 1 / 1.2] },
  barrel: { texture: 'barrel', tint: 0x5c6b4e, uvMul: [2, 1] },
  barrelRed: { texture: 'barrel', tint: 0xa63628, uvMul: [2, 1] },
  container0: { texture: 'container0', uvMul: [1 / 6, 1 / 2.6] },
  container2: { texture: 'container2', uvMul: [1 / 6, 1 / 2.6] },
  truckBody: { texture: 'bo_carpaint', tint: 0x566246 },
  truckCab: { texture: 'bo_carpaint', tint: 0x48523a },
  rubber: { texture: 'rubber', uvMul: [1 / 0.4, 1 / 0.4] },
  sandbag: { texture: 'bo_sandbag', uvMul: [1 / 1.6, 1 / 0.9] },
  fence: { texture: 'fence', side: 'double' },
  radSign: { texture: 'rd_radSign', emissive: 0.1 },
  ctrlSign: { texture: 'rd_ctrlSign', emissive: 0.15 },
  stopSign: { texture: 'rd_stopSign', emissive: 0.12 },
  orangeSign: { texture: 'rd_orangeSign' },
  vorkutaGate: { texture: 'rd_vorkutaGate', side: 'double' },
  chevrons: { texture: 'rd_chevrons', side: 'double' },
  sovietEmblem: { texture: 'rd_sovietEmblem', side: 'double' },
  num4: { texture: 'rd_num4', side: 'double' },
  clock: { texture: 'rd_clock' },
  hills: { texture: 'nt_mountains', side: 'double', fog: false, tint: 0xb0a694 },
  hillsFar: { texture: 'nt_mountains', side: 'double', fog: false, tint: 0x989a9c },
  lamp: { texture: 'lamp', emissive: 1 },
  clip: { texture: 'none' },
};

const door = (a: number, w = 1.8, h = 2.5, y = 0): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0: y, y1: y + h });
const win = (a0: number, a1: number, y0 = 1.05, y1 = 2.25): Hole => ({ a0, a1, y0, y1 });

// ---------------------------------------------------------------------------------------------
// Outline & raster helpers
// ---------------------------------------------------------------------------------------------

export function insideOutline(x: number, z: number, poly: P2[] = RADIATION_OUTLINE): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i]!;
    const [xj, zj] = poly[j]!;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** Merge grid cells over [x0, x1] x [z0, z1] where `want` holds into maximal rectangles. */
function raster(x0: number, z0: number, x1: number, z1: number, cell: number, want: (x: number, z: number) => boolean): { x0: number; z0: number; x1: number; z1: number }[] {
  const nx = Math.round((x1 - x0) / cell);
  const nz = Math.round((z1 - z0) / cell);
  const rows: { a: number; b: number }[][] = [];
  for (let j = 0; j < nz; j++) {
    const z = z0 + (j + 0.5) * cell;
    const runs: { a: number; b: number }[] = [];
    let cur: { a: number; b: number } | null = null;
    for (let i = 0; i < nx; i++) {
      const x = x0 + (i + 0.5) * cell;
      if (!want(x, z)) {
        cur = null;
        continue;
      }
      if (cur) cur.b = i + 1;
      else runs.push((cur = { a: i, b: i + 1 }));
    }
    rows.push(runs);
  }
  const out: { x0: number; z0: number; x1: number; z1: number }[] = [];
  let open = new Map<string, { a: number; b: number; j0: number }>();
  for (let j = 0; j <= nz; j++) {
    const next = new Map<string, { a: number; b: number; j0: number }>();
    for (const r of rows[j] ?? []) {
      const key = `${r.a},${r.b}`;
      const o = open.get(key);
      next.set(key, o ?? { ...r, j0: j });
      if (o) open.delete(key);
    }
    for (const o of open.values()) out.push({ x0: x0 + o.a * cell, z0: z0 + o.j0 * cell, x1: x0 + o.b * cell, z1: z0 + j * cell });
    open = next;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Architectural helpers (zero overlapping corners, zero z-fighting)
// ---------------------------------------------------------------------------------------------

interface RoomOpts {
  t?: number;
  roof?: string | null;
  floor?: string | null;
  inner?: string;
  n?: Hole[];
  s?: Hole[];
  e?: Hole[];
  w?: Hole[];
  y?: number;
}

/**
 * Enterable rectangular building: N/S walls full width, W/E walls inset by `t` at both ends
 * (zero overlapping corners), roof strictly above walls (`y+h .. y+h+0.25`), optional floor decal.
 */
function room(k: MapKit, x0: number, z0: number, x1: number, z1: number, h: number, mat: string, o: RoomOpts = {}): void {
  const t = o.t ?? 0.3;
  const y = o.y ?? 0;
  const fm = (face: 'pz' | 'nz' | 'px' | 'nx'): BrushOpts => (o.inner ? { faceMats: { [face]: o.inner } } : {});
  k.wall('x', x0, x1, z0 + t / 2, y, h, t, mat, o.n ?? [], fm('pz'));
  k.wall('x', x0, x1, z1 - t / 2, y, h, t, mat, o.s ?? [], fm('nz'));
  k.wall('z', z0 + t, z1 - t, x0 + t / 2, y, h, t, mat, o.w ?? [], fm('px'));
  k.wall('z', z0 + t, z1 - t, x1 - t / 2, y, h, t, mat, o.e ?? [], fm('nx'));
  if (o.roof !== null) {
    k.aabb(x0 - 0.1, y + h, z0 - 0.1, x1 + 0.1, y + h + 0.25, z1 + 0.1, o.roof ?? 'roof', { faceMats: { ny: 'ceiling' } });
  }
  if (o.floor !== null) {
    k.flatDecal(x1 - x0 - 2 * t, z1 - z0 - 2 * t, o.floor ?? 'slab', (x0 + x1) / 2, y + 0.015, (z0 + z1) / 2);
  }
}

/** Sawtooth / clerestory industrial roof monitors strictly above `y` (solid base + angled glazed bays). */
function sawtoothRoof(
  k: MapKit,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  rise: number,
  bays: number,
  axis: 'x' | 'z',
  roofMat = 'roof',
  glassMat = 'skylight',
): void {
  k.aabb(x0 - 0.12, y, z0 - 0.12, x1 + 0.12, y + 0.22, z1 + 0.12, roofMat, { faceMats: { ny: 'ceiling' } });
  const base = y + 0.22;
  const span = axis === 'x' ? (x1 - x0) / bays : (z1 - z0) / bays;
  for (let i = 0; i < bays; i++) {
    if (axis === 'x') {
      const a0 = x0 + i * span;
      const a1 = x0 + (i + 1) * span;
      k.ramp(a0, base, z0, a1, base + rise, z1, '+x', roofMat, {
        collide: false,
        hide: ['ny'],
        faceMats: { px: glassMat, pz: 'corr', nz: 'corr' },
      });
    } else {
      const a0 = z0 + i * span;
      const a1 = z0 + (i + 1) * span;
      k.ramp(x0, base, a0, x1, base + rise, a1, '-z', roofMat, {
        collide: false,
        hide: ['ny'],
        faceMats: { nz: glassMat, px: 'corr', nx: 'corr' },
      });
    }
  }
}

function block(k: MapKit, x0: number, z0: number, x1: number, z1: number, h: number, mat: string, roof = 'roof', y = 0, o: BrushOpts = {}): void {
  k.aabb(x0, y, z0, x1, y + h, z1, mat, { ...o, ...(y > 0 ? { hide: ['ny'] } : {}), faceMats: { py: roof, ...(o.faceMats ?? {}) } });
}

/** Railing card along a line with optional waist-high player-only clip (zero corner z-fighting). */
function railing(
  k: MapKit,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  y: number,
  h = 1.0,
  mat: 'rail' | 'railRed' | 'railYellow' = 'rail',
  clip = true,
): void {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.1) return;
  const ry = Math.atan2(-(bz - az), bx - ax);
  k.wallDecal(len, h, mat, (ax + bx) / 2, y, (az + bz) / 2, ry, { seg: Math.max(1, Math.round(len / 3)) });
  if (clip) {
    k.aabb(Math.min(ax, bx) - 0.05, y, Math.min(az, bz) - 0.05, Math.max(ax, bx) + 0.05, y + h, Math.max(az, bz) + 0.05, 'clip', {
      noRender: true,
      players: true,
      bullets: false,
      sight: false,
      tag: 'rail',
    });
  }
}

function crate(k: MapKit, x: number, z: number, s = 1.2, y = 0): void {
  k.box(s, s, s, 'crate', x, y, z, { uv: 'raw' });
}

function barrels(k: MapKit, pts: [number, number, string?][], y = 0): void {
  for (const [x, z, m] of pts) k.cyl(0.32, 0.9, 8, m ?? 'barrel', x, y + 0.45, z);
}

/** Soviet military cargo truck (flush or wide-clearance cover, oriented along X). */
function sovietTruck(k: MapKit, cx: number, cz: number, cabDir: -1 | 1, spareTires = false): void {
  // Cargo bed + canvas hood (4.2 m) + cab (1.8 m), total 6.0 x 2.4 m.
  const bedX = cx - cabDir * 0.9;
  const cabX = cx + cabDir * 2.1;
  k.box(4.2, 0.7, 2.4, 'steel', bedX, 0.5, cz);
  k.box(4.2, 1.4, 2.4, 'truckBody', bedX, 1.2, cz);
  k.box(1.8, 1.8, 2.2, 'truckCab', cabX, 0.5, cz);
  // Wheels (render-only cylinders tucked under the chassis).
  for (const dx of [-2.2, 0.2, 2.2]) {
    for (const dz of [-1.05, 1.05]) k.cyl(0.45, 0.3, 8, 'rubber', cx + dx, 0.45, cz + dz, { axis: 'z', collide: false });
  }
  if (spareTires) {
    k.cyl(0.42, 0.28, 8, 'rubber', bedX - cabDir * 0.4, 0.16, cz + 1.55, { axis: 'y', collide: false });
    k.cyl(0.42, 0.28, 8, 'rubber', bedX + cabDir * 0.5, 0.42, cz + 1.42, { axis: 'z', collide: false });
  }
  // Undercarriage filler so players can't crawl under and snag.
  k.box(5.8, 0.5, 2.1, 'concreteDark', cx, 0, cz, { noRender: true });
}

function floodlight(k: MapKit, x: number, z: number, h: number, faceDir: number, y = 0): void {
  k.box(0.5, 1.2, 0.5, 'concreteDark', x, y, z);
  k.trim(0.22, h - 1.2, 0.22, 'steel', x, y + 1.2, z);
  k.trim(2.2, 0.9, 0.45, 'steel', x, y + h, z, { ry: faceDir });
  k.glow(x, y + h + 0.5, z, [1, 0.95, 0.82], 3.8, 'flood');
  k.light(x, y + h - 0.8, z, [1.25, 1.15, 0.95], 20, 'flood');
}

// ---------------------------------------------------------------------------------------------
// Underground Tunnel & Blast Doors (C2–C3–C4)
// ---------------------------------------------------------------------------------------------

/**
 * Exact non-overlapping hole cutouts carved from `groundWithHoles`.
 * Ceiling slabs for covered sections sit strictly inside their hole bounds (zero overlap with ground).
 */
const TUNNEL_HOLES: [number, number, number, number][] = [
  [-21.5, -8.5, -15.5, -5.5], // 0: NW-West ramp chute (open to sky)
  [-15.5, -8.5, -12.0, 2.5],  // 1: West underground connector (covered)
  [-19.5, -1.0, -15.5, 2.5],  // 2: SW-West underground elbow (covered)
  [-19.5, 2.5, -16.5, 8.5],   // 3: SW-West ramp chute (open to sky)
  [-12.0, -2.0, -5.5, 2.0],   // 4: West tunnel passage (covered)
  [-5.5, -3.5, 5.5, 3.5],     // 5: Central Bunker beneath Blast Doors (covered)
  [5.5, -1.0, 20.0, 3.0],     // 6: East tunnel passage (covered)
  [20.0, -1.0, 26.0, 3.0],    // 7: East ramp chute (open to sky)
];

function blastDoorsAndTunnel(k: MapKit): void {
  const T = L.tunnel; // -2.6 m
  const F = -3.2;     // tunnel floor slab bottom (matches groundWithHoles depth 3.2)
  const C = -0.25;    // ceiling slab bottom -> 2.35 m clear headroom everywhere!

  // Solid concrete tunnel floor inside every carved hole.
  for (const [x0, z0, x1, z1] of TUNNEL_HOLES) {
    k.aabb(x0, F, z0, x1, T, z1, 'slab', { hide: ['ny', 'px', 'nx', 'pz', 'nz'] });
  }

  // Covered tunnel ceiling slabs (strictly within their holes, top at y = 0.0).
  const cover = (x0: number, z0: number, x1: number, z1: number, mat = 'dirt') =>
    k.aabb(x0, C, z0, x1, 0, z1, mat, { faceMats: { ny: 'concreteDark', px: 'concreteDark', nx: 'concreteDark', pz: 'concreteDark', nz: 'concreteDark' } });

  cover(-15.5, -8.5, -12.0, 2.5, 'dirt');
  cover(-19.5, -1.0, -15.5, 2.5, 'dirt');
  cover(-12.0, -2.0, -5.5, 2.0, 'dirt');
  cover(5.5, -1.0, 20.0, 3.0, 'dirt');

  // Central Bunker ceiling split cleanly into West collar, Blast Doors (7 x 7 m), and East collar.
  k.aabb(-5.5, C, -3.5, -3.5, 0, 3.5, 'slab', { faceMats: { ny: 'concreteDark' } });
  k.aabb(-3.5, C, -3.5, 3.5, 0, 3.5, 'blastDoor', { uv: 'raw', faceMats: { ny: 'steel', px: 'steel', nx: 'steel', pz: 'steel', nz: 'steel' } });
  k.aabb(3.5, C, -3.5, 5.5, 0, 3.5, 'slab', { faceMats: { ny: 'concreteDark' } });

  // Crisp yellow-black hazard curbing & low angled blast-door guard rims on W/E sides (step_14_shot_3 & step_46_shot_6).
  k.flatDecal(7.8, 0.55, 'hazard', 0, 0.015, -3.82);
  k.flatDecal(7.8, 0.55, 'hazard', 0, 0.015, 3.82);
  // Angled low blast-door hinge rims (leaving a wide 2.5 m center E/W lane & full 7 m N/S crossing for Dom B).
  for (const [z0, z1] of [[-3.4, -1.25], [1.25, 3.4]] as const) {
    k.ramp(-4.08, 0, z0, -3.52, 0.52, z1, '-x', 'steel', { hide: ['ny'], faceMats: { nx: 'hazard' } });
    k.ramp(3.52, 0, z0, 4.08, 0.52, z1, '+x', 'steel', { hide: ['ny'], faceMats: { px: 'hazard' } });
  }
  barrels(k, [[-4.55, -3.65], [4.55, 3.55, 'barrelRed'], [4.65, 2.8]]);

  // Three wide stairs/ramps leading into the underground tunnel (run 6.0 m for 2.6 m rise -> 2.31:1).
  k.stairs(-21.5, T, -8.5, -15.5, 0, -5.5, '-x', 'stairs', 12);
  k.stairs(-19.5, T, 2.5, -16.5, 0, 8.5, '+z', 'stairs', 12);
  k.stairs(20.0, T, -1.0, 26.0, 0, 3.0, '+x', 'stairs', 12);

  // Safety railings along the open sides of the three ramp chutes (clear landings at top ends).
  railing(k, -21.5, -8.54, -15.5, -8.54, 0, 0.9, 'railYellow');
  railing(k, -21.5, -5.46, -15.5, -5.46, 0, 0.9, 'railYellow');
  railing(k, -19.54, 2.5, -19.54, 8.5, 0, 0.9, 'railYellow');
  railing(k, -16.46, 2.5, -16.46, 8.5, 0, 0.9, 'railYellow');
  railing(k, 20.0, -1.04, 26.0, -1.04, 0, 0.9, 'railYellow');
  railing(k, 20.0, 3.04, 26.0, 3.04, 0, 0.9, 'railYellow');

  // Concrete collar decals and hazard markings at the ramp entrances.
  k.flatDecal(1.2, 3.0, 'hazard', -22.2, 0.015, -7.0);
  k.flatDecal(3.0, 1.2, 'hazard', -18.0, 0.015, 9.2);
  k.flatDecal(1.2, 4.0, 'hazard', 26.7, 0.015, 1.0);

  // Underground bunker interior detail (step_16_shot_1 & step_46_shot_4): steel floor grates, flush conveyor, crates, ceiling I-beams & "СТОП!" signs.
  k.aabb(-4.2, T, -3.5, 4.2, T + 0.95, -2.55, 'steel', { faceMats: { py: 'conveyor' } });
  k.aabb(-3.6, T, 2.3, -2.2, T + 1.15, 3.5, 'crate', { uv: 'raw' });
  k.aabb(2.2, T, 2.3, 3.6, T + 1.15, 3.5, 'crate', { uv: 'raw' });
  k.flatDecal(5.6, 0.9, 'hazard', 0, T + 0.015, -1.95);
  k.flatDecal(8.4, 2.6, 'grate', 0, T + 0.015, 0.3);
  k.flatDecal(5.0, 2.2, 'grate', -8.8, T + 0.015, 0.0);
  k.flatDecal(6.0, 2.2, 'grate', 12.0, T + 0.015, 1.0);
  // Overhead industrial steel ceiling I-beams & bunker skylight grate framing (flush at C = -0.25).
  for (const bx of [-3.2, 0.0, 3.2]) k.trim(0.28, 0.14, 6.8, 'steel', bx, C - 0.14, 0);
  k.trim(6.8, 0.08, 0.24, 'steel', 0, C - 0.08, -1.8);
  k.trim(6.8, 0.08, 0.24, 'steel', 0, C - 0.08, 1.8);
  // Wire-mesh cage partition trim & red "СТОП!" warning signs inside bunker & tunnels.
  k.wallDecal(4.4, 2.1, 'fence', 0, T + 0.15, 3.46, PI);
  k.wallDecal(1.2, 0.6, 'stopSign', -5.45, T + 1.25, 2.65, PI / 2, { uv: 'raw' });
  k.wallDecal(1.2, 0.6, 'stopSign', 5.45, T + 1.25, -2.35, -PI / 2, { uv: 'raw' });
  k.wallDecal(1.2, 0.6, 'stopSign', -12.05, T + 1.25, -5.2, -PI / 2, { uv: 'raw' });

  // Industrial amber tunnel lighting.
  for (const [x, z] of [[-13.8, -4.5], [-13.8, 0.5], [-8.5, 0.0], [0.0, 0.0], [11.5, 1.0], [18.0, 1.0]] as const) {
    k.trim(0.8, 0.12, 0.3, 'lamp', x, C - 0.12, z);
    k.light(x, C - 0.35, z, [1.35, 1.05, 0.65], 8.5, 'tunnel');
  }
}

// ---------------------------------------------------------------------------------------------
// North Main Factory & Second-Floor Control Room (B2–B3)
// ---------------------------------------------------------------------------------------------

function mainFactory(k: MapKit): void {
  const x0 = px(150); // -26.5
  const x1 = px(332); // +19.0
  const z0 = pz(88);  // -50.0
  const z1 = pz(232); // -14.0
  const T = 0.35;
  const H = 7.7;
  const U = L.upper; // 3.6

  const upWin = (a0: number, a1: number): Hole => ({ a0, a1, y0: U + 0.85, y1: U + 2.45 });

  // Outer factory walls (N/S full width, W/E inset by T).
  k.wall('x', x0, x1, z0 + T / 2, 0, H, T, 'siloWall', [upWin(-20, -14), upWin(-8, -2), upWin(4, 10)]);
  k.wall('x', x0, x1, z1 - T / 2, 0, H, T, 'siloWall', [
    door(-19.5, 2.4, 2.8),
    door(-2.0, 2.6, 2.8),
    door(12.5, 2.4, 2.8),
    upWin(-14.0, -8.5),
    upWin(-6.5, -1.2),
    upWin(1.2, 6.5),
    upWin(8.5, 14.0),
  ]);
  k.wall('z', z0 + T, z1 - T, x0 + T / 2, 0, H, T, 'siloWall', [door(-22.5, 2.2, 2.8), door(-16.5, 2.2, 2.8)]);
  k.wall('z', z0 + T, z1 - T, x1 - T / 2, 0, H, T, 'siloWall', [door(-24.5, 2.4, 2.8), door(-17.5, 2.2, 2.8)]);

  // Factory floor decal & concrete drainage grate strip along the uranium vat bay aisle (step_16_shot_5).
  k.flatDecal(x1 - x0 - 2 * T, z1 - z0 - 2 * T, 'slab', (x0 + x1) / 2, 0.015, (z0 + z1) / 2);
  k.flatDecal(2.2, 18.0, 'grate', -16.8, 0.025, -36.5);
  // Hazard doorway headers inside 1F (step_16_shot_5).
  k.wallDecal(2.8, 0.42, 'hazard', -19.5, 2.82, z1 - T - 0.02, PI);
  k.wallDecal(3.0, 0.42, 'hazard', -2.0, 2.82, z1 - T - 0.02, PI);
  k.wallDecal(2.8, 0.42, 'hazard', 12.5, 2.82, z1 - T - 0.02, PI);

  // FULLY ROOFED Main Factory with authentic angled clerestory skylight roof monitors (step_14_shot_3 & step_16_shot_3)!
  k.aabb(x0 - 0.15, H, z0 - 0.15, x1 + 0.15, H + 0.3, z1 + 0.15, 'roof', { faceMats: { ny: 'ceiling' } });
  // Three raised angled industrial skylight roof monitors over the uranium vat bay (y = 8.0..9.85).
  const monBase = H + 0.3;
  for (const [mz0, mz1] of [[-47.5, -40.5], [-39.0, -32.0], [-30.5, -23.5]] as const) {
    k.ramp(x0 + 2.5, monBase, mz0, x1 - 2.5, monBase + 1.75, mz1, '+z', 'roof', {
      collide: false,
      hide: ['ny'],
      faceMats: { pz: 'skylight', px: 'corr', nx: 'corr' },
    });
  }
  // Control Room south roof overhang eaves & skylight monitor trim (step_46_shot_2).
  k.aabb(x0 - 0.5, H + 0.3, -21.0, x1 + 0.5, H + 0.62, z1 + 0.85, 'roofPale', { collide: false, hide: ['ny'] });
  // Interior roof steel trusses & overhead steam pipes spanning the vat hall (step_16_shot_7).
  for (const tz of [-44.5, -36.5, -28.5]) {
    k.trim(38.0, 0.32, 0.28, 'steel', -4.0, H - 0.32, tz);
  }
  for (const pzPipe of [-42.2, -31.2]) {
    k.cyl(0.24, 42.0, 8, 'pipe', -4.0, 6.75, pzPipe, { axis: 'x', collide: false });
  }

  // 360-degree interior elevated catwalk + South Control Room deck (y = 3.6, slab 3.35..3.60).
  const deck = (ax0: number, az0: number, ax1: number, az1: number, mat = 'grate') =>
    k.aabb(ax0, U - 0.25, az0, ax1, U, az1, mat, { faceMats: { ny: 'steel' } });
  deck(x0 + T, z0 + T, -22.8, -14.0 - T);              // West catwalk
  deck(-22.8, z0 + T, 15.0, -46.2);                    // North catwalk
  deck(12.0, -46.2, 15.0, -20.8);                      // East catwalk
  deck(-22.8, -20.8, 15.0, z1 - T, 'slab');            // South Control Room floor

  // Support columns under catwalk & Control Room.
  for (const x of [-22.95, -14.0, -5.0, 4.0, 12.15]) k.box(0.3, U - 0.25, 0.3, 'steel', x, 0, -20.95);
  for (const z of [-46.0, -37.0, -28.0]) {
    k.box(0.3, U - 0.25, 0.3, 'steel', -22.95, 0, z);
    k.box(0.3, U - 0.25, 0.3, 'steel', 12.15, 0, z);
  }

  // Two wide steel staircases climbing south (+z) directly onto the Control Room deck (run 6.2 m).
  k.stairs(-22.8, 0, -27.0, -20.0, U, -20.8, '+z', 'stairs', 16);
  k.stairs(9.2, 0, -27.0, 12.0, U, -20.8, '+z', 'stairs', 16);

  // Catwalk inner RED tubular safety railings with clean 3 m drop-off gaps (step_16_shot_7!).
  railing(k, -22.8, -46.2, -22.8, -38.0, U, 1.0, 'railRed');
  railing(k, -22.8, -35.0, -22.8, -27.0, U, 1.0, 'railRed'); // 3 m drop gap at z = -38..-35
  railing(k, -22.8, -46.2, -10.0, -46.2, U, 1.0, 'railRed');
  railing(k, -7.0, -46.2, 12.0, -46.2, U, 1.0, 'railRed');   // 3 m drop gap at x = -10..-7
  railing(k, 12.0, -46.2, 12.0, -35.0, U, 1.0, 'railRed');
  railing(k, 12.0, -32.0, 12.0, -27.0, U, 1.0, 'railRed');   // 3 m drop gap at z = -35..-32
  // Control Room north RED railing between the two stairs (with central overlook gap).
  railing(k, -20.0, -20.8, -6.0, -20.8, U, 1.0, 'railRed');
  railing(k, -3.0, -20.8, 9.2, -20.8, U, 1.0, 'railRed');
  // East end RED railing of Control Room deck.
  railing(k, 15.0, -20.8, 15.0, -14.35, U, 1.0, 'railRed');

  // Control Room interior consoles, tactical screens, and the North Blast Door Control Switch.
  k.box(3.4, 1.0, 0.85, 'console', -8.0, U, -15.2);
  k.box(2.0, 1.1, 0.85, 'console', 0.0, U, -15.0); // North Blast Door Switch console
  k.box(3.4, 1.0, 0.85, 'console', 8.0, U, -15.2);
  k.wallDecal(1.6, 0.8, 'ctrlSign', 0.0, U + 1.5, z1 - T - 0.02, PI, { uv: 'raw' });
  k.wallDecal(3.2, 1.5, 'screens', -18.5, U + 1.4, z1 - T - 0.02, PI, { uv: 'raw' });

  // Ground floor Uranium Vat Bay (step_16_shot_5 & step_16_shot_7): two rows of 3 large horizontal cylindrical grey uranium vats on concrete cradles!
  for (const x of [-12.5, -5.2]) {
    for (const z of [-42.0, -36.5, -31.0]) {
      // Flush concrete saddle cradle (zero crawl-under snag/trap!).
      k.box(4.5, 0.78, 2.0, 'concreteDark', x, 0, z);
      // Massive horizontal cylindrical grey steel uranium vat (r = 1.18, len = 4.7).
      k.cyl(1.18, 4.7, 12, 'tankGrey', x, 1.92, z, { axis: 'x' });
      // Top cylindrical inspection hatch dome & dark steel end-cap collar.
      k.cyl(0.32, 0.36, 8, 'steel', x, 3.18, z, { collide: false });
      k.cyl(0.42, 4.82, 8, 'steel', x, 1.92, z, { axis: 'x', collide: false });
    }
  }
  // Glowing green nuclear waste vat (sealed walkable containment unit, top at y = 1.0 — zero trap!).
  k.aabb(1.5, 0, -39.5, 6.5, 1.0, -33.5, 'hazardWall', { faceMats: { py: 'waste' } });
  k.light(4.0, 2.2, -36.5, [0.35, 1.25, 0.45], 9, 'waste');

  // South exterior fixtures flush against the Factory south wall (step_14_shot_3 & Bare Load Screen):
  // Angled silver-ribbed skylight skirt monitors above the low south bays!
  k.aabb(-11.0, 0, z1, -5.0, 2.6, z1 + 2.4, 'container2');
  k.cyl(1.2, 4.4, 12, 'tank', 5.2, 2.2, z1 + 1.3);
  k.cyl(1.1, 3.8, 12, 'tank', 7.8, 1.9, z1 + 1.2);
  // Slanted ribbed skylight roof canopies along south facade (step_14_shot_3).
  k.ramp(-14.6, 3.0, z1, -4.4, 4.15, z1 + 2.6, '-z', 'skylight', { collide: false, faceMats: { px: 'steel', nx: 'steel', ny: 'steel' } });
  k.ramp(2.4, 3.0, z1, 10.6, 4.15, z1 + 2.6, '-z', 'skylight', { collide: false, faceMats: { px: 'steel', nx: 'steel', ny: 'steel' } });
  k.wallDecal(1.4, 1.0, 'radSign', -15.5, 1.4, z1 + 0.02, 0, { uv: 'raw' });

  // Factory overhead interior lights.
  for (const [x, y, z] of [
    [-19.5, 6.8, -36.5],
    [-8.5, 6.8, -36.5],
    [4.0, 6.8, -26.0],
    [-8.0, 6.8, -17.5],
    [8.0, 6.8, -17.5],
    [-8.0, 2.9, -17.5],
    [8.0, 2.9, -17.5],
  ] as const) {
    k.light(x, y, z, [1.15, 1.1, 0.95], 11, 'lamp');
  }
}

// ---------------------------------------------------------------------------------------------
// South Giant Reaction Tanks & Elevated South Switch Balcony (D3)
// ---------------------------------------------------------------------------------------------

function giantTanks(k: MapKit): void {
  const S = L.switchDeck; // 2.2 m

  for (const side of [-1, 1] as const) {
    const x0 = side < 0 ? -14.0 : 3.0;
    const x1 = side < 0 ? -3.0 : 14.0;
    const cx = (x0 + x1) / 2; // -8.5 / +8.5
    const z0 = 15.0;
    const z1 = 22.0;

    // Solid industrial plinth base (0..2.8 m) so players walk cleanly around and never snag in trusses.
    k.aabb(x0, 0, z0, x1, 2.8, z1, 'hazardWall', { faceMats: { py: 'slab' } });
    // Massive rusted orange cylindrical pressure reactor tank with dark steel stiffening collars (step_46_shot_5).
    k.cyl(3.7, 9.6, 14, 'rustPlate', cx, 7.6, 18.5);
    k.cyl(3.82, 0.35, 14, 'steel', cx, 5.2, 18.5, { collide: false });
    k.cyl(3.82, 0.35, 14, 'steel', cx, 9.6, 18.5, { collide: false });
    k.cyl(2.6, 1.2, 12, 'steel', cx, 13.0, 18.5, { collide: false });
    // Dark green-steel structural lattice frame columns & top walkways (render only above plinth).
    for (const pxCol of [x0 + 0.3, x1 - 0.3]) {
      for (const pzCol of [z0 + 0.3, z1 - 0.3]) {
        k.trim(0.45, 11.7, 0.45, 'steelGreen', pxCol, 2.8, pzCol);
      }
    }
    for (const yBeam of [6.4, 10.4, 14.2]) {
      k.trim(x1 - x0, 0.35, 0.35, 'steelGreen', cx, yBeam, z0 + 0.3);
      k.trim(x1 - x0, 0.35, 0.35, 'steelGreen', cx, yBeam, z1 - 0.3);
      k.trim(0.35, 0.35, z1 - z0, 'steelGreen', x0 + 0.3, yBeam, 18.5);
      k.trim(0.35, 0.35, z1 - z0, 'steelGreen', x1 - 0.3, yBeam, 18.5);
    }
    // Iconic thick yellow industrial pipe running along the north face (from Bare Load Screen).
    k.cyl(0.42, 10.8, 10, 'yellow', cx, 1.85, z0 - 0.45, { axis: 'x', collide: false });
    k.cyl(0.38, 1.85, 8, 'yellow', x0 + 0.8, 0.92, z0 - 0.45, { collide: false });
    k.cyl(0.38, 1.85, 8, 'yellow', x1 - 0.8, 0.92, z0 - 0.45, { collide: false });
    k.wallDecal(1.3, 0.95, 'radSign', cx, 1.0, z0 - 0.02, PI, { uv: 'raw' });
  }

  // Overhead pipe bridge linking the two giant tanks.
  k.cyl(0.4, 11.0, 8, 'pipe', 0, 11.8, 18.5, { axis: 'x', collide: false });
  k.trim(6.0, 0.35, 1.8, 'steelGreen', 0, 14.2, 18.5);

  // Elevated South Switch Balcony between the two giant tanks (y = 2.2 m, step_14_shot_3 & step_46_shot_2).
  k.aabb(-3.0, 0, 15.2, 3.0, S, 19.6, 'concrete', { faceMats: { py: 'slab' }, hide: ['ny'] });

  // Corrugated steel balcony parapet with black-and-yellow hazard top trim along north overlook (step_14_shot_3).
  k.aabb(-3.0, S, 15.2, -1.8, S + 1.05, 15.5, 'parapetHazard');
  k.aabb(-1.8, S, 15.2, 0.2, S + 0.88, 15.5, 'parapetHazard'); // dipped center sightline over Blast Doors
  k.aabb(0.2, S, 15.2, 1.3, S + 1.05, 15.5, 'parapetHazard');
  // Yellow tubular pipe railings framing the balcony deck (step_46_shot_2).
  railing(k, -2.92, 15.5, -2.92, 19.55, S, 0.98, 'railYellow', false);
  railing(k, 2.92, 15.5, 2.92, 19.55, S, 0.98, 'railYellow', false);
  railing(k, -1.8, 15.56, 0.2, 15.56, S, 0.92, 'railYellow', false);
  railing(k, -3.0, 19.56, -2.0, 19.56, S, 0.98, 'railYellow');
  railing(k, 2.0, 19.56, 3.0, 19.56, S, 0.98, 'railYellow');

  // Waist-high Blast-Door Switch Console centered behind the balcony parapet (step_46_shot_2).
  k.box(1.15, 1.15, 0.7, 'console', -0.8, S, 16.05);
  k.wallDecal(1.1, 0.55, 'ctrlSign', -0.8, S + 0.62, 16.42, 0, { uv: 'raw' });

  // Yellow-railed concrete stairs with yellow-and-black striped risers (step_46_shot_1 & step_46_shot_5).
  // 1) Wide south stairs climbing north (-z) from the rear lane (z = 23.6..19.6).
  k.stairs(-2.0, 0, 19.6, 2.0, S, 23.6, '-z', 'hazardStairs', 11);
  railing(k, -2.04, 19.6, -2.04, 23.6, S * 0.5, 0.95, 'railYellow', false);
  railing(k, 2.04, 19.6, 2.04, 23.6, S * 0.5, 0.95, 'railYellow', false);
  // 2) North-east courtyard approach stairs climbing south (+z) beside the East Reaction Tank (z = 11.4..15.2).
  k.stairs(1.3, 0, 11.4, 3.0, S, 15.2, '+z', 'hazardStairs', 11);
  railing(k, 1.26, 11.4, 1.26, 15.2, S * 0.5, 0.95, 'railYellow', false);

  k.light(0, S + 2.8, 17.5, [1.25, 1.1, 0.8], 9, 'lamp');
}

// ---------------------------------------------------------------------------------------------
// West Half: West Spawn Yard (B1–D1), Elevated SW Terrace (y = 0.85), NW Shed, C2 Warehouse, D2 Workshop
// ---------------------------------------------------------------------------------------------

function westHalf(k: MapKit): void {
  const SW = L.swTerrace; // 0.85 m

  // Asphalt pad covering the lower West Spawn & loading yard (stops cleanly north of SW retaining wall).
  k.flatDecal(18.0, 38.0, 'asphalt', -43.2, 0.01, -8.0);

  // Parked Soviet cargo truck with spare tires & supply crates in West Yard (step_14_shot_2).
  sovietTruck(k, -48.5, -5.5, 1, true);
  k.aabb(-52.2, 0, -1.2, -49.6, 1.4, 1.8, 'crate', { uv: 'raw' });
  k.aabb(-52.2, 1.4, -0.8, -50.2, 2.4, 0.8, 'crate', { uv: 'raw' });
  // Waist-high sandbag cover in the west yard (>= 2.5 m clear all around).
  k.box(3.2, 1.0, 0.7, 'sandbag', -41.5, 0, -11.5);
  k.box(0.7, 1.0, 3.2, 'sandbag', -41.5, 0, 4.5);
  barrels(k, [[-40.5, -16.5], [-39.9, -16.0, 'barrelRed']]);

  // Iconic West Perimeter Double Steel Gate & "ШАХТА ВОРКУТА" overhead gantry sign (step_14_shot_5).
  k.aabb(-52.85, 0, -2.0, -52.55, 2.9, 1.0, 'steel', { collide: false });
  k.aabb(-52.85, 0, 1.15, -52.55, 2.9, 4.15, 'steel', { collide: false });
  k.trim(0.32, 5.8, 0.32, 'steel', -52.65, 0, -2.15);
  k.trim(0.32, 5.8, 0.32, 'steel', -52.65, 0, 4.3);
  k.trim(0.28, 0.25, 6.7, 'steel', -52.65, 5.55, 1.08);
  k.wallDecal(6.4, 1.05, 'vorkutaGate', -52.46, 4.45, 1.08, PI / 2, { uv: 'raw' });
  // Red painted directional chevrons along the West & SW hazard-banded perimeter walls (step_14_shot_5).
  k.wallDecal(3.2, 1.0, 'chevrons', -52.42, 1.35, 7.6, PI / 2, { uv: 'raw' });
  k.wallDecal(3.2, 1.0, 'chevrons', -33.0, SW + 1.25, 22.36, PI, { uv: 'raw' });

  // Elevated SW Concrete Terrace & Retaining Wall (y = 0.85, step_14_shot_2) — flush to west & south outline!
  k.aabb(-52.5, 0, 11.5, -22.0, SW, 22.5, 'concrete', { faceMats: { py: 'slab' }, hide: ['ny'] });
  // Yellow safety bollards guarding the base of the West retaining wall (step_14_shot_2).
  for (const bx of [-50.2, -48.2, -43.8, -40.2, -36.2, -29.8, -25.2]) {
    k.cyl(0.11, 0.82, 6, 'yellow', bx, 0.41, 11.18, { collide: false });
  }
  // Three yellow-railed concrete stairs climbing onto the SW Terrace (smooth zero-trap transitions!).
  k.stairs(-47.5, 0, 8.9, -44.5, SW, 11.5, '+z', 'stairs', 5); // West-yard stair (step_14_shot_2)
  railing(k, -47.54, 8.9, -47.54, 11.5, SW * 0.5, 0.9, 'railYellow', false);
  railing(k, -44.46, 8.9, -44.46, 11.5, SW * 0.5, 0.9, 'railYellow', false);

  k.stairs(-34.0, 0, 8.9, -31.0, SW, 11.5, '+z', 'stairs', 5); // Mid-SW Workshop stair
  railing(k, -34.04, 8.9, -34.04, 11.5, SW * 0.5, 0.9, 'railYellow', false);
  railing(k, -30.96, 8.9, -30.96, 11.5, SW * 0.5, 0.9, 'railYellow', false);

  k.stairs(-22.0, 0, 12.2, -19.5, SW, 16.8, '-x', 'stairs', 5); // East terrace stair toward C3/Giant Tanks
  railing(k, -22.0, 12.16, -19.5, 12.16, SW * 0.5, 0.9, 'railYellow', false);
  railing(k, -22.0, 16.84, -19.5, 16.84, SW * 0.5, 0.9, 'railYellow', false);

  // Yellow retaining wall top safety railings along open ledges between stairs.
  railing(k, -44.5, 11.54, -34.0, 11.54, SW, 0.92, 'railYellow', false);
  railing(k, -31.0, 11.54, -22.0, 11.54, SW, 0.92, 'railYellow', false);

  // NW Guard Shed (B1/B2): x = -38.5..-31.5, z = -24.5..-19.5.
  room(k, -38.5, -24.5, -31.5, -19.5, 3.4, 'wall', {
    s: [door(-35.0, 1.8, 2.4)],
    e: [door(-22.0, 1.8, 2.4)],
    w: [win(-23.2, -20.8)],
    n: [win(-36.8, -33.2)],
    roof: 'roof',
  });
  k.box(1.0, 0.65, 1.0, 'steel', -33.2, 3.65, -21.0, { collide: false });
  k.box(2.0, 0.9, 0.8, 'console', -37.2, 0, -23.6);
  k.light(-35.0, 2.8, -22.0, [1.2, 1.1, 0.85], 6, 'lamp');

  // West Corrugated Warehouse (C2): x = -33.0..-22.5, z = -3.5..+9.0 (10.5 x 12.5 m) with sawtooth clerestory roof (step_16_shot_3)!
  room(k, -33.0, -3.5, -22.5, 9.0, 4.6, 'corr', {
    n: [door(-27.5, 2.2, 2.7)],
    s: [door(-27.5, 2.2, 2.7)],
    w: [door(2.5, 2.4, 2.8), win(-2.0, 0.0, 1.2, 2.3)],
    e: [door(2.5, 2.4, 2.8), win(5.2, 7.4, 1.2, 2.3)],
    roof: null,
  });
  sawtoothRoof(k, -33.0, -3.5, -22.5, 9.0, 4.6, 1.2, 3, 'z', 'roofPale', 'skylight');
  k.wallDecal(1.6, 0.9, 'orangeSign', -33.02, 2.1, -1.0, -PI / 2, { uv: 'raw' });
  // Flush interior warehouse crates.
  k.aabb(-32.7, 0, -3.2, -30.5, 1.4, -1.4, 'crate', { uv: 'raw' });
  k.aabb(-24.8, 0, 6.8, -22.8, 1.6, 8.7, 'crate', { uv: 'raw' });
  k.light(-27.5, 4.0, 2.5, [1.25, 1.1, 0.85], 9, 'lamp');
  // Attached West Loading Canopy (open-sided, roof on 2 steel posts).
  k.aabb(-37.0, 3.2, 0.8, -33.0, 3.45, 4.8, 'roofPale', { faceMats: { ny: 'ceiling' } });
  k.box(0.24, 3.2, 0.24, 'steel', -36.8, 0, 1.0);
  k.box(0.24, 3.2, 0.24, 'steel', -36.8, 0, 4.6);

  // SW Corrugated Workshop (D2, on elevated SW Terrace y = 0.85) with sawtooth clerestory roof (step_14_shot_5)!
  room(k, -38.0, 13.0, -27.5, 20.0, 3.6, 'corrRust', {
    y: SW,
    n: [door(-32.5, 2.0, 2.5)],
    e: [door(16.5, 1.8, 2.5)],
    w: [door(16.5, 1.8, 2.5)],
    s: [win(-35.0, -30.0)],
    roof: null,
  });
  sawtoothRoof(k, -38.0, 13.0, -27.5, 20.0, SW + 3.6, 1.05, 2, 'x', 'roof', 'skylight');
  k.aabb(-37.7, SW, 18.4, -35.2, SW + 1.2, 19.7, 'crate', { uv: 'raw' });
  k.light(-32.5, SW + 3.0, 16.5, [1.2, 1.05, 0.8], 7, 'lamp');

  // D1 Small Guard Hut (D1, on elevated SW Terrace y = 0.85): x = -46.5..-42.5, z = +14.5..+18.5.
  block(k, -46.5, 14.5, -42.5, 18.5, 3.0, 'wall', 'roof', SW);
  k.wallDecal(1.2, 0.9, 'radSign', -44.5, SW + 1.3, 14.48, PI, { uv: 'raw' });

  // Center-West Corrugated Shed (C3, featured in loading screen foreground right): x = -14.5..-6.5, z = +4.0..+9.5.
  room(k, -14.5, 4.0, -6.5, 9.5, 3.4, 'corrRust', {
    n: [door(-10.5, 1.8, 2.4)],
    s: [door(-10.5, 1.8, 2.4)],
    e: [door(6.75, 1.8, 2.4)],
    w: [win(5.4, 8.0)],
    roof: 'roof',
  });
  // Roof vent & rusted corrugated scrap sheets on roof (as seen in Bare Load Screen).
  k.box(1.1, 0.7, 0.9, 'steel', -12.6, 3.65, 5.4, { collide: false });
  k.trim(2.8, 0.08, 1.6, 'corrRust', -9.4, 3.66, 7.2, { ry: 0.18 });
  k.light(-10.5, 2.8, 6.75, [1.2, 1.05, 0.8], 7, 'lamp');

  floodlight(k, -50.5, -26.2, 10, -PI / 4);
  floodlight(k, -50.5, 20.5, 10, -3 * PI / 4, SW);
}

// ---------------------------------------------------------------------------------------------
// East Half: Building "4" (C3), Olive Utility Shed (C3/C4), NE Silo House (B4), Roofed Conveyor (C5),
// Mid-East Pump Shed (C4/D4), Elevated SE Terrace & SE Warehouse (D4/D5)
// ---------------------------------------------------------------------------------------------

function eastHalf(k: MapKit): void {
  const U = L.upper;     // 3.6 m
  const C = L.conveyor;  // 3.4 m
  const SE = L.seTerrace; // 0.9 m

  // Building "4" (C3, step_16_shot_3 & Bare Load Screen): x = +8.0..+14.5, z = -7.5..-1.5.
  room(k, 8.0, -7.5, 14.5, -1.5, 3.6, 'wall', {
    n: [door(11.25, 1.8, 2.5)],
    e: [door(-4.5, 1.8, 2.5)],
    w: [win(-5.4, -3.0, 1.0, 2.2)],
    s: [win(9.5, 13.0, 1.0, 2.2)],
    roof: 'roof',
  });
  // Huge bold black stenciled "4" on West wall facing Blast Doors (step_16_shot_3 signature!).
  k.wallDecal(2.35, 2.35, 'num4', 7.98, 0.75, -6.35, -PI / 2, { uv: 'raw' });
  k.box(1.3, 0.75, 1.1, 'steel', 12.6, 3.85, -3.2, { collide: false });
  barrels(k, [[7.35, -2.1], [7.35, -2.85, 'barrelRed']]);
  k.box(1.6, 0.95, 0.8, 'console', 11.2, 0, -2.2);
  k.light(11.25, 3.0, -4.5, [1.2, 1.1, 0.85], 7, 'lamp');

  // Olive Flat-Roofed Utility Shed with Rooftop Satellite Dish east of Blast Doors (C3/C4, step_14_shot_3!).
  room(k, 8.5, 3.2, 15.0, 8.2, 3.2, 'corrOlive', {
    n: [door(11.75, 1.8, 2.4)],
    w: [door(5.7, 1.8, 2.4)],
    e: [win(4.6, 6.8)],
    s: [win(10.2, 13.3)],
    inner: 'interiorWall',
    roof: 'roof',
  });
  // Rooftop HVAC box & parabolic satellite/radar dish (step_14_shot_3!).
  k.box(1.5, 0.82, 1.1, 'steel', 10.2, 3.45, 4.7, { collide: false });
  k.cyl(0.14, 1.3, 8, 'steel', 13.5, 4.1, 5.2, { collide: false });
  k.cyl(1.12, 0.16, 12, 'steel', 13.5, 4.88, 5.2, { axis: 'x', collide: false });
  k.trim(0.55, 0.12, 0.12, 'pipe', 13.1, 4.82, 5.2);
  // Orange Cyrillic warning placards on south & west exterior walls (step_14_shot_3).
  k.wallDecal(1.1, 0.65, 'orangeSign', 12.2, 1.45, 8.22, 0, { uv: 'raw' });
  k.wallDecal(1.1, 0.65, 'orangeSign', 8.48, 1.55, 7.1, -PI / 2, { uv: 'raw' });
  k.box(1.5, 0.95, 0.75, 'console', 13.9, 0, 7.1);
  k.light(11.75, 2.6, 5.7, [1.2, 1.08, 0.85], 7, 'lamp');

  // NE Silo Pump / Transformer House (B4): x = +24.0..+32.0, z = -22.5..-16.0.
  room(k, 24.0, -22.5, 32.0, -16.0, 3.8, 'wallWhite', {
    w: [door(-19.25, 2.0, 2.5)],
    e: [door(-19.25, 2.0, 2.5)],
    s: [door(28.0, 2.0, 2.5)],
    n: [win(26.2, 29.8)],
    roof: 'roofPale',
  });
  k.cyl(0.55, 1.4, 10, 'steel', 29.8, 4.75, -18.0, { collide: false });
  k.box(2.2, 1.4, 1.0, 'steel', 28.0, 0, -21.7);
  k.light(28.0, 3.2, -19.25, [1.2, 1.1, 0.85], 7, 'lamp');

  // C4 Courtyard Shipping Container (traced from gridded_map.png C4).
  k.aabb(30.5, 0, -2.0, 33.0, 2.6, 4.5, 'container0');
  barrels(k, [[29.2, -2.6], [29.8, -3.1, 'barrelRed']]);

  // East Conveyor Belt & Ore Crusher High-Bay Gallery (C5, step_46_shot_3): elevated steel catwalk at y = 3.4 m with roof canopy!
  k.aabb(36.5, C - 0.25, -10.5, 42.8, C, 3.5, 'grate', { faceMats: { ny: 'steel' } });
  // Support columns underneath (wide open walkable clearance below!).
  for (const x of [36.7, 42.6]) {
    for (const z of [-10.3, -3.5, 3.3]) k.box(0.28, C - 0.25, 0.28, 'steel', x, 0, z);
  }
  // High-bay corrugated steel roof canopy, upper truss columns & dark Ore Crusher drum (step_46_shot_3!).
  k.aabb(36.2, 6.8, -12.6, 43.0, 7.1, 4.0, 'corrRust', { faceMats: { ny: 'ceiling', py: 'roof' } });
  for (const z of [-10.3, -3.5, 3.3]) {
    k.trim(0.26, 3.4, 0.26, 'steel', 36.7, C, z);
    k.trim(0.26, 3.4, 0.26, 'steel', 42.6, C, z);
    k.trim(6.2, 0.26, 0.24, 'steel', 39.65, 6.54, z);
  }
  k.cyl(1.15, 2.6, 12, 'steel', 40.9, 4.65, -11.4, { axis: 'x', collide: false });
  // South Conveyor Belt Ramp rising north (-z) from C4/D5 yard up to the Ore Crusher Catwalk.
  k.stairs(38.5, 0, 3.5, 41.5, C, 10.5, '-z', 'conveyor', 15);
  // West Steel Stair rising east (+x) from B4/C4 yard onto the north end of the Catwalk.
  k.stairs(30.0, 0, -10.5, 36.5, C, -8.0, '+x', 'stairs', 15);
  // Conveyor belt flat strip running along the east side of the upper catwalk into the crusher hopper.
  k.flatDecal(2.6, 13.4, 'conveyor', 40.0, C + 0.015, -3.5);
  // Ore Crusher Hopper & Machinery Block at the north end (flush against east outline wall x = 42.8).
  k.aabb(39.0, 0, -12.6, 42.8, 5.4, -10.5, 'hazardWall', { faceMats: { py: 'steel' } });
  k.wallDecal(1.5, 1.0, 'radSign', 38.98, 3.9, -11.55, -PI / 2, { uv: 'raw' });
  // Catwalk railings with a 3 m drop gap facing west (z = -4..-1).
  railing(k, 36.5, -8.0, 36.5, -4.0, C, 1.0, 'rail');
  railing(k, 36.5, -1.0, 36.5, 3.5, C, 1.0, 'rail');
  railing(k, 36.5, 3.5, 38.5, 3.5, C, 1.0, 'rail');
  railing(k, 36.5, -10.5, 39.0, -10.5, C, 1.0, 'rail');
  k.light(39.5, C + 2.6, -4.0, [1.35, 1.05, 0.72], 10, 'lamp');

  // Mid-East Pump / Generator Shed (C4/D4, step_16_shot_4): x = +18.0..+26.5, z = +7.5..+14.0 (walkable roof y = 3.6!).
  room(k, 18.0, 7.5, 26.5, 14.0, U - 0.25, 'concrete', {
    n: [door(22.25, 2.0, 2.4)],
    w: [door(10.75, 1.8, 2.4)],
    s: [door(20.2, 1.8, 2.4)],
    e: [win(12.0, 13.4)],
    roof: null,
  });
  // Walkable concrete roof slab flush at y = U (3.6 m), connected to SE Warehouse upper floor!
  k.aabb(18.0, U - 0.25, 7.5, 26.5, U, 14.0, 'slab', { faceMats: { ny: 'ceiling' } });
  // Twin vertical cylindrical tanks flush against the east wall + yellow ground pipes & rooftop safety railings (step_16_shot_4!).
  for (const tz of [8.85, 11.25]) {
    k.cyl(1.02, 3.15, 12, 'tankGrey', 27.55, 1.575, tz);
    k.cyl(0.65, 0.35, 10, 'steel', 27.55, 3.32, tz, { collide: false });
  }
  k.cyl(0.22, 4.4, 8, 'yellow', 28.95, 0.32, 10.05, { axis: 'z', collide: false });
  k.cyl(0.22, 2.6, 8, 'yellow', 27.7, 0.32, 7.75, { axis: 'x', collide: false });
  // Rooftop safety railings around Pump Shed roof & twin tanks (leaving clean drop-off gap on west & south-west).
  railing(k, 18.0, 7.5, 26.5, 7.5, U, 0.95, 'rail');
  railing(k, 18.0, 7.5, 18.0, 11.0, U, 0.95, 'rail');
  railing(k, 26.5, 7.5, 26.5, 14.0, U, 0.95, 'rail');
  railing(k, 26.5, 7.6, 28.6, 7.6, 3.18, 0.9, 'rail', false);
  railing(k, 28.6, 7.6, 28.6, 12.4, 3.18, 0.9, 'rail', false);
  railing(k, 26.5, 12.4, 28.6, 12.4, 3.18, 0.9, 'rail', false);
  k.light(22.25, U - 0.6, 10.75, [1.2, 1.05, 0.8], 7, 'lamp');

  // Overhead Steel Catwalk Bridge linking SE Warehouse upper door to Pump Shed roof (y = 3.6).
  k.aabb(22.4, U - 0.25, 14.0, 25.6, U, 17.5, 'grate', { faceMats: { ny: 'steel' } });
  railing(k, 22.4, 14.0, 22.4, 17.5, U, 0.95, 'rail');
  railing(k, 25.6, 14.0, 25.6, 17.5, U, 0.95, 'rail');

  // Elevated SE Warehouse Entrance Terrace & Full-Width Concrete Stairs (y = 0.9, step_14_shot_1!).
  k.aabb(20.5, 0, 17.5, 36.8, SE, 29.0, 'concrete', { faceMats: { py: 'slab' }, hide: ['ny'] });
  // Full-width concrete stairs climbing west (-x) from SE Spawn Plaza (y = 0) up onto SE Terrace (y = 0.9).
  k.stairs(36.8, 0, 18.6, 39.4, SE, 28.4, '-x', 'stairs', 5);
  // Side & center tubular pipe handrails on the full-width SE concrete stairs (step_14_shot_1!).
  railing(k, 36.8, 18.56, 39.4, 18.56, SE * 0.5, 0.9, 'rail', false);
  railing(k, 36.8, 28.44, 39.4, 28.44, SE * 0.5, 0.9, 'rail', false);
  railing(k, 36.8, 23.5, 39.4, 23.5, SE * 0.5, 0.85, 'rail', false); // iconic center stair handrail (non-blocking)
  // North terrace stairs descending north (-z) outside SE Warehouse north door toward Dom C / Pump Shed.
  k.stairs(27.2, 0, 14.9, 31.8, SE, 17.5, '+z', 'stairs', 5);
  railing(k, 31.8, 17.54, 36.8, 17.54, SE, 0.92, 'rail', false);

  // SE Two-Storey Warehouse / Office (D4, step_14_shot_1 & step_14_shot_6): on SE Terrace (1F y = 0.9, 2F y = 3.6, roof y = 7.0).
  const sx0 = 20.5;
  const sx1 = 33.5;
  const sz0 = 17.5;
  const sz1 = 29.0;
  const st = 0.35;
  const sH = 6.1; // 0.9 + 6.1 = 7.0 m roof elevation
  const uRel = U - SE; // 2.7 m above 1F terrace floor
  const sUp = (a0: number, a1: number): Hole => ({ a0, a1, y0: uRel + 0.95, y1: uRel + 2.15 });

  k.wall('x', sx0, sx1, sz0 + st / 2, SE, sH, st, 'concrete', [
    door(29.0, 2.0, 2.4),
    door(24.0, 2.2, 2.35, uRel), // upper door onto the overhead bridge (world y = 3.6)
    sUp(27.0, 31.5),
  ], { faceMats: { pz: 'interiorWall' } });
  k.wall('x', sx0, sx1, sz1 - st / 2, SE, sH, st, 'brick', [], { faceMats: { nz: 'interiorWall' } });
  k.wall('z', sz0 + st, sz1 - st, sx0 + st / 2, SE, sH, st, 'brick', [sUp(19.2, 22.8), sUp(24.4, 27.0)], { faceMats: { px: 'interiorWall' } });
  k.wall('z', sz0 + st, sz1 - st, sx1 - st / 2, SE, sH, st, 'concrete', [
    door(23.2, 2.2, 2.4),
    win(19.2, 21.2, 0.95, 2.1),
    sUp(19.2, 21.8),
    sUp(23.8, 26.4),
  ], { faceMats: { nx: 'interiorWall' } });
  // Solid concrete roof with rooftop pipe safety railings & mechanical penthouse (step_14_shot_1!).
  k.aabb(sx0 - 0.1, SE + sH, sz0 - 0.1, sx1 + 0.1, SE + sH + 0.3, sz1 + 0.1, 'roofPale', { faceMats: { ny: 'ceiling' } });
  k.box(3.2, 1.6, 2.8, 'concreteDark', 27.5, SE + sH + 0.3, 21.5, { collide: false });
  railing(k, sx1 - 0.15, sz0 + 0.15, sx1 - 0.15, sz1 - 0.15, SE + sH + 0.3, 0.95, 'rail', false);
  railing(k, sx0 + 0.15, sz0 + 0.15, sx1 - 0.15, sz0 + 0.15, SE + sH + 0.3, 0.95, 'rail', false);
  k.flatDecal(sx1 - sx0 - 2 * st, sz1 - sz0 - 2 * st, 'slab', (sx0 + sx1) / 2, SE + 0.015, (sz0 + sz1) / 2);

  // Circular Soviet emblem relief & exterior pipe manifold on the east facade above the SE stairs (step_14_shot_1!).
  k.wallDecal(1.85, 1.85, 'sovietEmblem', sx1 + 0.03, 4.15, 22.8, PI / 2, { uv: 'raw' });
  k.cyl(0.14, 2.4, 8, 'pipe', sx1 + 0.18, 2.45, 20.2, { axis: 'z', collide: false });

  // SE Warehouse upper floor (y = 3.6) with interior stairwell along the south wall (rising -x west from 0.9 -> 3.6).
  k.aabb(sx0 + st, U - 0.25, sz0 + st, sx1 - st, U, 26.2, 'slab', { faceMats: { ny: 'ceiling' } });
  k.aabb(sx0 + st, U - 0.25, 26.2, 24.4, U, sz1 - st, 'slab', { faceMats: { ny: 'ceiling' } });
  k.stairs(24.4, SE, 26.2, 30.6, U, sz1 - st, '-x', 'stairs', 12);
  railing(k, 24.4, 26.2, 30.6, 26.2, U, 0.95, 'rail');

  // Interior lockers, Soviet vending/control cabinet, crates, desk & two iconic factory wall clocks (step_14_shot_6!).
  k.aabb(sx0 + st, SE, sz0 + st, sx0 + st + 2.2, SE + 1.3, sz0 + st + 1.4, 'crate', { uv: 'raw' });
  k.box(1.1, 1.85, 0.75, 'wallWhite', sx0 + st + 1.1, SE, 25.0);
  k.box(2.4, 0.95, 0.85, 'console', 27.0, U, 20.5);
  k.wallDecal(0.85, 0.85, 'clock', sx0 + st + 0.02, SE + 1.9, 22.5, PI / 2, { uv: 'raw' });
  k.wallDecal(0.85, 0.85, 'clock', sx0 + st + 0.02, U + 2.0, 22.5, PI / 2, { uv: 'raw' });
  k.light(27.0, U - 0.55, 22.5, [1.2, 1.1, 0.85], 8, 'lamp');
  k.light(27.0, SE + sH - 0.6, 22.5, [1.2, 1.1, 0.85], 8, 'lamp');

  // SE Spetsnaz Spawn Plaza (D5, y = 0.0): asphalt pad, SE white storage tank (48.5, 11.5), parked Soviet truck.
  k.flatDecal(13.0, 23.5, 'asphalt', 46.1, 0.01, 16.5);
  k.cyl(2.6, 6.8, 14, 'tank', 48.5, 3.4, 11.5);
  k.cyl(1.6, 0.6, 12, 'steel', 48.5, 7.1, 11.5, { collide: false });
  sovietTruck(k, 45.6, 27.4, -1);
  k.box(3.0, 1.0, 0.7, 'sandbag', 37.5, 0, 13.8);
  crate(k, 51.8, 5.2, 1.2);
  floodlight(k, 51.5, 27.2, 10, 3 * PI / 4);
  floodlight(k, 38.5, -24.8, 10, PI / 4);
}

// ---------------------------------------------------------------------------------------------
// Airtight Perimeter & Out-of-Bounds Industrial Backdrop (Silos, Smokestacks, Bucket-Wheel Excavator)
// ---------------------------------------------------------------------------------------------

function perimeterAndBackdrop(k: MapKit): void {
  const b = RADIATION_BOUNDS;
  // Airtight rasterized clip outside RADIATION_OUTLINE + outer bounds perimeter.
  for (const r of raster(b.min.x, b.min.z, b.max.x, b.max.z, 0.5, (x, z) => !insideOutline(x, z))) {
    k.clip(r.x0, b.min.y, r.z0, r.x1, 18, r.z1, 'perimeter');
  }
  k.perimeter(b, 18, 0.5);

  // Visual industrial hazard-banded concrete perimeter wall & chainlink fence along open outline edges (step_14_shot_5).
  const P = RADIATION_OUTLINE;
  for (let i = 0; i < P.length; i++) {
    const [ax, az] = P[i]!;
    const [bx, bz] = P[(i + 1) % P.length]!;
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 1.5) continue;
    // Skip edges occupied by the Main Factory or SE Warehouse outer walls.
    if (az <= -49.5 && bz <= -49.5) continue;
    if (ax <= -26.0 && bx <= -26.0 && Math.min(az, bz) < -28.5) continue;
    if (ax >= 18.5 && ax <= 19.5 && bx >= 18.5 && bx <= 19.5 && Math.min(az, bz) < -30.5) continue;
    if (az >= 28.5 && bz >= 28.5 && Math.max(ax, bx) <= 34.0) continue;

    const nx = (bz - az) / len;
    const nz = -(bx - ax) / len;
    const mx = (ax + bx) / 2 + nx * 0.35;
    const mz = (az + bz) / 2 + nz * 0.35;
    const ry = Math.atan2(-(bz - az), bx - ax);
    k.box(len, 1.35, 0.3, 'hazardWall', mx + nx * 0.15, 0, mz + nz * 0.15, { ry, collide: false });
    k.wallDecal(len, 2.75, 'fence', mx, 1.35, mz, ry);
  }

  // ---- Iconic Out-of-Bounds Structures (all collide: false scenery) ----

  // 1. Four giant cylindrical concrete cooling silos outside NE edge (B4/A4, directly traced from gridded_map.png!).
  const silos: [number, number, number, number][] = [
    [px(362), pz(154), 4.8, 19],
    [px(410), pz(154), 4.8, 19],
    [px(354), pz(88), 5.0, 22],
    [px(388), pz(38), 5.2, 24],
  ];
  for (const [x, z, r, h] of silos) {
    k.cyl(r, h, 14, 'siloWall', x, h / 2, z, { collide: false });
    k.cyl(r * 0.72, 1.4, 12, 'steel', x, h + 0.7, z, { collide: false });
  }

  // 2. Tall industrial smokestacks with red aviation beacons.
  for (const [x, z, h] of [
    [-42, -56, 38],
    [-16, -66, 44],
    [64, -36, 42],
    [66, 36, 34],
  ] as const) {
    k.cyl(2.2, h * 0.55, 10, 'siloWall', x, h * 0.275, z, { collide: false });
    k.cyl(1.6, h * 0.45, 10, 'brick', x, h * 0.775, z, { collide: false });
    k.glow(x, h + 1.0, z, [1, 0.25, 0.2], 2.0, 'beacon', true);
  }

  // 3. Colossal Bagger-288 Bucket-Wheel Excavator towering behind Building "4" (step_16_shot_3 & Bare Load Screen!).
  const ex = 104;
  const ez = -24;
  k.box(16, 10, 14, 'steelGreen', ex, 0, ez, { collide: false });
  k.trim(4.5, 50, 4.5, 'steelGreen', ex, 10, ez);
  k.trim(4.0, 40, 4.0, 'steelGreen', ex + 16, 10, ez - 8);
  // Massive horizontal & elevated stepped crane booms + diagonal cable stays (step_16_shot_3 silhouette!).
  k.trim(54, 4.2, 4.2, 'steel', ex - 16, 34, ez - 4);
  k.trim(46, 3.8, 3.8, 'steelGreen', ex - 22, 22, ez + 10, { ry: 0.35 });
  k.ramp(ex - 36, 24, ez - 2, ex - 2, 48, ez + 2, '+x', 'steel', { collide: false, hide: ['ny'] });
  // Giant bucket wheel rotor at the tip of the boom.
  k.cyl(11.0, 2.2, 14, 'rustPlate', ex - 38, 17, ez + 18, { axis: 'z', collide: false });
  k.cyl(4.4, 3.0, 10, 'steel', ex - 38, 17, ez + 18, { axis: 'z', collide: false });
  k.glow(ex, 60.8, ez, [1, 0.22, 0.18], 2.8, 'beacon', true);

  // 4. West corrugated hangars & NW twin rusty water towers (visible in Bird's Eye View & step_16_shot_4).
  const nearHangars: [number, number, number, number, number, string][] = [
    [-74, -22, -55, -6, 9, 'corr'],
    [-74, 2, -55, 20, 9, 'corr'],
    [-58, -46, -34, -31, 8, 'wall'],
    [56, -24, 72, -4, 10, 'corrRust'],
    [56, 6, 72, 28, 7, 'wall'],
    [-16, 36, 18, 52, 6, 'steelGreen'], // South transformer substation (E3)
  ];
  for (const [x0, z0, x1, z1, h, mat] of nearHangars) {
    k.aabb(x0, 0, z0, x1, h, z1, mat, { collide: false, faceMats: { py: 'roof' } });
  }
  // Twin elevated water towers in NW (A1).
  for (const [x, z] of [[-54, -54], [-72, -40]] as const) {
    k.cyl(4.5, 4.0, 12, 'rustPlate', x, 16, z, { collide: false });
    for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]] as const) {
      k.trim(0.4, 14, 0.4, 'steel', x + dx, 0, z + dz);
    }
  }

  // Horizon Ural quarry hills.
  k.backdropRing('hillsFar', 235, 10, 180, 32, -3, 0.25);
  k.backdropRing('hills', 168, 12, 115, 18, -2);
}

// ---------------------------------------------------------------------------------------------

export function buildRadiation(): MapData {
  const k = new MapKit();

  // Main ground apron with carved underground tunnel holes, plus surrounding quarry floor.
  k.groundWithHoles([-60, -56, 60, 36], 0, 3.2, 'dirt', TUNNEL_HOLES, {
    faceMats: { px: 'concreteDark', nx: 'concreteDark', pz: 'concreteDark', nz: 'concreteDark' },
  });
  for (const [x0, z0, x1, z1] of [
    [-260, -260, 260, -56],
    [-260, 36, 260, 260],
    [-260, -56, -60, 36],
    [60, -56, 260, 36],
  ] as const) {
    k.aabb(x0, -1, z0, x1, 0, z1, 'dirt', { hide: ['ny'] });
  }

  // Concrete courtyard pads & access roads (y = 0.01 flat decals, non-overlapping).
  k.flatDecal(16.0, 4.5, 'slab', 0, 0.01, -9.5);
  k.flatDecal(14.0, 3.6, 'slab', -1.5, 0.01, 9.2);
  k.flatDecal(10.0, 10.0, 'slab', 26.0, 0.01, -11.5);

  perimeterAndBackdrop(k);
  blastDoorsAndTunnel(k);
  mainFactory(k);
  giantTanks(k);
  westHalf(k);
  eastHalf(k);

  // ---- spawns ----
  const sp = (x: number, y: number, z: number, yaw: number): SpawnPoint => ({ x, y, z, yaw });
  const E = -PI / 2;
  const W = PI / 2;

  const team0: SpawnPoint[] = [
    [-50.0, -24.0], [-50.0, -18.0], [-50.0, -12.0], [-46.0, -24.0], [-46.0, -16.0],
    [-46.0, -10.5], [-49.5, 3.0], [-49.5, 7.2], [-45.0, 2.5], [-42.0, 6.5],
  ].map(([x, z]) => sp(x!, 0, z!, E));

  const team1: SpawnPoint[] = [
    [50.5, 25.0], [50.5, 20.5], [50.5, 16.0], [46.5, 23.5], [46.5, 19.0],
    [46.5, 14.8], [42.2, 24.0], [42.2, 19.5], [42.2, 15.0], [38.5, 16.2],
  ].map(([x, z]) => sp(x!, 0, z!, W));

  const ffaAt: [number, number, number][] = [
    [-48.0, 0, -20.0],
    [-48.0, 0, 6.5],
    [-30.0, 0, -25.0],
    [-27.5, 0, 2.5],
    [-33.0, L.swTerrace, 16.5],
    [-19.5, 0, -45.5],
    [6.0, 0, -43.0],
    [-24.5, L.upper, -34.0],
    [0.0, L.upper, -17.5],
    [0.0, L.tunnel, 0.0],
    [-2.0, 0, -9.0],
    [11.2, 0, -4.5],
    [11.75, 0, 5.7],
    [1.2, L.switchDeck, 18.0],
    [28.0, 0, -24.5],
    [39.5, L.conveyor, -4.0],
    [22.2, 0, 10.8],
    [27.0, L.upper, 22.0],
    [35.2, L.seTerrace, 23.2],
    [47.0, 0, 21.0],
  ];
  const ffa = ffaAt.map(([x, y, z]) => sp(x, y, z, yawTo(x, z, 0, 0)));

  const attackers = team0.slice(0, 8);
  const defenders = [
    [49.5, 23.0], [49.5, 18.0], [45.0, 22.0], [45.0, 17.0],
    [41.5, 21.0], [41.5, 16.0], [36.0, 12.0], [35.0, 6.5],
  ].map(([x, z]) => sp(x!, 0, z!, yawTo(x!, z!, 0, 0)));

  // ---- objectives ----
  const P = (id: string, x: number, y: number, z: number, radius: number, team?: 0 | 1): ObjectivePoint =>
    team === undefined ? { id, x, y, z, radius } : { id, x, y, z, radius, team };

  const dom: ObjectivePoint[] = [
    P('A', -38.0, 0, -4.0, 3.0),
    P('B', 0.0, 0, 0.0, 3.0),
    P('C', 35.0, 0, 11.5, 3.0),
  ];

  const sd: ObjectivePoint[] = [
    P('A', 0.0, L.tunnel, 0.0, 1.6, 1),
    P('B', 8.0, 0, -32.0, 1.6, 1),
  ];

  const hq: ObjectivePoint[] = [
    P('hq1', 0.0, 0, 0.0, 3.0),
    P('hq2', 0.0, L.tunnel, 0.0, 3.0),
    P('hq3', -2.0, 0, -25.0, 3.2),
    P('hq4', 0.0, L.upper, -17.5, 2.5),
    P('hq5', -27.5, 0, 2.5, 2.8),
    P('hq6', 28.0, 0, -19.0, 2.6),
    P('hq7', 22.2, 0, 10.8, 2.6),
    P('hq8', -33.0, L.swTerrace, 16.5, 2.8),
  ];

  const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
  return {
    id: 'radiation',
    name: 'Radiation',
    bounds: RADIATION_BOUNDS,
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
        name: 'Overcast Shift',
        clock: '13:15',
        sky: 'rd_skyOvercast',
        unlit: [0.96, 0.96, 0.94],
        skyRot: 0,
        sunDir: unitVec(0.45, 0.72, -0.52),
        sun: [1.05, 1.0, 0.92],
        amb: [0.54, 0.56, 0.58],
        fog: [0.76, 0.76, 0.74],
        fogNear: 38,
        fogFar: 185,
        lights: { lamp: 0.45, tunnel: 1.0, waste: 0.9, flood: 0.15, beacon: 0.7 },
        glow: 0.3,
      },
      {
        id: 'evening',
        name: 'Evening Shift',
        clock: '19:40',
        sky: 'rd_skyEvening',
        unlit: [0.95, 0.84, 0.74],
        skyRot: PI * 0.55,
        sunDir: unitVec(-0.82, 0.28, 0.48),
        sun: [1.18, 0.68, 0.42],
        amb: [0.3, 0.28, 0.34],
        fog: [0.64, 0.46, 0.38],
        fogNear: 28,
        fogFar: 155,
        lights: { lamp: 1.0, tunnel: 1.0, waste: 1.0, flood: 1.0, beacon: 1.0 },
        glow: 0.9,
      },
    ],
    defaultTime: 'overcast',
    hotspots: [
      v(0.0, 0, 0.0),
      v(0.0, L.tunnel, 0.0),
      v(-13.8, L.tunnel, -2.5),
      v(13.0, L.tunnel, 1.0),
      v(0.0, L.upper, -17.5),
      v(-24.5, L.upper, -34.0),
      v(13.5, L.upper, -34.0),
      v(-2.0, 0, -25.0),
      v(8.0, 0, -32.0),
      v(1.2, L.switchDeck, 18.0),
      v(11.2, 0, -4.5),
      v(11.75, 0, 5.7),
      v(-10.5, 0, 6.75),
      v(-27.5, 0, 2.5),
      v(-38.0, 0, -4.0),
      v(-33.0, L.swTerrace, 16.5),
      v(28.0, 0, -19.0),
      v(39.5, L.conveyor, -4.0),
      v(22.2, 0, 10.8),
      v(27.0, L.upper, 22.0),
      v(35.2, L.seTerrace, 23.2),
      v(35.0, 0, 11.5),
    ],
  };
}
