/**
 * Radiation (recreation of Black Ops 1's Radiation, `mp_radiation`: a Soviet uranium processing
 * plant at Vorkuta, 1963; owner: maps-bo). Traced directly from the BO1 colour overhead with its
 * A1..E5 grid (512 px, Map_Radiation_BO.png), cross-checked against the BO1 minimap, bird's eye
 * view and loading screen; see docs/maps/radiation-reference.md for sources, scale and callouts.
 *
 * Coordinates are written in overhead pixels and converted with `px`/`pz` (0.25 m per pixel,
 * origin at overhead pixel (256, 288) — dead centre of the Blast Doors). Metres, +x east, +z south
 * (north is up on the overhead), yaw 0 faces north (-z).
 *
 *   Blast Doors      central steel double-leaf doors (C3, origin 0, 0) with yellow/black hazard
 *                    border spanning cleanly over the Underground Conveyor Tunnel (y = -2.6)
 *   Tunnel           underground bunker (y = -2.6) beneath the Blast Doors with 3 wide ramp
 *                    entrances (NW-West C2, SW-West C2, East C4) and >= 2.35 m clear headroom
 *   Main Factory     huge north uranium processing hall (B2–B3): open roof skylight over industrial
 *                    vat bays and glowing green waste vat, 360-degree interior catwalk (y = 3.6),
 *                    and the glass-windowed second-floor Control Room with the north Blast Door
 *                    switch overlooking the courtyard
 *   Giant Tanks      two massive rusted orange reaction towers in steel lattice cages (D3) with
 *                    the iconic yellow front pipeline and the raised South Switch Walkway (y = 1.6)
 *                    between them
 *   West Yard        team 0 (Black Ops) spawn yard (B1–D1), Domination A, NW Guard Shed, West
 *                    Corrugated Warehouse (C2), SW Workshop (D2), and Center-West Shed (C3)
 *   East Complex     Building "4" (C3), NE Silo Pump House & giant concrete cooling silos (B4),
 *                    East Conveyor Belt & Ore Crusher Catwalk (C5, y = 3.4), Mid-East Pump Shed
 *                    (C4/D4), SE Two-Storey Warehouse with factory clocks (D4, y = 3.6) linked to
 *                    the Pump roof, and the SE Spetsnaz spawn yard (D5) with Domination C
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
  /** Raised Blast Door Switch walkway between the two giant reaction towers. */
  switchDeck: 1.6,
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
  hazardWall: { texture: 'rd_hazardWall', uvMul: [1 / 3, 1 / 3] },
  brick: { texture: 'rd_brick', uvMul: [1 / 2.6, 1 / 2.6] },
  corr: { texture: 'lc_corr', uvMul: [1 / 2.4, 1 / 2.4] },
  corrRust: { texture: 'lc_corr', tint: 0xb69474, uvMul: [1 / 2.4, 1 / 2.4] },
  roof: { texture: 'lc_corr', tint: 0x827e76, uvMul: [1 / 3, 1 / 3] },
  roofPale: { texture: 'lc_corr', tint: 0xc2c0b8, uvMul: [1 / 3, 1 / 3] },
  ceiling: { texture: 'bo_concrete', tint: 0x908c84, uvMul: [1 / 2.5, 1 / 2.5] },
  blastDoor: { texture: 'rd_blastDoor' },
  rustPlate: { texture: 'rd_rustPlate', uvMul: [1 / 3, 1 / 3] },
  tank: { texture: 'lc_tank', uvMul: [2, 1] },
  waste: { texture: 'rd_waste', uvMul: [1 / 2.5, 1 / 2.5], emissive: 0.45 },
  conveyor: { texture: 'rd_conveyor', uvMul: [1 / 1.8, 1 / 1.8] },
  steel: { texture: 'steel' },
  steelGreen: { texture: 'lc_green', tint: 0x707c64, uvMul: [1 / 2, 1 / 2] },
  grate: { texture: 'sm_grate', uvMul: [1 / 1.4, 1 / 1.4] },
  stairs: { texture: 'rust_stairs', uvMul: [1 / 1.2, 1 / 1.2] },
  rail: { texture: 'rust_rail', side: 'double', uvMul: [1 / 1.6, 1] },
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
  num4: { texture: 'rd_num4' },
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
  k.wall('x', x0, x1, z0 + t / 2, y, h, t, mat, o.n ?? []);
  k.wall('x', x0, x1, z1 - t / 2, y, h, t, mat, o.s ?? []);
  k.wall('z', z0 + t, z1 - t, x0 + t / 2, y, h, t, mat, o.w ?? []);
  k.wall('z', z0 + t, z1 - t, x1 - t / 2, y, h, t, mat, o.e ?? []);
  if (o.roof !== null) {
    k.aabb(x0 - 0.1, y + h, z0 - 0.1, x1 + 0.1, y + h + 0.25, z1 + 0.1, o.roof ?? 'roof', { faceMats: { ny: 'ceiling' } });
  }
  if (o.floor !== null) {
    k.flatDecal(x1 - x0 - 2 * t, z1 - z0 - 2 * t, o.floor ?? 'slab', (x0 + x1) / 2, y + 0.015, (z0 + z1) / 2);
  }
}

function block(k: MapKit, x0: number, z0: number, x1: number, z1: number, h: number, mat: string, roof = 'roof', o: BrushOpts = {}): void {
  k.aabb(x0, 0, z0, x1, h, z1, mat, { ...o, faceMats: { py: roof, ...(o.faceMats ?? {}) } });
}

/** Railing along an axis-aligned segment (rendered + player clip, bullets and sight pass). */
function railing(k: MapKit, x0: number, z0: number, x1: number, z1: number, y: number, h = 1.0): void {
  const alongX = Math.abs(x1 - x0) >= Math.abs(z1 - z0);
  const lo = alongX ? Math.min(x0, x1) : Math.min(z0, z1);
  const hi = alongX ? Math.max(x0, x1) : Math.max(z0, z1);
  if (alongX) {
    k.aabb(lo, y, z0 - 0.04, hi, y + h, z0 + 0.04, 'rail', { players: true, bullets: false, sight: false, hide: ['ny'] });
    k.trim(hi - lo, 0.06, 0.08, 'pipe', (lo + hi) / 2, y + h, z0);
  } else {
    k.aabb(x0 - 0.04, y, lo, x0 + 0.04, y + h, hi, 'rail', { players: true, bullets: false, sight: false, hide: ['ny'] });
    k.trim(0.08, 0.06, hi - lo, 'pipe', x0, y + h, (lo + hi) / 2);
  }
}

function crate(k: MapKit, x: number, z: number, s = 1.2, y = 0): void {
  k.box(s, s, s, 'crate', x, y, z, { uv: 'raw' });
}

function barrels(k: MapKit, pts: [number, number, string?][], y = 0): void {
  for (const [x, z, m] of pts) k.cyl(0.32, 0.9, 8, m ?? 'barrel', x, y + 0.45, z);
}

/** Soviet military cargo truck (flush or wide-clearance cover, oriented along X). */
function sovietTruck(k: MapKit, cx: number, cz: number, cabDir: -1 | 1): void {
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
  // Undercarriage filler so players can't crawl under and snag.
  k.box(5.8, 0.5, 2.1, 'concreteDark', cx, 0, cz, { noRender: true });
}

function floodlight(k: MapKit, x: number, z: number, h: number, faceDir: number): void {
  k.box(0.5, 1.2, 0.5, 'concreteDark', x, 0, z);
  k.trim(0.22, h - 1.2, 0.22, 'steel', x, 1.2, z);
  k.trim(2.2, 0.9, 0.45, 'steel', x, h, z, { ry: faceDir });
  k.glow(x, h + 0.5, z, [1, 0.95, 0.82], 3.8, 'flood');
  k.light(x, h - 0.8, z, [1.25, 1.15, 0.95], 20, 'flood');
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

  // Three wide stairs/ramps leading into the underground tunnel (run 6.0 m for 2.6 m rise -> 2.31:1).
  k.stairs(-21.5, T, -8.5, -15.5, 0, -5.5, '-x', 'stairs', 12);
  k.stairs(-19.5, T, 2.5, -16.5, 0, 8.5, '+z', 'stairs', 12);
  k.stairs(20.0, T, -1.0, 26.0, 0, 3.0, '+x', 'stairs', 12);

  // Safety railings along the open sides of the three ramp chutes (clear landings at top ends).
  railing(k, -21.5, -8.54, -15.5, -8.54, 0, 0.9);
  railing(k, -21.5, -5.46, -15.5, -5.46, 0, 0.9);
  railing(k, -19.54, 2.5, -19.54, 8.5, 0, 0.9);
  railing(k, -16.46, 2.5, -16.46, 8.5, 0, 0.9);
  railing(k, 20.0, -1.04, 26.0, -1.04, 0, 0.9);
  railing(k, 20.0, 3.04, 26.0, 3.04, 0, 0.9);

  // Concrete collar decals and hazard markings at the ramp entrances.
  k.flatDecal(1.2, 3.0, 'hazard', -22.2, 0.015, -7.0);
  k.flatDecal(3.0, 1.2, 'hazard', -18.0, 0.015, 9.2);
  k.flatDecal(1.2, 4.0, 'hazard', 26.7, 0.015, 1.0);

  // Underground bunker interior detail: flush conveyor machinery on north edge, crates on south edge.
  k.aabb(-4.2, T, -3.5, 4.2, T + 0.95, -2.55, 'steel', { faceMats: { py: 'conveyor' } });
  k.aabb(-3.6, T, 2.3, -2.2, T + 1.15, 3.5, 'crate', { uv: 'raw' });
  k.aabb(2.2, T, 2.3, 3.6, T + 1.15, 3.5, 'crate', { uv: 'raw' });
  k.flatDecal(5.6, 1.2, 'hazard', 0, T + 0.015, -1.7);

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

  // Factory floor decal.
  k.flatDecal(x1 - x0 - 2 * T, z1 - z0 - 2 * T, 'slab', (x0 + x1) / 2, 0.015, (z0 + z1) / 2);

  // Roof slab (y = 7.7 .. 8.0) with huge open skylight over the vat bay (x = -16..-2, z = -43.5..-29.5).
  const rf = (ax0: number, az0: number, ax1: number, az1: number) =>
    k.aabb(ax0, H, az0, ax1, H + 0.3, az1, 'roof', { faceMats: { ny: 'ceiling' } });
  rf(x0 - 0.1, z0 - 0.1, x1 + 0.1, -43.5);
  rf(x0 - 0.1, -29.5, x1 + 0.1, z1 + 0.1);
  rf(x0 - 0.1, -43.5, -16.0, -29.5);
  rf(-2.0, -43.5, x1 + 0.1, -29.5);
  // Skylight steel cross-beams (as seen in Bird's Eye View Radiation BO.jpg).
  for (const x of [-12.5, -9.0, -5.5]) k.trim(0.35, 0.35, 14.0, 'steel', x, H - 0.1, -36.5);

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

  // Catwalk inner railings with clean drop-off gaps (for players & NavGrid drops).
  railing(k, -22.8, -46.2, -22.8, -38.0, U);
  railing(k, -22.8, -35.0, -22.8, -27.0, U); // 3 m drop gap at z = -38..-35
  railing(k, -22.8, -46.2, -10.0, -46.2, U);
  railing(k, -7.0, -46.2, 12.0, -46.2, U);   // 3 m drop gap at x = -10..-7
  railing(k, 12.0, -46.2, 12.0, -35.0, U);
  railing(k, 12.0, -32.0, 12.0, -27.0, U);   // 3 m drop gap at z = -35..-32
  // Control Room north railing between the two stairs (with central overlook gap).
  railing(k, -20.0, -20.8, -6.0, -20.8, U);
  railing(k, -3.0, -20.8, 9.2, -20.8, U);
  // East end railing of Control Room deck.
  railing(k, 15.0, -20.8, 15.0, -14.35, U);

  // Control Room interior consoles, tactical screens, and the North Blast Door Control Switch.
  k.box(3.4, 1.0, 0.85, 'console', -8.0, U, -15.2);
  k.box(2.0, 1.1, 0.85, 'console', 0.0, U, -15.0); // North Blast Door Switch console
  k.box(3.4, 1.0, 0.85, 'console', 8.0, U, -15.2);
  k.wallDecal(1.6, 0.8, 'ctrlSign', 0.0, U + 1.5, z1 - T - 0.02, PI, { uv: 'raw' });
  k.wallDecal(3.2, 1.5, 'screens', -18.5, U + 1.4, z1 - T - 0.02, PI, { uv: 'raw' });

  // Ground floor Uranium Vat Bay (two rows of 3 industrial processing vats beneath the skylight, >= 2 m clear aisles).
  for (const x of [-12.5, -5.5]) {
    for (const z of [-41.5, -36.5, -31.5]) {
      k.box(4.2, 1.5, 2.4, 'hazardWall', x, 0, z);
      k.cyl(0.95, 3.6, 10, 'steelGreen', x, 2.25, z, { axis: 'x' });
    }
  }
  // Glowing green nuclear waste vat (sealed walkable containment unit, top at y = 1.0 — zero trap!).
  k.aabb(1.5, 0, -39.5, 6.5, 1.0, -33.5, 'hazardWall', { faceMats: { py: 'waste' } });
  k.light(4.0, 2.2, -36.5, [0.35, 1.25, 0.45], 9, 'waste');

  // South exterior fixtures flush against the Factory south wall (as seen in Bare Load Screen).
  k.aabb(-11.0, 0, z1, -5.0, 2.6, z1 + 2.4, 'container2');
  k.cyl(1.2, 4.4, 12, 'tank', 5.2, 2.2, z1 + 1.3);
  k.cyl(1.1, 3.8, 12, 'tank', 7.8, 1.9, z1 + 1.2);
  // Slanted corrugated overhang canopy above west container.
  k.aabb(-14.5, 3.0, z1, -4.5, 3.25, z1 + 2.6, 'corr', { faceMats: { ny: 'steel' } });
  k.wallDecal(1.4, 1.0, 'radSign', -15.5, 1.4, z1 + 0.02, 0, { uv: 'raw' });

  // Factory overhead interior lights.
  for (const [x, y, z] of [
    [-19.5, 6.8, -36.5],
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
// South Giant Reaction Tanks & South Switch Walkway (D3)
// ---------------------------------------------------------------------------------------------

function giantTanks(k: MapKit): void {
  const S = L.switchDeck; // 1.6 m

  for (const side of [-1, 1] as const) {
    const x0 = side < 0 ? -14.0 : 3.0;
    const x1 = side < 0 ? -3.0 : 14.0;
    const cx = (x0 + x1) / 2; // -8.5 / +8.5
    const z0 = 15.0;
    const z1 = 22.0;

    // Solid industrial plinth base (0..2.8 m) so players walk cleanly around and never snag in trusses.
    k.aabb(x0, 0, z0, x1, 2.8, z1, 'hazardWall', { faceMats: { py: 'slab' } });
    // Massive rusted orange cylindrical pressure reactor tank.
    k.cyl(3.7, 9.6, 14, 'rustPlate', cx, 7.6, 18.5);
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

  // Raised Central Switch Walkway between the two giant tanks (y = 1.6 m).
  k.aabb(-3.0, 0, 16.5, 3.0, S, 20.0, 'concrete', { faceMats: { py: 'slab' } });
  k.stairs(-1.6, 0, 13.5, 1.6, S, 16.5, '+z', 'stairs', 8);
  k.stairs(-1.6, 0, 20.0, 1.6, S, 23.0, '-z', 'stairs', 8);
  // South Blast Door Switch console on the platform (leaving >= 2.2 m clear on both sides).
  k.box(1.3, 1.15, 0.75, 'console', 0, S, 18.2);
  k.wallDecal(1.2, 0.6, 'ctrlSign', 0, S + 0.65, 17.8, PI, { uv: 'raw' });
  k.light(0, S + 2.8, 18.2, [1.25, 1.1, 0.8], 8, 'lamp');
}

// ---------------------------------------------------------------------------------------------
// West Half: West Spawn Yard (B1–D1), NW Guard Shed, West Warehouse (C2), SW Shack (D2), C3 Shed
// ---------------------------------------------------------------------------------------------

function westHalf(k: MapKit): void {
  // Asphalt pad covering the West Spawn & loading yard.
  k.flatDecal(18.0, 48.0, 'asphalt', -43.0, 0.01, -3.0);

  // Parked Soviet cargo truck & supply crates flush against the west wall (C1).
  sovietTruck(k, -49.0, -6.6, 1);
  k.aabb(-52.2, 0, -1.8, -49.6, 1.4, 1.6, 'crate', { uv: 'raw' });
  k.aabb(-52.2, 1.4, -1.4, -50.2, 2.4, 0.4, 'crate', { uv: 'raw' });
  // Waist-high sandbag cover in the west yard (>= 2.5 m clear all around).
  k.box(3.2, 1.0, 0.7, 'sandbag', -41.5, 0, -10.5);
  k.box(0.7, 1.0, 3.2, 'sandbag', -42.5, 0, 5.5);
  barrels(k, [[-40.5, -15.5], [-39.9, -15.0, 'barrelRed']]);

  // NW Guard Shed (B1/B2): x = -38.5..-31.5, z = -24.5..-19.5.
  room(k, -38.5, -24.5, -31.5, -19.5, 3.4, 'wall', {
    s: [door(-35.0, 1.8, 2.4)],
    e: [door(-22.0, 1.8, 2.4)],
    w: [win(-23.2, -20.8)],
    n: [win(-36.8, -33.2)],
    roof: 'roof',
  });
  k.box(2.0, 0.9, 0.8, 'console', -37.2, 0, -23.6);
  k.light(-35.0, 2.8, -22.0, [1.2, 1.1, 0.85], 6, 'lamp');

  // West Corrugated Warehouse (C2): x = -33.0..-22.5, z = -3.5..+9.0 (10.5 x 12.5 m).
  room(k, -33.0, -3.5, -22.5, 9.0, 4.6, 'corr', {
    n: [door(-27.5, 2.2, 2.7)],
    s: [door(-27.5, 2.2, 2.7)],
    w: [door(2.5, 2.4, 2.8), win(-2.0, 0.0, 1.2, 2.3)],
    e: [door(2.5, 2.4, 2.8), win(5.2, 7.4, 1.2, 2.3)],
    roof: 'roofPale',
  });
  // Flush interior warehouse crates.
  k.aabb(-32.7, 0, -3.2, -30.5, 1.4, -1.4, 'crate', { uv: 'raw' });
  k.aabb(-24.8, 0, 6.8, -22.8, 1.6, 8.7, 'crate', { uv: 'raw' });
  k.light(-27.5, 4.0, 2.5, [1.25, 1.1, 0.85], 9, 'lamp');
  // Attached West Loading Canopy (open-sided, roof on 2 steel posts).
  k.aabb(-37.0, 3.2, 0.8, -33.0, 3.45, 4.8, 'roofPale', { faceMats: { ny: 'ceiling' } });
  k.box(0.24, 3.2, 0.24, 'steel', -36.8, 0, 1.0);
  k.box(0.24, 3.2, 0.24, 'steel', -36.8, 0, 4.6);

  // SW Corrugated Workshop / Shack (D2): x = -38.0..-27.5, z = +13.0..+20.0.
  room(k, -38.0, 13.0, -27.5, 20.0, 3.6, 'corrRust', {
    n: [door(-32.5, 2.0, 2.5)],
    e: [door(16.5, 1.8, 2.5)],
    w: [door(16.5, 1.8, 2.5)],
    s: [win(-35.0, -30.0)],
    roof: 'roof',
  });
  k.aabb(-37.7, 0, 18.4, -35.2, 1.2, 19.7, 'crate', { uv: 'raw' });
  k.light(-32.5, 3.0, 16.5, [1.2, 1.05, 0.8], 7, 'lamp');

  // D1 Small Guard Hut (D1): x = -46.5..-42.5, z = +14.5..+18.5.
  block(k, -46.5, 14.5, -42.5, 18.5, 3.0, 'wall', 'roof');
  k.wallDecal(1.2, 0.9, 'radSign', -44.5, 1.3, 14.48, PI, { uv: 'raw' });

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
  floodlight(k, -50.5, 20.5, 10, -3 * PI / 4);
}

// ---------------------------------------------------------------------------------------------
// East Half: Building "4" (C3), NE Silo House (B4), Conveyor (C5), Pump Shed (C4), SE Warehouse (D4)
// ---------------------------------------------------------------------------------------------

function eastHalf(k: MapKit): void {
  const U = L.upper;     // 3.6 m
  const C = L.conveyor;  // 3.4 m

  // Building "4" (C3, behind the Blast Doors in Bare Load Screen): x = +8.0..+14.5, z = -7.5..-1.5.
  room(k, 8.0, -7.5, 14.5, -1.5, 3.6, 'wall', {
    n: [door(11.25, 1.8, 2.5)],
    e: [door(-4.5, 1.8, 2.5)],
    w: [win(-5.8, -3.2, 1.0, 2.2)],
    s: [win(9.5, 13.0, 1.0, 2.2)],
    roof: 'roof',
  });
  // Giant stenciled "4" on the West wall beside the firing window (Bare Load Screen signature!).
  k.wallDecal(1.6, 1.6, 'num4', 7.98, 1.1, -6.5, -PI / 2, { uv: 'raw' });
  k.box(1.6, 0.95, 0.8, 'console', 11.2, 0, -2.2);
  k.light(11.25, 3.0, -4.5, [1.2, 1.1, 0.85], 7, 'lamp');

  // NE Silo Pump / Transformer House (B4): x = +24.0..+32.0, z = -22.5..-16.0.
  room(k, 24.0, -22.5, 32.0, -16.0, 3.8, 'wallWhite', {
    w: [door(-19.25, 2.0, 2.5)],
    e: [door(-19.25, 2.0, 2.5)],
    s: [door(28.0, 2.0, 2.5)],
    n: [win(26.2, 29.8)],
    roof: 'roofPale',
  });
  k.box(2.2, 1.4, 1.0, 'steel', 28.0, 0, -21.7);
  k.light(28.0, 3.2, -19.25, [1.2, 1.1, 0.85], 7, 'lamp');

  // C4 Courtyard Shipping Container (traced from gridded_map.png C4).
  k.aabb(30.5, 0, -2.0, 33.0, 2.6, 4.5, 'container0');
  barrels(k, [[29.2, -2.6], [29.8, -3.1, 'barrelRed']]);

  // East Conveyor Belt & Ore Crusher Gallery (C5): elevated steel catwalk at y = 3.4 m.
  k.aabb(36.5, C - 0.25, -10.5, 42.8, C, 3.5, 'grate', { faceMats: { ny: 'steel' } });
  // Support columns underneath (wide open walkable clearance below!).
  for (const x of [36.7, 42.6]) {
    for (const z of [-10.3, -3.5, 3.3]) k.box(0.28, C - 0.25, 0.28, 'steel', x, 0, z);
  }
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
  railing(k, 36.5, -8.0, 36.5, -4.0, C);
  railing(k, 36.5, -1.0, 36.5, 3.5, C);
  railing(k, 36.5, 3.5, 38.5, 3.5, C);
  railing(k, 36.5, -10.5, 39.0, -10.5, C);
  k.light(39.5, C + 2.6, -4.0, [1.3, 1.1, 0.8], 9, 'lamp');

  // Mid-East Pump / Generator Shed (C4/D4): x = +18.0..+26.5, z = +7.5..+14.0 (roof at y = 3.6!).
  room(k, 18.0, 7.5, 26.5, 14.0, U - 0.25, 'concrete', {
    n: [door(22.25, 2.0, 2.4)],
    w: [door(10.75, 1.8, 2.4)],
    e: [door(10.75, 1.8, 2.4)],
    s: [win(20.0, 24.5)],
    roof: null,
  });
  // Walkable concrete roof slab flush at y = U (3.6 m), connected to SE Warehouse upper floor!
  k.aabb(18.0, U - 0.25, 7.5, 26.5, U, 14.0, 'slab', { faceMats: { ny: 'ceiling' } });
  // Low roof railings with generous drop-off openings on west and east edges.
  railing(k, 18.0, 7.5, 26.5, 7.5, U, 0.9);
  railing(k, 18.0, 7.5, 18.0, 11.2, U, 0.9);
  railing(k, 26.5, 7.5, 26.5, 11.2, U, 0.9);
  k.light(22.25, U - 0.6, 10.75, [1.2, 1.05, 0.8], 7, 'lamp');

  // Overhead Steel Catwalk Bridge linking SE Warehouse upper door to Pump Shed roof (y = 3.6).
  k.aabb(22.4, U - 0.25, 14.0, 25.6, U, 17.5, 'grate', { faceMats: { ny: 'steel' } });
  railing(k, 22.4, 14.0, 22.4, 17.5, U, 0.95);
  railing(k, 25.6, 14.0, 25.6, 17.5, U, 0.95);

  // SE Two-Storey Warehouse / Office (D4): flush to SW corner (x = +20.5..+33.5, z = +17.5..+29.0).
  const sx0 = 20.5;
  const sx1 = 33.5;
  const sz0 = 17.5;
  const sz1 = 29.0;
  const st = 0.35;
  const sH = 7.0;
  const sUp = (a0: number, a1: number): Hole => ({ a0, a1, y0: U + 1.0, y1: U + 2.2 });

  k.wall('x', sx0, sx1, sz0 + st / 2, 0, sH, st, 'brick', [
    door(29.0, 2.0, 2.5),
    door(24.0, 2.2, 2.4, U), // upper door onto the overhead bridge
    sUp(27.0, 31.5),
  ]);
  k.wall('x', sx0, sx1, sz1 - st / 2, 0, sH, st, 'brick', []);
  k.wall('z', sz0 + st, sz1 - st, sx0 + st / 2, 0, sH, st, 'brick', [sUp(19.2, 22.8), sUp(24.4, 27.0)]);
  k.wall('z', sz0 + st, sz1 - st, sx1 - st / 2, 0, sH, st, 'brick', [
    door(23.2, 2.2, 2.6),
    win(19.0, 21.0),
    sUp(19.2, 22.0),
    sUp(23.5, 26.2),
  ]);
  k.aabb(sx0 - 0.1, sH, sz0 - 0.1, sx1 + 0.1, sH + 0.3, sz1 + 0.1, 'roofPale', { faceMats: { ny: 'ceiling' } });
  k.flatDecal(sx1 - sx0 - 2 * st, sz1 - sz0 - 2 * st, 'slab', (sx0 + sx1) / 2, 0.015, (sz0 + sz1) / 2);

  // SE Warehouse upper floor (y = 3.6) with interior stairwell along the south wall (rising -x west).
  k.aabb(sx0 + st, U - 0.25, sz0 + st, sx1 - st, U, 26.2, 'slab', { faceMats: { ny: 'ceiling' } });
  k.aabb(sx0 + st, U - 0.25, 26.2, 24.0, U, sz1 - st, 'slab', { faceMats: { ny: 'ceiling' } });
  k.stairs(24.0, 0, 26.2, 30.5, U, sz1 - st, '-x', 'stairs', 16);
  railing(k, 24.0, 26.2, 30.5, 26.2, U);

  // Interior crates, desk & the two iconic Radiation factory wall clocks (one downstairs, one upstairs).
  k.aabb(sx0 + st, 0, sz0 + st, sx0 + st + 2.2, 1.3, sz0 + st + 1.4, 'crate', { uv: 'raw' });
  k.box(2.4, 0.95, 0.85, 'console', 27.0, U, 20.5);
  k.wallDecal(0.85, 0.85, 'clock', sx0 + st + 0.02, 2.2, 22.5, PI / 2, { uv: 'raw' });
  k.wallDecal(0.85, 0.85, 'clock', sx0 + st + 0.02, U + 2.1, 22.5, PI / 2, { uv: 'raw' });
  k.light(27.0, U - 0.6, 22.5, [1.2, 1.1, 0.85], 8, 'lamp');
  k.light(27.0, sH - 0.6, 22.5, [1.2, 1.1, 0.85], 8, 'lamp');

  // SE Spetsnaz Spawn Yard (D5): asphalt pad, SE white storage tank (x = 48.5, z = 11.5), parked truck.
  k.flatDecal(18.0, 24.0, 'asphalt', 43.2, 0.01, 16.5);
  k.cyl(2.6, 6.8, 14, 'tank', 48.5, 3.4, 11.5);
  k.cyl(1.6, 0.6, 12, 'steel', 48.5, 7.1, 11.5, { collide: false });
  sovietTruck(k, 42.0, 27.5, -1);
  k.box(3.0, 1.0, 0.7, 'sandbag', 37.5, 0, 14.5);
  crate(k, 51.8, 5.2, 1.2);
  floodlight(k, 51.5, 27.5, 10, 3 * PI / 4);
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

  // Visual industrial perimeter wall & chainlink fence along open outline edges.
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
    k.box(len, 1.1, 0.3, 'concreteDark', mx + nx * 0.15, 0, mz + nz * 0.15, { ry, collide: false });
    k.wallDecal(len, 2.8, 'fence', mx, 1.1, mz, ry);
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

  // 3. Colossal Bagger-288 Bucket-Wheel Excavator towering over the East/NE quarry (Bare Load Screen centerpiece!).
  const ex = 112;
  const ez = -26;
  k.box(16, 10, 14, 'steelGreen', ex, 0, ez, { collide: false });
  k.trim(4.5, 48, 4.5, 'steelGreen', ex, 10, ez);
  k.trim(4.0, 38, 4.0, 'steelGreen', ex + 16, 10, ez - 8);
  // Massive horizontal & angled crane booms.
  k.trim(52, 4.2, 4.2, 'steel', ex - 16, 32, ez - 4);
  k.trim(44, 3.8, 3.8, 'steelGreen', ex - 22, 20, ez + 10, { ry: 0.35 });
  // Giant bucket wheel rotor at the tip of the boom.
  k.cyl(10.5, 2.2, 14, 'rustPlate', ex - 38, 16, ez + 18, { axis: 'z', collide: false });
  k.cyl(4.2, 3.0, 10, 'steel', ex - 38, 16, ez + 18, { axis: 'z', collide: false });
  k.glow(ex, 58.8, ez, [1, 0.22, 0.18], 2.8, 'beacon', true);

  // 4. West corrugated hangars & NW twin rusty water towers (visible in Bird's Eye View).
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
  k.flatDecal(16.0, 4.0, 'slab', 0, 0.01, 10.5);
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
    [-46.0, -10.5], [-49.5, 5.0], [-49.5, 11.0], [-45.0, 4.0], [-43.0, 10.0],
  ].map(([x, z]) => sp(x!, 0, z!, E));

  const team1: SpawnPoint[] = [
    [50.5, 26.5], [50.5, 22.0], [50.5, 17.5], [46.5, 24.0], [46.5, 19.5],
    [46.5, 15.5], [42.0, 23.0], [42.0, 18.5], [38.0, 22.0], [38.0, 17.5],
  ].map(([x, z]) => sp(x!, 0, z!, W));

  const ffaAt: [number, number, number][] = [
    [-48.0, 0, -20.0],
    [-48.0, 0, 8.0],
    [-30.0, 0, -25.0],
    [-27.5, 0, 2.5],
    [-33.0, 0, 16.5],
    [-19.5, 0, -45.5],
    [6.0, 0, -43.0],
    [-24.5, L.upper, -34.0],
    [0.0, L.upper, -17.5],
    [0.0, L.tunnel, 0.0],
    [-2.0, 0, -9.0],
    [11.2, 0, -4.5],
    [1.8, L.switchDeck, 18.2],
    [28.0, 0, -24.5],
    [39.5, L.conveyor, -4.0],
    [22.2, 0, 10.8],
    [27.0, L.upper, 22.0],
    [47.0, 0, 22.0],
  ];
  const ffa = ffaAt.map(([x, y, z]) => sp(x, y, z, yawTo(x, z, 0, 0)));

  const attackers = team0.slice(0, 8);
  const defenders = [
    [48.0, 24.0], [48.0, 19.0], [44.0, 22.0], [44.0, 17.0],
    [39.0, 21.0], [39.0, 16.0], [36.0, 12.0], [35.0, 6.5],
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
    P('hq8', -33.0, 0, 16.5, 2.8),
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
      v(1.8, L.switchDeck, 18.2),
      v(11.2, 0, -4.5),
      v(-10.5, 0, 6.75),
      v(-27.5, 0, 2.5),
      v(-38.0, 0, -4.0),
      v(-33.0, 0, 16.5),
      v(28.0, 0, -19.0),
      v(39.5, L.conveyor, -4.0),
      v(22.2, 0, 10.8),
      v(27.0, L.upper, 22.0),
      v(35.0, 0, 11.5),
    ],
  };
}
