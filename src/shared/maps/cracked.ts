/**
 * Cracked (recreation of Black Ops 1's Cracked, `mp_cracked`: war-torn streets of Huế City during
 * the 1968 Tet Offensive; owner: maps-bo). Traced directly from the 512 px BO1 Prima-style colour
 * overhead (`Map_Cracked_BO.png`, A1..E5 grid), cross-checked against the BO1 minimap, bird's-eye
 * overview, and loading screen; see docs/maps/cracked-reference.md.
 *
 * Coordinates are written in overhead pixels and converted with `px`/`pz` (0.26 m per pixel, origin
 * at overhead pixel (208, 247)). Metres, +x east, +z south (north is up on the overhead), yaw 0
 * faces north (-z).
 *
 *   Riverfront       the north edge (A2/A3/A4) overlooking the Perfume River & sampan boats;
 *                    MACV-SOG (team 0) spawn yard, flanked by the River House and Butcher Warehouse
 *   Butcher Shed     pitched-roof corrugated warehouse (A2) with interior tiled butcher counter &
 *                    hanging ceiling hooks, opening south onto the NW Courtyard & B2 Workshop
 *   Mỹ Toàn House    two-storey NW colonial house (B2) with red MỸ TOÀN rooftop sign and ground-
 *                    floor wall clock beside the stairs; overlooks the Main Boulevard
 *   Green Truck      central-north avenue (B2/B3) with the parked military truck; Domination A
 *   Checkered Ruin   two-storey building (B3) with checkered tile floors, acoustic drop-ceiling &
 *                    ceiling fans over the intact south gallery, brick blast breach hole through
 *                    the 2F dividing wall, sandbagged NW terrace, and blasted NE roof with rafters
 *   NE Concrete      flat-roofed damaged corner block (B4) with shutters & parapet
 *   Main Boulevard   wide east-west street (C1..C4) littered with wrecked cars (incl. green-grey &
 *                    teal sedans), sandbags, South Vietnamese banners, and PHỞ BÒ / TIỆM LAN signs
 *   Cinema Street    west avenue (C1/D1/E1) past the RẠP HÁT cinema marquee down to the SW alley
 *   West Arch (C2)   two-storey colonial shop blown open on its east side into the central crater
 *   Cracked Center   the signature bombed-out overpass archway (C2/C3): balustraded concrete bridge
 *                    deck on iconic angled V-columns, arched wrought-iron gate, walkable stepped
 *                    rubble mound, and flipped car; Domination B
 *   Center Hall (C3) two-storey ochre building east of the crater with exterior east staircase,
 *                    2F checkered floor, sandbag cover, and fluorescent ceiling lamps
 *   Monument Plaza   raised stepped stone terrace (C4, y = 0.48 m) with carved balustrades, stone
 *                    obelisk (S&D A), and scalloped-parapet Teal Corner Villa with 2F iron balconies
 *   Wrecked Bus      shattered Vietnam city bus (D2) parked across the south-west street (S&D B)
 *   Burnt Ruins      war-torn scorched red-brick compound (D2/E2) with jagged wall heights, charred
 *                    roof rafters, partial collapsed corrugated sheeting, and smoldering embers
 *   Terracotta Manor 3-storey weathered ochre & clay-tile colonial manor (D3) with heavy upper
 *                    cornice/parapet, full-width 2F balustraded balcony, and arched 1F portico
 *   East Dirt Rise   walkable sloped dirt-and-rubble hillside (D4, y = 0 -> 0.85 m) beside a
 *                    sandbag-and-wire barricade linking Monument Plaza to the SE Courtyard
 *   South Spawn      cobbled yard behind the Terracotta Manor (E2/E3) with yellow metal dumpster
 *                    and PHẢI TRẢ NỢ MÁU perimeter wall mural; NVA (team 1) spawn
 */
import type { Vec3 } from '../math';
import { MapKit, yawTo, type Hole } from './bo-kit';
import { unitVec, type Brush, type MapData, type MaterialDef, type ObjectivePoint, type SpawnPoint } from './types';

const PI = Math.PI;
type P2 = [number, number];
type BrushOpts = Partial<Omit<Brush, 'min' | 'max' | 'mat'>>;

/** Metres per pixel of the 512 px BO1 overhead (`Map_Cracked_BO.png`). */
export const CRACKED_SCALE = 0.26;
/** Overhead pixel x -> world x (metres). Origin at overhead px (208, 247). */
export const px = (x: number): number => Math.round((x - 208) * CRACKED_SCALE * 1000) / 1000;
/** Overhead pixel y -> world z (metres). */
export const pz = (y: number): number => Math.round((y - 247) * CRACKED_SCALE * 1000) / 1000;
const pt = (p: P2): P2 => [px(p[0]), pz(p[1])];

/** Key elevations (metres). */
export const CRACKED_LEVELS = {
  /** Base street and courtyard level. */
  street: 0,
  /** Top terrace of the walkable central rubble mound under the Cracked Archway. */
  rubble: 1.14,
  /** Second-storey floor level across all two-storey colonial buildings. */
  upper: 3.4,
  /** Single-storey eave height. */
  eave1: 3.8,
  /** Two-storey eave height. */
  eave2: 6.6,
} as const;
const L = CRACKED_LEVELS;
const T = 0.35;

export const CRACKED_BOUNDS = { min: { x: -40, y: -4, z: -58 }, max: { x: 40, y: 28, z: 58 } };

/** Playable outline in 512 px overhead pixels, clockwise on the overhead (north up). */
export const CRACKED_OUTLINE_PX: P2[] = [
  [68, 152], [86, 152], [86, 104], [118, 104], [118, 70], [176, 70], [176, 62], [220, 62],
  [220, 52], [264, 52], [264, 58], [286, 58], [286, 38], [318, 38], [318, 102], [308, 102],
  [308, 144], [326, 144], [326, 152], [338, 152], [338, 158], [348, 158], [348, 304], [344, 304],
  [344, 366], [328, 366], [328, 386], [310, 386], [310, 404], [292, 404], [292, 448], [276, 448],
  [276, 456], [192, 456], [192, 450], [176, 450], [176, 426], [158, 426], [158, 420], [118, 420],
  [118, 446], [90, 446], [90, 276], [78, 276], [78, 244], [68, 244],
];

/** Playable outline in world metres. */
export const CRACKED_OUTLINE: P2[] = CRACKED_OUTLINE_PX.map(pt);

export function insideOutline(x: number, z: number, poly: P2[] = CRACKED_OUTLINE): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i]!;
    const [xj, zj] = poly[j]!;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

const MATERIALS: Record<string, MaterialDef> = {
  dirt: { texture: 'fr_dirt', tint: 0x9e9280, uvMul: [1 / 4, 1 / 4] },
  rubble: { texture: 'ck_rubble', uvMul: [1 / 3, 1 / 3] },
  asphalt: { texture: 'nt_asphalt', tint: 0x92908c, uvMul: [1 / 5, 1 / 5] },
  cobble: { texture: 'hn_cobble', tint: 0xb6aea0, uvMul: [1 / 2.6, 1 / 2.6] },
  flags: { texture: 'hn_flags', tint: 0xb0a898, uvMul: [1 / 2.8, 1 / 2.8] },
  grass: { texture: 'fr_grass', tint: 0x869474, uvMul: [1 / 4, 1 / 4] },
  river: { texture: 'nt_asphalt', tint: 0x465246, uvMul: [1 / 8, 1 / 8] },
  plasterOchre: { texture: 'ck_plasterOchre', uvMul: [1 / 3, 1 / 3] },
  plasterTeal: { texture: 'ck_plasterTeal', uvMul: [1 / 3, 1 / 3] },
  plasterCream: { texture: 'ck_plasterCream', uvMul: [1 / 3, 1 / 3] },
  plasterGrey: { texture: 'ck_plasterCream', tint: 0xa4a29c, uvMul: [1 / 3, 1 / 3] },
  plasterRed: { texture: 'ck_plasterOchre', tint: 0xb8745e, uvMul: [1 / 3, 1 / 3] },
  brickRuins: { texture: 'ck_brickRuins', uvMul: [1 / 2.4, 1 / 2.4] },
  stone: { texture: 'hn_stone', uvMul: [1 / 2.6, 1 / 2.6] },
  concrete: { texture: 'bo_concrete', tint: 0xb2aca0, uvMul: [1 / 3, 1 / 3] },
  concreteCracked: { texture: 'ck_concreteCracked', uvMul: [1 / 2.6, 1 / 2.6] },
  concreteDark: { texture: 'bo_concrete', tint: 0x848078, uvMul: [1 / 3, 1 / 3] },
  roofTile: { texture: 'hn_roof', tint: 0xc87452, uvMul: [1 / 2.4, 1 / 2.4] },
  roofDark: { texture: 'hn_roof', tint: 0x7a6658, uvMul: [1 / 2.4, 1 / 2.4] },
  tin: { texture: 'fr_tin', tint: 0xaba89e, uvMul: [1 / 2.6, 1 / 2.6] },
  corr: { texture: 'fr_corr', tint: 0x9ca096, uvMul: [1 / 2.4, 1 / 2.4] },
  checker: { texture: 'ck_checker', uvMul: [1 / 2.0, 1 / 2.0] },
  tileFloor: { texture: 'nt_tile', tint: 0xb6ae9c, uvMul: [1 / 2.0, 1 / 2.0] },
  planks: { texture: 'bo_planks', tint: 0xa2907a, uvMul: [1 / 2.4, 1 / 2.4] },
  ceiling: { texture: 'bo_planks', tint: 0x807260, uvMul: [1 / 2.4, 1 / 2.4] },
  acousticCeiling: { texture: 'ck_acousticCeiling', uvMul: [1 / 1.6, 1 / 1.6] },
  balustrade: { texture: 'ck_balustrade', uvMul: [1 / 1.8, 1 / 0.9] },
  ironGate: { texture: 'ck_ironGate', side: 'double' },
  wood: { texture: 'bo_wood', uvMul: [1 / 1.2, 1 / 1.2] },
  charredWood: { texture: 'bo_wood', tint: 0x3a322c, uvMul: [1 / 1.2, 1 / 1.2] },
  shutter: { texture: 'ck_shutter', uvMul: [1 / 2.0, 1 / 2.0] },
  stairs: { texture: 'rust_stairs', tint: 0x9c968c, uvMul: [1 / 1.4, 1 / 1.4] },
  steel: { texture: 'steel', uvMul: [1 / 2, 1 / 2] },
  sandbag: { texture: 'bo_sandbag', uvMul: [1 / 1.6, 1 / 0.9] },
  crate: { texture: 'crate', uvMul: [1 / 1.2, 1 / 1.2] },
  barrel: { texture: 'barrel', tint: 0x6c7a58, uvMul: [2, 1] },
  barrelRust: { texture: 'barrel', tint: 0x9a543c, uvMul: [2, 1] },
  dumpsterYellow: { texture: 'bo_carpaint', tint: 0xbaa44a },
  rubber: { texture: 'rubber', uvMul: [1 / 0.4, 1 / 0.4] },
  glass: { texture: 'bo_glass', tint: 0x9aaab0 },
  busCream: { texture: 'bo_carpaint', tint: 0xc8c0a6 },
  busOlive: { texture: 'bo_carpaint', tint: 0x6a7662 },
  truckGreen: { texture: 'bo_carpaint', tint: 0x5c6848 },
  carGrey: { texture: 'bo_carpaint', tint: 0x8e908c },
  carOliveGrey: { texture: 'bo_carpaint', tint: 0x6e786c },
  carTeal: { texture: 'bo_carpaint', tint: 0x5c847c },
  carRust: { texture: 'bo_carpaint', tint: 0x865644 },
  carWhite: { texture: 'bo_carpaint', tint: 0xcac6b8 },
  foliage: { texture: 'fr_foliage', tint: 0x768862, uvMul: [1 / 3, 1 / 3] },
  bark: { texture: 'fr_bark', uvMul: [1, 1 / 2] },
  window: { texture: 'hn_window' },
  facade: { texture: 'hn_facade' },
  flagSVN: { texture: 'ck_flagSVN', side: 'double' },
  signMyToan: { texture: 'ck_signMyToan', emissive: 0.12 },
  signRapHat: { texture: 'ck_signRapHat', emissive: 0.15 },
  signTamPhuong: { texture: 'ck_signTamPhuong', emissive: 0.12 },
  signTiemLan: { texture: 'ck_signTiemLan', emissive: 0.1 },
  signPho: { texture: 'ck_signPho', emissive: 0.12 },
  muralSouth: { texture: 'ck_muralSouth' },
  clock: { texture: 'ck_clock' },
  skyline: { texture: 'ck_skyline', side: 'double', fog: false, tint: 0xa6a89c },
  lamp: { texture: 'lamp', emissive: 1 },
  fireGlow: { texture: 'lamp', tint: 0xff8438, emissive: 1 },
  clip: { texture: 'none' },
};

// ---------------------------------------------------------------------------------------------
// Geometry & raster helpers
// ---------------------------------------------------------------------------------------------

const door = (a: number, w = 2.0, y0 = 0, h = 2.5): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0, y1: y0 + h });
const win = (a: number, w = 2.0, y0 = 1.0, y1 = 2.3): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0, y1 });
const upWin = (a: number, w = 2.2): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0: L.upper + 0.85, y1: L.upper + 2.3 });
const upDoor = (a: number, w = 2.0): Hole => ({ a0: a - w / 2, a1: a + w / 2, y0: L.upper, y1: L.upper + 2.4 });

interface Cell {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

function raster(x0: number, z0: number, x1: number, z1: number, cell: number, want: (x: number, z: number) => boolean): Cell[] {
  const nx = Math.round((x1 - x0) / cell);
  const nz = Math.round((z1 - z0) / cell);
  const rows: { a: number; b: number }[][] = [];
  for (let j = 0; j < nz; j++) {
    const z = z0 + (j + 0.5) * cell;
    const runs: { a: number; b: number }[] = [];
    let cur: { a: number; b: number } | null = null;
    for (let i = 0; i < nx; i++) {
      if (!want(x0 + (i + 0.5) * cell, z)) {
        cur = null;
        continue;
      }
      if (cur) cur.b = i + 1;
      else runs.push((cur = { a: i, b: i + 1 }));
    }
    rows.push(runs);
  }
  const out: Cell[] = [];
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

interface RoomOpts {
  n?: Hole[] | null;
  s?: Hole[] | null;
  w?: Hole[] | null;
  e?: Hole[] | null;
  inner?: string;
  roof?: string | null;
  gable?: { ridge: 'x' | 'z'; rise: number; mat: string } | null;
  floor?: string;
  y0?: number;
  t?: number;
  roofClip?: boolean;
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
  const top = y0 + h;
  if (o.gable) {
    const g = o.gable;
    const ov = 0.25;
    if (g.ridge === 'x') {
      const zc = (z0 + z1) / 2;
      k.ramp(x0 - ov, top, z0 - ov, x1 + ov, top + g.rise, zc, '+z', g.mat);
      k.ramp(x0 - ov, top, zc, x1 + ov, top + g.rise, z1 + ov, '-z', g.mat);
    } else {
      const xc = (x0 + x1) / 2;
      k.ramp(x0 - ov, top, z0 - ov, xc, top + g.rise, z1 + ov, '+x', g.mat);
      k.ramp(xc, top, z0 - ov, x1 + ov, top + g.rise, z1 + ov, '-x', g.mat);
    }
    if (o.roofClip !== false) k.clip(x0, top, z0, x1, 14, z1, 'roof');
  } else if (o.roof !== null) {
    k.aabb(x0 - 0.15, top, z0 - 0.15, x1 + 0.15, top + 0.28, z1 + 0.15, o.roof ?? 'concrete', { faceMats: { ny: 'ceiling' } });
    if (o.roofClip !== false) k.clip(x0 - 0.15, top + 0.28, z0 - 0.15, x1 + 0.15, 14, z1 + 0.15, 'roof');
  }
  if (o.floor && y0 === 0) k.flatDecal(x1 - x0 - 2 * t, z1 - z0 - 2 * t, o.floor, (x0 + x1) / 2, 0.015, (z0 + z1) / 2);
}

/** Room helper taking overhead pixel box [px0, py0, px1, py1]. */
function pxRoom(k: MapKit, px0: number, py0: number, px1: number, py1: number, h: number, mat: string, o: RoomOpts = {}): void {
  room(k, px(px0), pz(py0), px(px1), pz(py1), h, mat, o);
}

function crate(k: MapKit, x: number, z: number, s = 1.2, y = 0): void {
  k.box(s, s, s, 'crate', x, y, z, { uv: 'raw', hide: y > 0 ? ['ny'] : [] });
}

function sandbags(k: MapKit, x0: number, z0: number, x1: number, z1: number, h = 1.0): void {
  k.aabb(x0, 0, z0, x1, h, z1, 'sandbag', { hide: ['ny'] });
}

function tree(k: MapKit, x: number, z: number, h: number, r: number, collide = false, y0 = 0): void {
  k.cyl(r * 0.13, h * 0.62, 6, 'bark', x, y0 + h * 0.31, z, { collide });
  k.box(r * 2, h * 0.3, r * 2, 'foliage', x, y0 + h * 0.56, z, { collide: false });
  k.box(r * 1.4, h * 0.22, r * 1.4, 'foliage', x + r * 0.18, y0 + h * 0.86, z - r * 0.12, { collide: false });
}

function streetLamp(k: MapKit, x: number, z: number, dx: number, dz: number, lit = true): void {
  k.box(0.18, 5.2, 0.18, 'steel', x, 0, z);
  k.trim(Math.abs(dx) > 0 ? 1.1 : 0.12, 0.1, Math.abs(dz) > 0 ? 1.1 : 0.12, 'steel', x + dx * 0.55, 5.1, z + dz * 0.55);
  k.trim(0.36, 0.14, 0.36, 'lamp', x + dx * 1.0, 4.96, z + dz * 1.0);
  if (lit) {
    k.light(x + dx * 1.0, 4.7, z + dz * 1.0, [1.4, 1.18, 0.82], 14, 'street');
    k.glow(x + dx * 1.0, 4.88, z + dz * 1.0, [1.0, 0.84, 0.52], 1.5, 'street');
  }
}

function interiorLamp(k: MapKit, x: number, y: number, z: number, r = 10): void {
  k.trim(0.28, 0.12, 0.28, 'lamp', x, y - 0.14, z);
  k.light(x, y - 0.35, z, [1.35, 1.14, 0.8], r, 'interior');
}

/** A parked wrecked sedan (axis-aligned for clean zero-trap collision). */
function car(k: MapKit, x: number, z: number, along: 'x' | 'z', mat: string): void {
  const len = 4.2;
  const wid = 1.75;
  const [w, d] = along === 'z' ? [wid, len] : [len, wid];
  const [cw, cd] = along === 'z' ? [wid - 0.22, len * 0.5] : [len * 0.5, wid - 0.22];
  k.box(w, 0.72, d, mat, x, 0.28, z, { collide: false });
  k.box(cw, 0.52, cd, 'glass', x, 1.0, z, { collide: false, hide: ['ny'], faceMats: { py: mat } });
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) {
      const wx = along === 'z' ? x + s * (wid / 2 - 0.04) : x + e * (len / 2 - 0.72);
      const wz = along === 'z' ? z + e * (len / 2 - 0.72) : z + s * (wid / 2 - 0.04);
      k.cyl(0.3, 0.22, 8, 'rubber', wx, 0.3, wz, { axis: along === 'z' ? 'x' : 'z', collide: false });
    }
  }
  // Solid waist-to-chest collision box (players can take cover or mantle over cleanly).
  k.aabb(x - w / 2, 0, z - d / 2, x + w / 2, 1.48, z + d / 2, 'clip', { noRender: true, players: true, bullets: true, sight: true });
}

// ---------------------------------------------------------------------------------------------
// Ground, streets, Perfume River, and airtight perimeter
// ---------------------------------------------------------------------------------------------

function ground(k: MapKit): void {
  // Base ground slab south of the Perfume River bank (z = -55..160), river bed & water north.
  k.aabb(-160, -2, -55, 160, 0, 160, 'dirt', { hide: ['ny'] });
  k.aabb(-160, -2, -160, 160, -1.2, -55, 'dirt', { hide: ['ny'] });
  k.aabb(-160, -0.5, -160, 160, -0.4, -55, 'river', { collide: false, hide: ['ny'] });

  // Non-overlapping road & plaza surface decals (all at y = 0.012, partitioned cleanly).
  const road = (px0: number, py0: number, px1: number, py1: number, mat = 'asphalt') => {
    const x0 = px(px0);
    const z0 = pz(py0);
    const x1 = px(px1);
    const z1 = pz(py1);
    k.flatDecal(x1 - x0, z1 - z0, mat, (x0 + x1) / 2, 0.012, (z0 + z1) / 2, { seg: Math.max(2, Math.round(Math.max(x1 - x0, z1 - z0) / 8)) });
  };
  // Main East-West Boulevard (C1..C4).
  road(68, 210, 348, 250, 'asphalt');
  // North-South Central Avenue (past the Green Truck down to the boulevard).
  road(193, 64, 219, 210, 'asphalt');
  // West Cinema / SW Street (from boulevard south to SW corner).
  road(91, 250, 117, 445, 'asphalt');
  // South Bus Street (from West Street east to East Monument/D4 lane).
  road(117, 306, 343, 328, 'asphalt');
  // Central-West N-S alley between Burnt Ruins & Terracotta Manor.
  road(177, 328, 191, 448, 'cobble');
  // North Riverfront cobbled yard & NW courtyard.
  road(120, 102, 163, 168, 'cobble');
  road(265, 40, 316, 101, 'cobble');
  // East Monument Plaza ground aprons north & south of the raised stone terrace (non-overlapping).
  road(285, 250, 319, 254, 'flags');
  road(285, 298, 319, 306, 'flags');
  // South Spawn cobbled plaza.
  road(193, 405, 290, 454, 'cobble');
  // Cracked Central Rubble pit surface.
  road(169, 252, 219, 305, 'rubble');
}

function outline(k: MapKit): void {
  const b = CRACKED_BOUNDS;
  for (const r of raster(b.min.x, b.min.z, b.max.x, b.max.z, 0.5, (x, z) => !insideOutline(x, z))) {
    k.clip(r.x0, b.min.y, r.z0, r.x1, 18, r.z1, 'perimeter');
  }
  k.perimeter(b, 18, 0.5);

  // Visual perimeter walls & barricades strictly outside the playable outline (render only).
  // Low river seawall along the north edge so players see out over the Perfume River & boats.
  k.aabb(px(176), 0, pz(62) - 0.5, px(220), 1.35, pz(62), 'stone', { collide: false });
  k.aabb(px(264), 0, pz(58) - 0.5, px(286), 1.35, pz(58), 'stone', { collide: false });
  k.aabb(px(286), 0, pz(38) - 0.5, px(318), 1.35, pz(38), 'stone', { collide: false });
  // Street-end rubble & masonry barricades closing the main boulevard and side streets.
  k.aabb(px(68) - 0.6, 0, pz(152), px(68), 3.4, pz(244), 'brickRuins', { collide: false });
  k.aabb(px(348), 0, pz(206), px(348) + 0.6, 3.2, pz(256), 'brickRuins', { collide: false });
  k.aabb(px(344), 0, pz(304), px(344) + 0.6, 3.2, pz(366), 'stone', { collide: false });
  k.aabb(px(90) - 0.6, 0, pz(276), px(90), 3.8, pz(446), 'plasterGrey', { collide: false });
  k.aabb(px(90), 0, pz(446), px(118), 3.4, pz(446) + 0.6, 'brickRuins', { collide: false });
  // South Spawn Plaza perimeter concrete wall with gate, barbed-wire top rail & PHẢI TRẢ NỢ MÁU mural.
  k.aabb(px(192), 0, pz(456), px(252), 3.2, pz(456) + 0.6, 'plasterOchre', { collide: false });
  k.aabb(px(252), 0, pz(456), px(276), 3.2, pz(456) + 0.6, 'corr', { collide: false });
  k.trim(px(276) - px(192), 0.14, 0.14, 'steel', (px(192) + px(276)) / 2, 3.42, pz(456) + 0.25);
  k.trim(0.42, 3.45, 0.72, 'concrete', px(252), 0, pz(456) + 0.3);
  k.wallDecal(6.2, 2.3, 'muralSouth', px(236), 0.55, pz(456) - 0.04, PI, { uv: 'raw', seg: 1 });
  k.aabb(px(318), 0, pz(38), px(318) + 0.6, 3.2, pz(102), 'stone', { collide: false });
}

// ---------------------------------------------------------------------------------------------
// Zone 1: North Riverfront & Team 0 (SOG) Spawn (A2/A3/A4/B1/B2/B3)
// ---------------------------------------------------------------------------------------------

function northZone(k: MapKit): void {
  // 1. North River House (A3): flush with north outline y=52, corrugated tin roof.
  pxRoom(k, 220, 52, 264, 88, L.eave1, 'plasterCream', {
    n: [win(px(234), 2.0, 1.6, 2.6), win(px(250), 2.0, 1.6, 2.6)],
    s: [door(px(242), 2.4)],
    w: [door(pz(74), 2.2)],
    e: [door(pz(74), 2.2)],
    inner: 'plasterGrey',
    roof: 'tin',
    floor: 'tileFloor',
  });
  interiorLamp(k, px(242), L.eave1, pz(70), 10);

  // 2. North-West Butcher Warehouse / Long Shed (A2): solid pitched corrugated gable roof, tiled counter & ceiling hooks.
  pxRoom(k, 118, 70, 176, 100, L.eave1, 'plasterOchre', {
    n: [],
    w: [],
    s: [door(px(136), 2.2), door(px(160), 2.2)],
    e: [door(pz(85), 2.2)],
    inner: 'plasterCream',
    gable: { ridge: 'x', rise: 1.5, mat: 'corr' },
    floor: 'tileFloor',
  });
  k.wall('z', pz(70) + T, pz(100) - T, px(148), 0, L.eave1, 0.25, 'plasterCream', [door(pz(85), 2.2)]);
  // Interior tiled butcher counter flush against the north wall + overhead tie-beams & hanging meat hooks.
  k.aabb(px(124), 0, pz(70) + T, px(142), 0.95, pz(70) + T + 1.0, 'tileFloor', { faceMats: { py: 'concrete' }, hide: ['ny'] });
  for (const bx of [px(133), px(162)]) {
    k.trim(0.18, 0.18, pz(100) - pz(70) - 2 * T, 'charredWood', bx, L.eave1 - 0.18, pz(85));
  }
  for (const hx of [px(128), px(136), px(160)]) {
    k.trim(0.05, 1.15, 0.05, 'steel', hx, 2.65, pz(81));
    k.trim(0.24, 0.05, 0.05, 'steel', hx, 2.62, pz(81));
  }
  interiorLamp(k, px(133), L.eave1, pz(85), 9);

  // 3. North-West Corner House (B1/B2): flush with west x=86 and north y=104.
  pxRoom(k, 86, 104, 126, 152, 4.0, 'plasterCream', {
    n: [],
    w: [],
    e: [door(pz(126), 2.2), win(pz(140), 1.8)],
    s: [door(px(106), 2.2)],
    inner: 'plasterGrey',
    roof: 'tin',
    floor: 'tileFloor',
  });

  // 4. B2 North Shack: small pass-through corrugated hut.
  pxRoom(k, 164, 112, 192, 130, 3.6, 'corr', {
    n: [door(px(178), 2.0)],
    s: [door(px(178), 2.0)],
    w: [door(pz(121), 1.8)],
    e: [door(pz(121), 1.8)],
    inner: 'planks',
    roof: 'tin',
    floor: 'planks',
  });

  // 5. B2 Corrugated Workshop (west of the Green Truck): solid pitched corrugated gable roof.
  pxRoom(k, 164, 140, 192, 188, 4.0, 'plasterGrey', {
    n: [door(px(178), 2.2)],
    s: [door(px(178), 2.2)],
    w: [door(pz(164), 2.2)],
    e: [door(pz(164), 2.2), win(pz(150), 1.8), win(pz(178), 1.8)],
    inner: 'plasterCream',
    gable: { ridge: 'z', rise: 1.3, mat: 'corr' },
    floor: 'tileFloor',
  });

  // 6. North-Central Elongated Ruin (A3/B3): battle-damaged concrete/plaster warehouse.
  pxRoom(k, 220, 98, 246, 148, 4.0, 'concrete', {
    n: [door(px(233), 2.2)],
    s: [door(px(233), 2.2)],
    w: [door(pz(122), 2.4)],
    e: [door(pz(122), 2.4)],
    inner: 'plasterGrey',
    roof: 'concreteDark',
    floor: 'tileFloor',
  });

  // 7. NE L-Shaped Ruin (A3/B3): bombed-out red-brick shell with jagged walls, charred rafters & partial collapsed tin roof.
  pxRoom(k, 256, 104, 294, 148, 3.3, 'brickRuins', {
    n: [door(px(275), 3.2)],
    s: [door(px(275), 3.0)],
    w: [door(pz(126), 2.6)],
    e: [door(pz(126), 2.6)],
    inner: 'brickRuins',
    roof: null,
    floor: 'rubble',
  });
  // Jagged scorched brick upper stubs, exposed charred roof rafters & partial collapsed corrugated corner.
  k.aabb(px(256), 3.3, pz(104), px(270), 4.35, pz(104) + T, 'brickRuins', { collide: false, hide: ['ny'] });
  k.aabb(px(282), 3.3, pz(104), px(294), 4.1, pz(104) + T, 'brickRuins', { collide: false, hide: ['ny'] });
  k.aabb(px(294) - T, 3.3, pz(132), px(294), 4.45, pz(148), 'brickRuins', { collide: false, hide: ['ny'] });
  k.aabb(px(256), 3.3, pz(134), px(256) + T, 4.2, pz(148), 'brickRuins', { collide: false, hide: ['ny'] });
  k.ramp(px(256), 3.25, pz(104), px(274), 3.95, pz(120), '-x', 'corr', { collide: false });
  for (const rz of [pz(114), pz(126), pz(138)]) {
    k.trim(px(294) - px(256) - 0.5, 0.16, 0.16, 'charredWood', px(275), 3.35, rz);
  }

  // Green Military Truck (B2/C2, iconic landmark in Bird's Eye View).
  const tx = px(204);
  const tz = pz(178);
  // Truck bed (solid canvas-topped cargo truck) + cab facing south.
  k.box(2.3, 1.9, 4.0, 'truckGreen', tx, 0.55, tz - 0.9, { collide: false });
  k.box(2.1, 1.5, 1.7, 'truckGreen', tx, 0.55, tz + 1.95, { collide: false });
  k.box(1.9, 0.65, 1.1, 'glass', tx, 1.4, tz + 1.8, { collide: false, hide: ['ny'], faceMats: { py: 'truckGreen' } });
  for (const s of [-1, 1]) {
    for (const wz of [tz - 2.1, tz - 0.6, tz + 1.9]) {
      k.cyl(0.45, 0.28, 8, 'rubber', tx + s * 1.1, 0.45, wz, { axis: 'x', collide: false });
    }
  }
  k.aabb(tx - 1.18, 0, tz - 2.95, tx + 1.18, 2.6, tz + 2.85, 'clip', { noRender: true, players: true, bullets: true, sight: true });
  // Roof clip so nobody mantles onto the truck bed.
  k.clip(tx - 1.18, 2.6, tz - 2.95, tx + 1.18, 6.0, tz + 2.85, 'roof');

  // Cover & props in north yards (all flush to walls or >= 2.2 m clear).
  sandbags(k, px(282), pz(82), px(294), pz(86), 1.0);
  crate(k, px(136), pz(132), 1.3);
  crate(k, px(136), pz(137), 1.0);
  crate(k, px(206), pz(96), 1.2);
  streetLamp(k, px(195), pz(140), 1, 0);
  streetLamp(k, px(286), pz(72), -1, 0);
}

// ---------------------------------------------------------------------------------------------
// Zone 2: North Boulevard Frontage — NW Shop, Mỹ Toàn 2F, B3 Checkered 2F, B4 Concrete
// ---------------------------------------------------------------------------------------------

function northFrontage(k: MapKit): void {
  // 8. NW Corner Shop (B1): single-storey ochre colonial shop with pitched roof & PHỞ BÒ sign.
  pxRoom(k, 78, 166, 114, 208, 4.2, 'plasterOchre', {
    n: [door(px(96), 2.2)],
    s: [door(px(96), 2.4), win(px(86), 1.8)],
    w: [door(pz(187), 2.0)],
    e: [door(pz(187), 2.0)],
    inner: 'plasterCream',
    gable: { ridge: 'z', rise: 1.4, mat: 'roofDark' },
    floor: 'tileFloor',
  });
  k.trim(3.4, 0.95, 0.14, 'wood', px(96), 3.1, pz(208) + 0.07);
  k.wallDecal(3.2, 0.85, 'signPho', px(96), 3.15, pz(208) + 0.16, 0, { uv: 'raw', seg: 1 });

  // 9. Mỹ Toàn Two-Storey House (B2): red MỸ TOÀN rooftop sign + ground-floor wall clock!
  const mx0 = px(124);
  const mz0 = pz(170);
  const mx1 = px(154);
  const mz1 = pz(208);
  room(k, mx0, mz0, mx1, mz1, L.eave2, 'plasterCream', {
    n: [door(px(142), 2.0), upDoor(px(142), 2.0)],
    s: [door(px(142), 2.2), win(px(130), 1.8), upWin(px(132), 2.2), upWin(px(146), 2.2)],
    w: [door(pz(190), 1.8), upWin(pz(188), 2.0)],
    e: [door(pz(190), 2.0), upWin(pz(188), 2.2)],
    inner: 'plasterGrey',
    roof: 'concrete',
    floor: 'tileFloor',
  });
  // Interior stairs along west inner wall: rise 3.4, run 5.2 (-z), width 1.8, clear top & bottom landings.
  const msx0 = mx0 + T;
  const msx1 = msx0 + 1.8;
  const msz0 = -17.5;
  const msz1 = -12.3;
  k.stairs(msx0, 0, msz0, msx1, L.upper, msz1, '-z', 'stairs', 14);
  // Upper floor slab (split cleanly around the stairwell).
  k.aabb(msx1, L.upper - 0.25, mz0 + T, mx1 - T, L.upper, mz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(msx0, L.upper - 0.25, mz0 + T, msx1, L.upper, msz0, 'planks', { faceMats: { ny: 'ceiling' } });
  // Teal balcony trim band & famous red MỸ TOÀN rooftop sign facing south over Main Boulevard!
  k.trim(mx1 - mx0 + 0.1, 0.35, 0.14, 'plasterTeal', (mx0 + mx1) / 2, L.upper - 0.1, mz1 + 0.07);
  k.box(5.6, 1.3, 0.22, 'steel', (mx0 + mx1) / 2, L.eave2 + 0.28, mz1 - 0.2, { collide: false });
  k.wallDecal(5.4, 1.2, 'signMyToan', (mx0 + mx1) / 2, L.eave2 + 0.32, mz1 - 0.06, 0, { uv: 'raw', seg: 1 });
  // Wall clock against the ground-floor staircase (BO1 Cracked trivia!).
  k.wallDecal(0.85, 0.85, 'clock', msx1 + 0.04, 1.75, msz1 - 1.2, PI / 2, { uv: 'raw', seg: 1 });
  interiorLamp(k, px(142), L.upper - 0.25, pz(188), 9);
  interiorLamp(k, px(142), L.eave2, pz(188), 9);

  // 10. B3 Checkered-Floor Two-Storey Ruin (acoustic drop-ceiling + ceiling fans + brick blast breach + blasted NE roof!).
  const bx0 = px(222);
  const bz0 = pz(158);
  const bx1 = px(280);
  const bz1 = pz(206);
  room(k, bx0, bz0, bx1, bz1, L.eave2, 'plasterOchre', {
    n: [door(px(238), 2.2), door(px(262), 2.2), upWin(px(236), 2.4)],
    s: [door(px(238), 2.4), door(px(264), 2.4), upWin(px(234), 2.6), upWin(px(252), 2.8), upWin(px(270), 2.6)],
    w: [door(pz(182), 2.4), upWin(pz(172), 2.4), upWin(pz(194), 2.4)],
    e: [door(pz(182), 2.2), upWin(pz(194), 2.2)],
    inner: 'plasterCream',
    roof: null,
    floor: 'checker',
  });
  // Partial solid roof with acoustic drop-ceiling over intact south gallery & NW corner; NE quadrant blasted open with exposed rafters!
  k.aabb(bx0 - 0.15, L.eave2, -15.6, bx1 + 0.15, L.eave2 + 0.28, bz1 + 0.15, 'concreteCracked', { faceMats: { ny: 'acousticCeiling' } });
  k.clip(bx0 - 0.15, L.eave2 + 0.28, -15.6, bx1 + 0.15, 14, bz1 + 0.15, 'roof');
  k.aabb(bx0 - 0.15, L.eave2, bz0 - 0.15, bx0 + 5.2, L.eave2 + 0.28, -15.6, 'concreteCracked', { faceMats: { ny: 'acousticCeiling' } });
  k.clip(bx0 - 0.15, L.eave2 + 0.28, bz0 - 0.15, bx0 + 5.2, 14, -15.6, 'roof');
  // Exposed charred roof rafters & jagged broken roof stubs across the blasted NE opening.
  for (const rz of [-21.6, -19.6, -17.6]) {
    k.trim(bx1 - (bx0 + 5.2) - 0.3, 0.18, 0.18, 'charredWood', (bx0 + 5.2 + bx1) / 2, L.eave2 + 0.06, rz);
  }
  k.aabb(bx1 - 3.6, L.eave2, bz0 - 0.15, bx1 + 0.15, L.eave2 + 0.25, bz0 + 2.4, 'concreteCracked', { collide: false });
  // Two hanging ceiling fans mounted under the 2F acoustic drop-ceiling.
  for (const fx of [px(234), px(262)]) {
    k.cyl(0.06, 0.38, 6, 'steel', fx, L.eave2 - 0.19, pz(196), { collide: false });
    k.trim(1.35, 0.04, 0.16, 'wood', fx, L.eave2 - 0.38, pz(196));
    k.trim(0.16, 0.04, 1.35, 'wood', fx, L.eave2 - 0.38, pz(196));
  }
  // Interior stairs along east inner wall rising +z to south sniper gallery.
  const bsx0 = bx1 - T - 1.8;
  const bsx1 = bx1 - T;
  const bsz0 = -20.6;
  const bsz1 = -15.2;
  k.stairs(bsx0, 0, bsz0, bsx1, L.upper, bsz1, '+z', 'stairs', 14);
  // L-shaped upper checkered-tile deck (south gallery + west sandbagged terrace; open drop into ground hall!).
  k.aabb(bx0 + T, L.upper - 0.25, bsz1, bx1 - T, L.upper, bz1 - T, 'checker', { faceMats: { ny: 'ceiling' } });
  k.aabb(bx0 + T, L.upper - 0.25, bz0 + T, bx0 + T + 4.8, L.upper, bsz1, 'checker', { faceMats: { ny: 'ceiling' } });
  // Dramatic brick blast breach hole blown through the 2F interior dividing wall (x = px(244), step_26_shot_2).
  const bwx = px(244);
  k.aabb(bwx - 0.18, L.upper, bsz1, bwx + 0.18, L.eave2, -14.25, 'plasterCream', { faceMats: { pz: 'brickRuins' } });
  k.aabb(bwx - 0.18, L.upper, -11.95, bwx + 0.18, L.eave2, bz1 - T, 'plasterCream', { faceMats: { nz: 'brickRuins' } });
  k.aabb(bwx - 0.18, L.upper + 2.45, -14.25, bwx + 0.18, L.eave2, -11.95, 'plasterCream', { faceMats: { ny: 'brickRuins' } });
  // Jagged exposed red-brick blast teeth framing the breach hole (render only around edges for clean passage).
  k.aabb(bwx - 0.2, L.upper, -14.25, bwx + 0.2, L.upper + 0.55, -13.95, 'brickRuins', { collide: false, hide: ['ny'] });
  k.aabb(bwx - 0.2, L.upper + 1.9, -14.25, bwx + 0.2, L.upper + 2.45, -13.85, 'brickRuins', { collide: false });
  k.aabb(bwx - 0.2, L.upper, -12.25, bwx + 0.2, L.upper + 0.65, -11.95, 'brickRuins', { collide: false, hide: ['ny'] });
  k.aabb(bwx - 0.2, L.upper + 1.85, -12.35, bwx + 0.2, L.upper + 2.45, -11.95, 'brickRuins', { collide: false });
  // Sandbagged 2F corner terrace & waist-high broken brick cover along open inner balcony edges.
  k.aabb(bx0 + T + 4.35, L.upper, -20.2, bx0 + T + 4.8, L.upper + 0.95, -16.0, 'sandbag', { hide: ['ny'] });
  k.aabb(bx0 + T + 4.8, L.upper, bsz1, bx0 + T + 8.8, L.upper + 1.0, bsz1 + 0.3, 'brickRuins', { hide: ['ny'] });
  // Green louvered colonial shutters flanking the 2F corner terrace windows.
  k.wallDecal(0.9, 1.5, 'shutter', bx0 + T + 0.04, L.upper + 0.85, pz(178), PI / 2, { uv: 'raw', seg: 1 });
  k.wallDecal(0.9, 1.5, 'shutter', bx0 + T + 0.04, L.upper + 0.85, pz(166), PI / 2, { uv: 'raw', seg: 1 });
  interiorLamp(k, px(250), L.upper - 0.25, pz(196), 10);
  interiorLamp(k, px(256), L.eave2, pz(196), 10);

  // 11. B4 NE Concrete Corner Building: flush with east outline x=348, weathered shutters & damaged parapet.
  pxRoom(k, 292, 158, 348, 206, 5.8, 'concrete', {
    n: [door(px(312), 2.4)],
    s: [door(px(308), 2.6), door(px(332), 2.6)],
    w: [door(pz(182), 2.4), win(pz(168), 2.2)],
    e: [],
    inner: 'concreteDark',
    roof: 'concreteCracked',
    floor: 'tileFloor',
  });
  k.aabb(px(292) - 0.15, 6.08, pz(206) - 0.25, px(348), 6.85, pz(206) + 0.15, 'concreteCracked', { collide: false, hide: ['ny'] });
  k.wallDecal(1.6, 1.4, 'shutter', px(320), 3.6, pz(206) + 0.04, 0, { uv: 'raw', seg: 1 });
  crate(k, px(320), pz(182), 1.3);
  interiorLamp(k, px(320), 5.8, pz(182), 11);
}

// ---------------------------------------------------------------------------------------------
// Zone 3: Main East-West Boulevard (C1..C4)
// ---------------------------------------------------------------------------------------------

function mainBoulevard(k: MapKit): void {
  // Wrecked cars at exact overhead locations (including the green-grey sedan outside East Monument Plaza!).
  car(k, px(102), pz(224), 'z', 'carRust');
  car(k, px(136), pz(232), 'z', 'carWhite');
  car(k, px(204), pz(224), 'x', 'carGrey');
  car(k, px(244), pz(222), 'x', 'carTeal');
  car(k, px(312), pz(236), 'x', 'carOliveGrey');

  // Sandbag nests & blast rubble cover along the boulevard crossings.
  sandbags(k, px(152), pz(238), px(164), pz(242), 1.0);
  sandbags(k, px(276), pz(236), px(288), pz(240), 1.0);
  crate(k, px(84), pz(236), 1.2);
  crate(k, px(334), pz(216), 1.2);

  // Hanging yellow-and-red South Vietnamese banners suspended over Main Boulevard & Monument Plaza approach.
  k.wallDecal(1.1, 2.5, 'flagSVN', px(288), 3.1, pz(244), 0.2, { uv: 'raw', seg: 1 });
  k.wallDecal(1.0, 2.3, 'flagSVN', px(166), 3.2, pz(216), 0, { uv: 'raw', seg: 1 });

  // Street lamps along the boulevard (north and south curbs).
  streetLamp(k, px(118), pz(212), 0, 1);
  streetLamp(k, px(190), pz(212), 0, 1);
  streetLamp(k, px(284), pz(212), 0, 1);
  streetLamp(k, px(336), pz(248), 0, -1, false);
  // Overhead powerlines across the boulevard (render only).
  for (const x of [px(118), px(190), px(284)]) k.trim(0.04, 0.04, 10.5, 'steel', x, 5.4, pz(230));
}

// ---------------------------------------------------------------------------------------------
// Zone 4: Iconic Cracked Center — Cinema, West Arch (C2), Cracked Archway (B), Center Hall (C3),
//         East Monument Plaza & Teal Corner Villa (C4)
// ---------------------------------------------------------------------------------------------

function crackedCenter(k: MapKit): void {
  // 12. Cinema Storefront / "RẠP HÁT" Arcade (C1): flush with west alcove x=78, y=246..276.
  pxRoom(k, 78, 246, 102, 276, 5.6, 'plasterCream', {
    n: [door(px(90), 2.4)],
    s: [door(px(90), 2.4)],
    w: [],
    e: [door(pz(261), 2.6)],
    inner: 'plasterGrey',
    roof: 'concrete',
    floor: 'tileFloor',
  });
  // Cinema projecting marquee canopy & iconic vertical red "RẠP HÁT" sign facing the bus street!
  k.trim(1.3, 0.35, 5.8, 'concrete', px(102) + 0.65, 3.25, pz(261), { faceMats: { ny: 'concreteDark' } });
  k.wallDecal(1.2, 3.8, 'signRapHat', px(102) + 0.03, 1.5, pz(268), PI / 2, { uv: 'raw', seg: 1 });
  interiorLamp(k, px(90), 5.6, pz(261), 9);

  // 13. C2 West Cracked Two-Storey Building (blown open on east side onto the Cracked Archway, covered arcade & TIỆM LAN sign!).
  const wx0 = px(128);
  const wz0 = pz(254);
  const wx1 = px(168);
  const wz1 = pz(304);
  room(k, wx0, wz0, wx1, wz1, L.eave2, 'plasterOchre', {
    n: [door(px(148), 2.2), win(px(136), 1.8), upWin(px(138), 2.4), upWin(px(156), 2.4)],
    s: [door(px(148), 2.2), upWin(px(152), 2.4)],
    w: [door(pz(278), 2.2), upWin(pz(268), 2.2)],
    e: [door(pz(278), 2.6), { a0: pz(262), a1: pz(294), y0: L.upper, y1: L.eave2 }],
    inner: 'plasterCream',
    roof: 'concreteCracked',
    floor: 'tileFloor',
  });
  // Street-facing "TIỆM LAN" Vietnamese shophouse sign & shaded arcade cornice facing Main Boulevard.
  k.trim(4.0, 0.95, 0.14, 'wood', px(148), 3.1, wz0 - 0.08);
  k.wallDecal(3.8, 0.85, 'signTiemLan', px(148), 3.15, wz0 - 0.17, PI, { uv: 'raw', seg: 1 });
  k.trim(0.85, 0.25, wz1 - wz0, 'concrete', wx0 - 0.42, 3.2, (wz0 + wz1) / 2);
  // Interior stairs along west wall rising -z to upper floor.
  const wsx0 = wx0 + T;
  const wsx1 = wsx0 + 1.8;
  const wsz0 = 6.8;
  const wsz1 = 12.2;
  k.stairs(wsx0, 0, wsz0, wsx1, L.upper, wsz1, '-z', 'stairs', 14);
  k.aabb(wsx1, L.upper - 0.25, wz0 + T, wx1 - T, L.upper, wz1 - T, 'concreteCracked', { faceMats: { ny: 'ceiling' } });
  k.aabb(wsx0, L.upper - 0.25, wz0 + T, wsx1, L.upper, wsz0, 'concreteCracked', { faceMats: { ny: 'ceiling' } });
  // Waist-high broken brick parapet along south half of blown-out east edge (north half open drop!).
  k.aabb(wx1 - T - 0.25, L.upper, pz(278), wx1 - T, L.upper + 1.0, pz(294), 'brickRuins', { hide: ['ny'] });
  interiorLamp(k, px(152), L.upper - 0.25, pz(278), 10);
  interiorLamp(k, px(152), L.eave2, pz(278), 10);

  // 14. THE CRACKED CENTRAL ARCHWAY & RUBBLE MOUND (C2/C3, x=168..220, y=254..304) — DOMINATION B!
  // Stepped walkable rubble mound in the south-central crater (each tier <= 0.38 m <= stepHeight 0.45 m!).
  const rx0 = px(176);
  const rz0 = pz(274);
  const rx1 = px(212);
  const rz1 = pz(302);
  k.aabb(rx0, 0, rz0, rx1, 0.38, rz1, 'rubble', { hide: ['ny'] });
  k.aabb(rx0 + 1.4, 0.38, rz0 + 1.2, rx1 - 1.4, 0.76, rz1 - 1.2, 'rubble', { hide: ['ny'] });
  k.aabb(rx0 + 2.8, 0.76, rz0 + 2.4, rx1 - 2.8, L.rubble, rz1 - 2.4, 'rubble', { hide: ['ny'] });
  // Iconic angled V-shaped concrete columns supporting the balustraded overpass bridge (step_58_shot_4!).
  for (const cx of [px(180), px(208)]) {
    const cz = pz(262);
    k.box(0.82, L.upper + 0.1, 0.82, 'clip', cx, 0, cz, { noRender: true, players: true, bullets: true, sight: true });
    k.box(0.9, 0.45, 0.9, 'concreteCracked', cx, 0, cz, { collide: false, hide: ['ny'] });
    for (const s of [-1, 1]) {
      k.box(0.42, 1.02, 0.56, 'concreteCracked', cx + s * 0.24, 0.45, cz, { collide: false });
      k.box(0.42, 1.02, 0.56, 'concreteCracked', cx + s * 0.5, 1.47, cz, { collide: false });
      k.box(0.42, 1.01, 0.56, 'concreteCracked', cx + s * 0.76, 2.49, cz, { collide: false });
    }
    // Concrete balustrade pier rising above the north bridge parapet.
    k.box(0.68, 1.28, 0.68, 'concreteCracked', cx, L.upper + 0.42, pz(259) + 0.24, { collide: false, hide: ['ny'] });
  }
  for (const cx of [px(180), px(208)]) {
    const cz = pz(286);
    k.box(0.85, L.upper + 0.1, 0.85, 'concreteCracked', cx, 0, cz);
    for (const s of [-1, 1]) {
      k.box(0.42, 0.95, 0.56, 'concreteCracked', cx + s * 0.44, 1.6, cz, { collide: false });
      k.box(0.42, 0.95, 0.56, 'concreteCracked', cx + s * 0.72, 2.55, cz, { collide: false });
    }
    // Jagged broken upper column stubs rising above the broken south slab.
    k.box(0.75, 2.1, 0.75, 'concreteCracked', cx, L.upper + 0.42, cz, { collide: false, hide: ['ny'] });
  }
  // Broken overhead concrete archway bridge slab spanning C2 -> C3 (render + bullet cover; clip keeps players off).
  k.aabb(px(174), L.upper + 0.1, pz(259), px(214), L.upper + 0.42, pz(266), 'concreteCracked');
  k.aabb(px(174), L.upper + 0.1, pz(282), px(214), L.upper + 0.42, pz(290), 'concreteCracked');
  k.aabb(px(184), L.upper + 0.1, pz(266), px(204), L.upper + 0.42, pz(282), 'concreteCracked');
  // Balustraded concrete overpass bridge parapets along the north and south bridge edges (step_58_shot_4!).
  k.aabb(px(174), L.upper + 0.42, pz(259), px(214), L.upper + 1.32, pz(259) + 0.28, 'balustrade', { collide: false, hide: ['ny'] });
  k.aabb(px(174), L.upper + 0.42, pz(290) - 0.28, px(214), L.upper + 1.32, pz(290), 'balustrade', { collide: false, hide: ['ny'] });
  k.clip(px(174), L.upper + 0.42, pz(259), px(214), 14, pz(290), 'roof');
  // Arched wrought-iron gate standing ajar beside the west archway entrance (step_58_shot_4!).
  k.trim(0.08, 2.6, 0.08, 'steel', px(173), 0, pz(259));
  k.wallDecal(1.65, 2.6, 'ironGate', px(175.6), 0, pz(257.5), 0.52, { uv: 'raw', seg: 1 });
  // Flipped wrecked sedan at the south foot of the rubble mound (from Bare Load Screen!).
  k.box(3.4, 0.9, 1.65, 'carGrey', px(194), 0.38, pz(298), { collide: false, hide: ['ny'] });
  k.aabb(px(194) - 1.7, 0.38, pz(298) - 0.85, px(194) + 1.7, 1.32, pz(298) + 0.85, 'clip', { noRender: true, players: true, bullets: true, sight: true });
  // Smoldering fire glow inside the cracked archway crater.
  k.glow(px(194), 2.1, pz(274), [1.0, 0.55, 0.22], 2.8, 'fire');
  k.light(px(194), 2.4, pz(274), [1.6, 0.85, 0.35], 14, 'fire');

  // 15. C3 East-Central Two-Storey Hall ("Center Hall") with exterior east staircase, 2F sandbags & shutters!
  const cx0 = px(220);
  const cz0 = pz(252);
  const cx1 = px(276);
  const cz1 = pz(306);
  room(k, cx0, cz0, cx1, cz1, L.eave2, 'plasterOchre', {
    n: [door(px(236), 2.2), door(px(260), 2.2), upWin(px(236), 2.6), upWin(px(260), 2.6)],
    s: [door(px(248), 2.4), win(px(232), 2.0), upWin(px(236), 2.4), upWin(px(260), 2.4)],
    w: [door(pz(278), 2.6), upDoor(pz(274), 2.6), upWin(pz(292), 2.2)],
    e: [door(pz(278), 2.2), upDoor(pz(265), 2.2), upWin(pz(292), 2.2)],
    inner: 'plasterCream',
    roof: 'concrete',
    floor: 'tileFloor',
  });
  // Full 2nd-storey checkered-tile floor inside C3 + sandbag cover barrier & fluorescent lamps (step_48_shot_2!).
  k.aabb(cx0 + T, L.upper - 0.25, cz0 + T, cx1 - T, L.upper, cz1 - T, 'checker', { faceMats: { ny: 'ceiling' } });
  k.aabb(px(244), L.upper, pz(272), px(256), L.upper + 0.95, pz(275), 'sandbag', { hide: ['ny'] });
  k.trim(1.6, 0.1, 0.22, 'lamp', px(248), L.eave2 - 0.14, pz(278));
  k.wallDecal(1.1, 1.5, 'shutter', cx0 + T + 0.04, L.upper + 0.85, pz(262), PI / 2, { uv: 'raw', seg: 1 });
  // Ground-floor interior divider with wide arch.
  k.wall('z', cz0 + T, cz1 - T, px(248), 0, L.upper - 0.25, 0.28, 'plasterCream', [door(pz(270), 2.8), door(pz(294), 2.4)]);
  // Iconic EXTERIOR EAST STAIRCASE (visible in Bird's Eye View!) climbing -z up to landing at z = pz(260..272).
  const esx0 = cx1;
  const esx1 = cx1 + 2.0;
  const esz0 = pz(272); // 6.50
  const esz1 = esz0 + 5.4; // 11.90
  k.stairs(esx0, 0, esz0, esx1, L.upper, esz1, '-z', 'stairs', 14);
  k.aabb(esx0, L.upper - 0.25, pz(259), esx1, L.upper, esz0, 'concrete', { faceMats: { ny: 'concreteDark' } });
  // Support posts under the exterior landing (flush to landing edges, open walk-through underneath!).
  k.box(0.24, L.upper - 0.25, 0.24, 'steel', esx1 - 0.14, 0, pz(259) + 0.14);
  k.box(0.24, L.upper - 0.25, 0.24, 'steel', esx1 - 0.14, 0, esz0 - 0.14);
  // Low protective parapet on north end of exterior landing.
  k.aabb(esx0, L.upper, pz(259), esx1, L.upper + 0.95, pz(259) + 0.22, 'concrete', { hide: ['ny'] });
  interiorLamp(k, px(234), L.upper - 0.25, pz(278), 10);
  interiorLamp(k, px(262), L.upper - 0.25, pz(278), 10);
  interiorLamp(k, px(248), L.eave2, pz(278), 11);

  // 16. East Monument Plaza (stepped stone terrace y = 0.48 m + balustrades + obelisk, step_24_shot_4!) & Teal Corner Villa (C4).
  const tx0 = px(320);
  const tz0 = pz(256);
  const tx1 = px(348);
  const tz1 = pz(304);
  // Two-step stone terrace (0 -> 0.24 -> 0.48 m, flush to Teal Villa west wall, wide low curbs on all sides).
  k.aabb(px(287), 0, pz(254), tx0, 0.24, pz(298), 'stone', { faceMats: { py: 'flags' }, hide: ['ny'] });
  const ux0 = px(290); // 21.32
  const ux1 = px(317); // 28.34
  const uz0 = pz(258); // 2.86
  const uz1 = pz(294); // 12.22
  k.aabb(ux0, 0.24, uz0, ux1, 0.48, uz1, 'stone', { faceMats: { py: 'flags' }, hide: ['ny'] });
  // Carved stone balustrade segments & corner piers flanking wide 2.46 m central openings on north & south terrace edges.
  for (const [za, zb] of [[uz0, uz0 + 0.36], [uz1 - 0.36, uz1]] as const) {
    k.aabb(ux0, 0.48, za, ux0 + 0.34, 1.48, zb, 'stone', { hide: ['ny'] });
    k.aabb(ux0 + 0.34, 0.48, za, ux0 + 1.94, 1.35, zb, 'balustrade', { hide: ['ny'] });
    k.aabb(ux0 + 1.94, 0.48, za, ux0 + 2.28, 1.48, zb, 'stone', { hide: ['ny'] });
    k.aabb(ux1 - 2.28, 0.48, za, ux1 - 1.94, 1.48, zb, 'stone', { hide: ['ny'] });
    k.aabb(ux1 - 1.94, 0.48, za, ux1 - 0.34, 1.35, zb, 'balustrade', { hide: ['ny'] });
    k.aabb(ux1 - 0.34, 0.48, za, ux1, 1.48, zb, 'stone', { hide: ['ny'] });
  }
  // Stone Obelisk Monument resting cleanly on the raised upper terrace (y = 0.48 m).
  const mnx = px(303);
  const mnz = pz(273);
  k.box(2.5, 0.44, 2.5, 'stone', mnx, 0.48, mnz, { hide: ['ny'] });
  k.box(1.75, 0.66, 1.75, 'stone', mnx, 0.92, mnz, { hide: ['ny'] });
  k.box(1.12, 1.52, 1.12, 'concrete', mnx, 1.58, mnz, { hide: ['ny'] });
  k.box(0.82, 1.05, 0.82, 'concrete', mnx, 3.1, mnz, { collide: false, hide: ['ny'] });
  k.box(1.05, 0.25, 1.05, 'stone', mnx, 4.15, mnz, { collide: false, hide: ['ny'] });
  streetLamp(k, px(292), pz(250), 1, 0);

  // Teal Corner Villa (C4): flush with east outline x=348, scalloped parapet roof, antennas & corner 2F wrought-iron balconies!
  room(k, tx0, tz0, tx1, tz1, L.eave2, 'plasterTeal', {
    n: [door(px(332), 2.2), upWin(px(332), 2.4)],
    s: [door(px(332), 2.2), upWin(px(332), 2.2)],
    w: [door(pz(278), 2.4, 0, 2.7), win(pz(265), 1.8), upDoor(pz(268), 2.0), upWin(pz(288), 2.4)],
    e: [],
    inner: 'plasterCream',
    roof: 'concrete',
    floor: 'tileFloor',
  });
  // Horizontal colonial stringcourse molding between 1F and 2F + dark shuttered 2F windows.
  k.trim(0.16, 0.28, tz1 - tz0 + 0.12, 'plasterCream', tx0 - 0.06, L.upper - 0.14, (tz0 + tz1) / 2);
  k.trim(tx1 - tx0 + 0.12, 0.28, 0.16, 'plasterCream', (tx0 + tx1) / 2, L.upper - 0.14, tz0 - 0.06);
  k.wallDecal(0.85, 1.55, 'shutter', tx0 - 0.03, L.upper + 0.82, pz(296), -PI / 2, { uv: 'raw', seg: 1 });
  k.wallDecal(0.85, 1.55, 'shutter', px(326), L.upper + 0.82, tz0 - 0.03, PI, { uv: 'raw', seg: 1 });
  // Walkable west 2F wrought-iron balcony facing the Obelisk + decorative NW corner balcony (step_24_shot_4!).
  k.aabb(tx0 - 1.08, L.upper - 0.22, pz(263), tx0, L.upper, pz(273), 'concrete', { faceMats: { ny: 'concreteDark' } });
  k.trim(0.08, 0.88, pz(273) - pz(263), 'steel', tx0 - 1.04, L.upper, pz(268));
  k.trim(1.08, 0.88, 0.08, 'steel', tx0 - 0.54, L.upper, pz(263) + 0.04);
  k.trim(1.08, 0.88, 0.08, 'steel', tx0 - 0.54, L.upper, pz(273) - 0.04);
  k.trim(px(337) - px(324), 0.22, 0.92, 'concrete', px(330.5), L.upper - 0.22, tz0 - 0.46);
  k.trim(px(337) - px(324), 0.86, 0.08, 'steel', px(330.5), L.upper, tz0 - 0.88);
  // Signature ornate scalloped parapet roof along west & north facades + rooftop TV/radio antennas (step_24_shot_4!).
  const pyBase = L.eave2 + 0.28;
  for (let i = 0; i < 4; i++) {
    const za = tz0 + i * 3.1;
    k.aabb(tx0 - 0.22, pyBase, za, tx0 + 0.18, pyBase + 1.12, za + 0.52, 'plasterCream', { collide: false, hide: ['ny'] });
    k.aabb(tx0 - 0.18, pyBase, za + 0.52, tx0 + 0.16, pyBase + 0.52, za + 3.1, 'plasterCream', { collide: false, hide: ['ny'] });
    k.aabb(tx0 - 0.2, pyBase + 0.52, za + 1.15, tx0 + 0.18, pyBase + 0.96, za + 2.45, 'plasterCream', { collide: false, hide: ['ny'] });
  }
  k.aabb(tx0 - 0.22, pyBase, tz1 - 0.45, tx0 + 0.18, pyBase + 1.12, tz1 + 0.15, 'plasterCream', { collide: false, hide: ['ny'] });
  for (let i = 0; i < 2; i++) {
    const xa = tx0 + 0.18 + i * 3.55;
    k.aabb(xa, pyBase, tz0 - 0.18, xa + 3.05, pyBase + 0.52, tz0 + 0.16, 'plasterCream', { collide: false, hide: ['ny'] });
    k.aabb(xa + 0.85, pyBase + 0.52, tz0 - 0.2, xa + 2.2, pyBase + 0.98, tz0 + 0.18, 'plasterCream', { collide: false, hide: ['ny'] });
    k.aabb(xa + 3.05, pyBase, tz0 - 0.22, xa + 3.55, pyBase + 1.12, tz0 + 0.18, 'plasterCream', { collide: false, hide: ['ny'] });
  }
  // Rooftop wire antennas.
  k.trim(0.06, 2.4, 0.06, 'steel', px(328), pyBase, pz(268));
  k.trim(1.4, 0.05, 0.05, 'steel', px(328), pyBase + 1.9, pz(268));
  k.trim(0.06, 2.1, 0.06, 'steel', px(336), pyBase, pz(284));
  k.trim(0.05, 0.05, 1.3, 'steel', px(336), pyBase + 1.65, pz(284));
  // Interior staircase along east inner wall rising -z.
  const tsx0 = tx1 - T - 1.8;
  const tsx1 = tx1 - T;
  const tsz0 = 6.8;
  const tsz1 = 12.2;
  k.stairs(tsx0, 0, tsz0, tsx1, L.upper, tsz1, '-z', 'stairs', 14);
  k.aabb(tx0 + T, L.upper - 0.25, tz0 + T, tsx0, L.upper, tz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(tsx0, L.upper - 0.25, tz0 + T, tsx1, L.upper, tsz0, 'planks', { faceMats: { ny: 'ceiling' } });
  interiorLamp(k, px(330), L.upper - 0.25, pz(278), 9);
  interiorLamp(k, px(330), L.eave2, pz(278), 9);
}

// ---------------------------------------------------------------------------------------------
// Zone 5: Wrecked City Bus, Burnt Ruins, Terracotta Manor, SE Courtyard & South Spawn (D1..E3)
// ---------------------------------------------------------------------------------------------

function southZone(k: MapKit): void {
  // 17. THE WRECKED CITY BUS (D2: x=136..172, y=316..326 — iconic loading-screen & overview landmark!).
  const bx0 = px(136);
  const bx1 = px(172);
  const bz0 = pz(316);
  const bz1 = pz(326);
  const bcx = (bx0 + bx1) / 2;
  const bcz = (bz0 + bz1) / 2;
  const bLen = bx1 - bx0;
  const bWid = bz1 - bz0;
  // Lower cream body, olive waist band, upper window cabin, tires.
  k.box(bLen, 0.95, bWid, 'busCream', bcx, 0.35, bcz, { collide: false });
  k.box(bLen - 0.08, 1.05, bWid - 0.08, 'glass', bcx, 1.3, bcz, { collide: false, hide: ['ny'], faceMats: { py: 'busCream' } });
  k.trim(bLen + 0.04, 0.32, bWid + 0.04, 'busOlive', bcx, 1.02, bcz);
  k.trim(bLen + 0.1, 0.16, bWid + 0.1, 'busOlive', bcx, 2.35, bcz);
  for (const wx of [bx0 + 1.6, bx1 - 2.0]) {
    for (const s of [-1, 1]) k.cyl(0.46, 0.28, 10, 'rubber', wx, 0.46, bcz + s * (bWid / 2 - 0.02), { axis: 'z', collide: false });
  }
  k.aabb(bx0, 0, bz0, bx1, 2.55, bz1, 'clip', { noRender: true, players: true, bullets: true, sight: true });
  k.clip(bx0, 2.55, bz0, bx1, 6.0, bz1, 'roof');
  // Concrete blast barrier & street lamp at the bus's west nose (exact Bare Load Screen framing!).
  k.aabb(bx0 - 2.6, 0, bz0 + 0.3, bx0 - 1.9, 1.05, bz1 - 0.3, 'concreteCracked', { hide: ['ny'] });
  streetLamp(k, px(124), pz(318), 0, 1);

  // 18. D2 Burnt-Out Red-Brick Ruins (jagged scorched walls, charred rafters, partial collapsed sheeting & smoldering fire!).
  pxRoom(k, 118, 340, 176, 376, 3.4, 'brickRuins', {
    n: [door(px(148), 3.4)],
    s: [door(px(148), 3.4)],
    w: [door(pz(358), 2.8)],
    e: [door(pz(358), 2.8)],
    inner: 'brickRuins',
    roof: null,
    floor: 'rubble',
  });
  // Jagged scorched brick upper wall heights along all four sides (render only above 3.4 m).
  k.aabb(px(118), 3.4, pz(340), px(136), 4.7, pz(340) + T, 'brickRuins', { collide: false, hide: ['ny'] });
  k.aabb(px(158), 3.4, pz(340), px(176), 4.35, pz(340) + T, 'brickRuins', { collide: false, hide: ['ny'] });
  k.aabb(px(118), 3.4, pz(376) - T, px(134), 4.45, pz(376), 'brickRuins', { collide: false, hide: ['ny'] });
  k.aabb(px(160), 3.4, pz(376) - T, px(176), 4.85, pz(376), 'brickRuins', { collide: false, hide: ['ny'] });
  k.aabb(px(118), 3.4, pz(340) + T, px(118) + T, 4.5, pz(352), 'brickRuins', { collide: false, hide: ['ny'] });
  k.aabb(px(176) - T, 3.4, pz(364), px(176), 4.6, pz(376) - T, 'brickRuins', { collide: false, hide: ['ny'] });
  // Exposed charred wooden roof rafters & partial collapsed corrugated sheeting at opposite corners.
  for (const rx of [px(128), px(142), px(158), px(168)]) {
    k.trim(0.18, 0.18, pz(376) - pz(340) - 0.6, 'charredWood', rx, 3.44, pz(358));
  }
  k.ramp(px(118), 3.3, pz(340), px(138), 4.2, pz(354), '-x', 'corr', { collide: false });
  k.ramp(px(158), 3.3, pz(362), px(176), 4.3, pz(376), '+x', 'corr', { collide: false });
  // Wrecked teal sedan inside/beside the burnt courtyard (visible in Bird's Eye View!).
  car(k, px(134), pz(358), 'x', 'carTeal');
  // Smoldering ember pile & warm orange fire glow inside Burnt Ruins.
  k.trim(1.4, 0.25, 1.1, 'charredWood', px(160), 0.02, pz(358));
  k.trim(0.75, 0.14, 0.65, 'fireGlow', px(160), 0.24, pz(358));
  k.glow(px(160), 0.95, pz(358), [1.0, 0.48, 0.18], 2.4, 'fire');
  k.light(px(160), 1.5, pz(358), [1.55, 0.74, 0.28], 12, 'fire');

  // South Brick Shop flush with south outline y=420 (solid pitched roof).
  pxRoom(k, 128, 386, 164, 420, L.eave1, 'brickRuins', {
    n: [door(px(146), 2.2)],
    s: [],
    w: [door(pz(403), 2.2)],
    e: [door(pz(403), 2.2)],
    inner: 'plasterGrey',
    gable: { ridge: 'x', rise: 1.3, mat: 'roofDark' },
    floor: 'tileFloor',
  });
  // Wrecked car & sandbags on Cinema/SW Street (D1/E1).
  car(k, px(104), pz(366), 'z', 'carGrey');
  sandbags(k, px(96), pz(414), px(110), pz(418), 1.0);
  streetLamp(k, px(94), pz(338), 1, 0);

  // 19. D3 3-STOREY TERRACOTTA MANOR (step_48_shot_3: heavy upper cornice/parapet, full-width 2F balustraded balcony, arched 1F portico & clay-tile west wing!).
  // West Wing (N-S): [192, 336, 232, 404]
  const lx0 = px(192);
  const lz0 = pz(336);
  const lx1 = px(232);
  const lz1 = pz(404);
  // East Wing (E-W): [232, 372, 268, 404] — 3-storey weathered ochre facade (8.4 m) with solid parapet roof & heavy cornice!
  const ex0 = lx1;
  const ez0 = pz(372);
  const ex1 = px(268);
  const ez1 = lz1;
  const manorH3 = 8.4;

  // West Wing walls: East wall stops cleanly at ez0 so it never overlaps the East Wing seam!
  room(k, lx0, lz0, lx1, lz1, L.eave2, 'plasterOchre', {
    n: [door(px(212), 2.4), win(px(200), 1.8), upWin(px(202), 2.4), upWin(px(220), 2.4)],
    s: [door(px(212), 2.4), upDoor(px(212), 2.2)],
    w: [door(pz(354), 2.2), door(pz(388), 2.2), upWin(pz(354), 2.4), upWin(pz(386), 2.4)],
    e: null,
    inner: 'plasterCream',
    gable: { ridge: 'z', rise: 1.8, mat: 'roofTile' },
    floor: 'tileFloor',
  });
  // West Wing partial East wall (from lz0 + T down to ez0).
  k.wall('z', lz0 + T, ez0, lx1 - T / 2, 0, L.eave2, T, 'plasterOchre', [door(pz(354), 2.2), upWin(pz(354), 2.4)], { faceMats: { nx: 'plasterCream' } });

  // East Wing 3-storey parapet block (w = null below 6.6 m to open seamlessly into West Wing!).
  room(k, ex0, ez0, ex1, ez1, manorH3, 'plasterOchre', {
    n: [door(px(250), 2.2), upDoor(px(250), 2.0)],
    s: [door(px(250), 2.4), upDoor(px(250), 2.2)],
    w: null,
    e: [door(pz(388), 2.2), upWin(pz(388), 2.4)],
    inner: 'plasterCream',
    roof: 'concrete',
    floor: 'tileFloor',
  });
  // Close the 3rd-storey west attic seam above West Wing eaves (6.6..8.4 m) & cap East Wing 2F room ceiling at 6.6 m.
  k.wall('z', ez0 + T, ez1 - T, ex0 + T / 2, L.eave2, manorH3 - L.eave2, T, 'plasterOchre');
  k.aabb(ex0, L.eave2, ez0 + T, ex1 - T, L.eave2 + 0.25, ez1 - T, 'ceiling', { hide: ['py'] });
  // Heavy overhanging 3-storey concrete cornice & parapet along the Manor south/east rooflines (step_48_shot_3!).
  k.aabb(ex0 - 0.2, manorH3 + 0.28, ez0 - 0.25, ex1 + 0.25, manorH3 + 0.72, ez1 + 0.25, 'concrete', { collide: false, hide: ['ny'] });
  // Full-width 2F balustraded concrete balcony spanning the entire south facade (x = lx0..ex1, z = lz1..lz1 + 1.4)!
  k.aabb(lx0, L.upper - 0.25, lz1, ex1, L.upper, lz1 + 1.4, 'concrete', { faceMats: { ny: 'concreteDark' } });
  k.aabb(lx0, L.upper, lz1 + 1.14, ex1, L.upper + 0.92, lz1 + 1.4, 'balustrade', { hide: ['ny'] });
  k.aabb(lx0, L.upper, lz1, lx0 + 0.26, L.upper + 0.92, lz1 + 1.14, 'balustrade', { hide: ['ny'] });
  k.aabb(ex1 - 0.26, L.upper, lz1, ex1, L.upper + 0.92, lz1 + 1.14, 'balustrade', { hide: ['ny'] });
  // Shaded arched 1F portico columns & arch header spandrel beneath the 2F balcony (step_48_shot_3!).
  for (const pxCol of [lx0 + 0.22, 0.8, 6.24, 10.9, ex1 - 0.22]) {
    k.box(0.42, L.upper - 0.25, 0.36, 'concrete', pxCol, 0, lz1 + 1.22, { hide: ['ny'] });
  }
  k.aabb(lx0, 2.65, lz1 + 1.04, ex1, L.upper - 0.25, lz1 + 1.4, 'plasterOchre', { faceMats: { ny: 'concreteDark' } });
  // Shuttered 2F & 3F colonial window decals across the Manor south facade.
  for (const sx of [px(200), px(224), px(240), px(260)]) {
    k.wallDecal(1.15, 1.55, 'shutter', sx, L.upper + 0.9, lz1 + 0.04, 0, { uv: 'raw', seg: 1 });
  }
  for (const sx of [px(240), px(250), px(260)]) {
    k.wallDecal(1.15, 1.35, 'shutter', sx, 6.65, ez1 + 0.04, 0, { uv: 'raw', seg: 1 });
  }
  // Interior staircase in the exact overhead position: x=3.8..5.8, rising -z from z=35.0 to z=29.6!
  const lsx0 = 3.8;
  const lsx1 = 5.8;
  const lsz0 = 29.6;
  const lsz1 = 35.0;
  k.stairs(lsx0, 0, lsz0, lsx1, L.upper, lsz1, '-z', 'stairs', 14);
  // L-shaped upper floor slabs (zero overlap with stairs or walls!).
  k.aabb(lx0 + T, L.upper - 0.25, lz0 + T, lx1 - T, L.upper, lsz0, 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(lx0 + T, L.upper - 0.25, lsz0, lsx0, L.upper, lz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  k.aabb(lsx0, L.upper - 0.25, lsz1, lx1 - T, L.upper, lz1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  // Seamless bridge strip across the wing seam & East Wing upper floor.
  k.aabb(lx1 - T, L.upper - 0.25, ez0 + T, ex1 - T, L.upper, ez1 - T, 'planks', { faceMats: { ny: 'ceiling' } });
  interiorLamp(k, px(210), L.upper - 0.25, pz(360), 10);
  interiorLamp(k, px(250), L.upper - 0.25, pz(388), 9);
  interiorLamp(k, px(210), L.eave2, pz(360), 10);
  interiorLamp(k, px(250), L.eave2, pz(388), 9);

  // 20. D3/D4 SE Courtyard House (dark terracotta tile gable roof).
  pxRoom(k, 244, 324, 294, 360, L.eave1, 'plasterCream', {
    n: [door(px(269), 2.4)],
    s: [door(px(269), 2.4)],
    w: [door(pz(342), 2.2)],
    e: [door(pz(342), 2.2)],
    inner: 'plasterGrey',
    gable: { ridge: 'x', rise: 1.4, mat: 'roofDark' },
    floor: 'tileFloor',
  });
  interiorLamp(k, px(269), L.eave1, pz(342), 9);

  // 21. D4 East Courtyard Shack (solid east wall bounds the walkable dirt-and-rubble hillside rise!).
  pxRoom(k, 306, 330, 326, 356, 3.6, 'plasterGrey', {
    n: [door(px(316), 2.0)],
    s: [door(px(316), 2.0)],
    w: [door(pz(343), 2.0)],
    e: [],
    inner: 'planks',
    roof: 'tin',
    floor: 'planks',
  });

  // Walkable sloped dirt-and-rubble rise (y = 0 -> 0.85 m) on the East/SE flank beside the sandbag barricade (step_24_shot_5!).
  k.ramp(px(326), 0, pz(330), px(344), 0.85, 24.08, '+z', 'rubble', { hide: ['ny'] });
  k.aabb(px(326), 0, 24.08, px(344), 0.85, 25.84, 'rubble', { hide: ['ny'] });
  k.ramp(px(326), 0, 25.84, px(344), 0.85, pz(356), '-z', 'rubble', { hide: ['ny'] });
  // Sandbag & barbed-wire barricade at the north foot of the dirt rise (leaves wide 2.08 m pass on east!).
  sandbags(k, px(327), pz(324), px(336), pz(327), 0.95);
  k.trim(px(336) - px(327), 0.06, 0.06, 'steel', px(331.5), 1.18, pz(325.5));
  // Distant smoldering glow just outside the east perimeter beside the hillside rise.
  k.glow(px(347), 1.4, pz(343), [1.0, 0.5, 0.2], 2.2, 'fire');

  // 22. E3 South Spawn Buildings (flush with south & east outline!).
  // White-roofed SE Spawn Shed [256, 416, 292, 448].
  pxRoom(k, 256, 416, 292, 448, L.eave1, 'plasterCream', {
    n: [door(px(274), 2.4)],
    s: [],
    w: [door(pz(432), 2.4)],
    e: [],
    inner: 'plasterGrey',
    roof: 'concrete',
    floor: 'tileFloor',
  });
  // SW Spawn Shed [192, 434, 224, 456].
  pxRoom(k, 192, 434, 224, 456, 3.6, 'plasterOchre', {
    n: [door(px(208), 2.2)],
    s: [],
    w: [],
    e: [door(pz(445), 2.2)],
    inner: 'plasterGrey',
    roof: 'tin',
    floor: 'planks',
  });

  // Yellow metal dumpster at South Spawn Plaza (step_24_shot_8!).
  k.box(2.2, 1.25, 1.35, 'dumpsterYellow', px(228), 0, pz(436), { hide: ['ny'] });
  k.trim(2.28, 0.14, 1.42, 'concreteDark', px(228), 1.25, pz(436));

  // South street & spawn plaza cover + lamps (all >= 2.2 m clear).
  sandbags(k, px(224), pz(316), px(236), pz(320), 1.0);
  crate(k, px(236), pz(426), 1.2);
  crate(k, px(284), pz(390), 1.2);
  streetLamp(k, px(244), pz(422), 0, 1);
  streetLamp(k, px(332), pz(314), -1, 0);
}

// ---------------------------------------------------------------------------------------------
// Out-of-bounds Huế Cityscape Backdrop & Perfume River Boats (render only)
// ---------------------------------------------------------------------------------------------

function backdrop(k: MapKit): void {
  // Wooden Perfume River jetty (visible top-left of gridded_map.png!) and two Asian sampan boats behind SOG spawn!
  k.aabb(px(124), -0.35, -72, px(132), -0.1, pz(64), 'planks', { collide: false });
  for (const [bx, bz] of [[px(188), pz(34)], [px(210), pz(30)]] as const) {
    k.box(5.6, 0.55, 1.6, 'wood', bx, -0.45, bz, { collide: false });
    k.box(2.2, 0.85, 1.4, 'planks', bx + 0.4, 0.1, bz, { collide: false, hide: ['ny'] });
  }

  // Ruined colonial Huế city blocks surrounding the West, East, and South sides.
  const blocks: [number, number, number, number, number, string, string][] = [
    // West city blocks
    [-58, -42, -40, -14, 9.5, 'plasterGrey', 'roofDark'],
    [-58, -10, -40, 22, 10.5, 'plasterOchre', 'roofTile'],
    [-56, 26, -34, 58, 9.0, 'plasterCream', 'roofDark'],
    // East city blocks (including the SE building carrying the blue TÂM PHƯƠNG sign!)
    [40, -34, 58, -10, 8.5, 'brickRuins', 'roofTile'],
    [40, -4, 60, 26, 10.0, 'plasterCream', 'roofDark'],
    [34, 30, 56, 56, 11.0, 'plasterOchre', 'roofTile'],
    // South city blocks
    [-30, 58, -4, 76, 9.5, 'plasterOchre', 'roofTile'],
    [2, 58, 30, 76, 10.5, 'plasterGrey', 'roofDark'],
  ];
  for (const [x0, z0, x1, z1, h, wallMat, roofMat] of blocks) {
    k.aabb(x0, 0, z0, x1, h, z1, wallMat, { collide: false });
    const zc = (z0 + z1) / 2;
    k.ramp(x0 - 0.3, h, z0 - 0.3, x1 + 0.3, h + 2.4, zc, '+z', roofMat, { collide: false });
    k.ramp(x0 - 0.3, h, zc, x1 + 0.3, h + 2.4, z1 + 0.3, '-z', roofMat, { collide: false });
  }
  // Famous blue "TÂM PHƯƠNG" rooftop sign on the SE backdrop building (Full Metal Jacket / BO1 easter egg!).
  k.box(7.2, 1.5, 0.25, 'steel', 45, 11.2, 30.6, { collide: false });
  k.wallDecal(7.0, 1.4, 'signTamPhuong', 45, 11.25, 30.42, PI, { uv: 'raw', seg: 1 });

  // Tropical Huế trees around the outer edges & across the river.
  for (const [x, z, h, r] of [
    [-42, -28, 10, 3.2],
    [-44, 10, 11, 3.5],
    [-38, 44, 9, 3.0],
    [42, -46, 11, 3.6],
    [44, 14, 10, 3.2],
    [38, 42, 9.5, 3.0],
    [-16, 60, 10, 3.4],
    [24, 62, 11, 3.5],
    [-20, -68, 12, 4.0],
    [18, -70, 11, 3.8],
  ] as const) {
    tree(k, x, z, h, r);
  }

  // Distant ruined Huế skyline ring around the horizon.
  k.backdropRing('skyline', 125, 14, 58, 22, -2, 0.2);
}

// ---------------------------------------------------------------------------------------------
// Spawns, objectives, time presets, buildCracked()
// ---------------------------------------------------------------------------------------------

const P = (id: string, x: number, y: number, z: number, radius: number, team?: 0 | 1): ObjectivePoint =>
  team === undefined ? { id, x, y, z, radius } : { id, x, y, z, radius, team };

export function buildCracked(): MapData {
  const k = new MapKit();
  ground(k);
  outline(k);
  northZone(k);
  northFrontage(k);
  mainBoulevard(k);
  crackedCenter(k);
  southZone(k);
  backdrop(k);

  // ---- Team 0 (MACV-SOG, North Riverfront: z ~ -52 .. -36) ----
  const t0Px: P2[] = [
    [296, 48], [308, 56], [296, 68], [308, 82], [276, 68],
    [208, 74], [192, 74], [192, 92], [204, 86], [148, 112],
  ];
  const team0: SpawnPoint[] = t0Px.map(([ox, oy]) => {
    const x = px(ox);
    const z = pz(oy);
    return { x, y: 0, z, yaw: yawTo(x, z, px(200), pz(240)) };
  });

  // ---- Team 1 (NVA, South Plaza & SW Alley: z ~ +38 .. +52) ----
  const t1Px: P2[] = [
    [240, 444], [250, 434], [234, 414], [210, 416], [198, 418],
    [182, 436], [104, 436], [104, 404], [282, 404], [298, 394],
  ];
  const team1: SpawnPoint[] = t1Px.map(([ox, oy]) => {
    const x = px(ox);
    const z = pz(oy);
    return { x, y: 0, z, yaw: yawTo(x, z, px(200), pz(240)) };
  });

  // ---- FFA spawns (18 points across ground and upper floors) ----
  const ffa: SpawnPoint[] = [
    { x: px(302), y: 0, z: pz(56), yaw: PI },
    { x: px(200), y: 0, z: pz(76), yaw: PI },
    { x: px(146), y: 0, z: pz(124), yaw: -PI / 2 },
    { x: px(102), y: 0, z: pz(160), yaw: PI },
    { x: px(208), y: 0, z: pz(138), yaw: PI },
    { x: px(274), y: 0, z: pz(126), yaw: PI },
    { x: px(332), y: 0, z: pz(228), yaw: PI / 2 },
    { x: px(84), y: 0, z: pz(222), yaw: -PI / 2 },
    { x: px(194), y: 0, z: pz(262), yaw: 0 },
    { x: px(304), y: 0.48, z: pz(286), yaw: 0 },
    { x: px(104), y: 0, z: pz(306), yaw: -PI / 2 },
    { x: px(184), y: 0, z: pz(360), yaw: 0 },
    { x: px(335), y: 0.85, z: pz(343), yaw: 0 },
    { x: px(244), y: 0, z: pz(438), yaw: 0 },
    // Upper-floor FFA spawns across iconic vantage rooms:
    { x: px(142), y: L.upper, z: pz(194), yaw: PI },
    { x: px(252), y: L.upper, z: pz(196), yaw: PI },
    { x: px(152), y: L.upper, z: pz(272), yaw: -PI / 2 },
    { x: px(210), y: L.upper, z: pz(348), yaw: 0 },
  ];

  // ---- S&D mode spawns (8 attackers North, 8 defenders South) ----
  const attackers: SpawnPoint[] = t0Px.slice(0, 8).map(([ox, oy]) => {
    const x = px(ox);
    const z = pz(oy);
    return { x, y: 0, z, yaw: yawTo(x, z, px(200), pz(260)) };
  });
  const defenders: SpawnPoint[] = t1Px.slice(0, 8).map(([ox, oy]) => {
    const x = px(ox);
    const z = pz(oy);
    return { x, y: 0, z, yaw: yawTo(x, z, px(200), pz(260)) };
  });

  // ---- Objectives ----
  // Domination: A on North-Central Green Truck avenue, B in the Cracked Center Archway, C in South courtyard.
  const dom: ObjectivePoint[] = [
    P('A', px(208), 0, pz(136), 3),
    P('B', px(194), 0, pz(264), 3),
    P('C', px(184), 0, pz(380), 3),
  ];
  // S&D: A on raised East Monument Plaza terrace (C4), B at Wrecked Bus Street (D2); defenders (team 1) hold South.
  const sd: ObjectivePoint[] = [
    P('A', px(303), 0.48, pz(262), 1.6, 1),
    P('B', px(138), 0, pz(310), 1.6, 1),
  ];
  // Headquarters: 8 authentic Cracked combat zones.
  const hq: ObjectivePoint[] = [
    P('hq1', px(194), 0, pz(264), 3.2), // Cracked Central Archway
    P('hq2', px(262), 0, pz(232), 3.2), // Main Boulevard East
    P('hq3', px(304), 0.48, pz(286), 3.0), // East Monument Plaza Terrace
    P('hq4', px(146), 0, pz(132), 3.0), // NW Courtyard
    P('hq5', px(208), 0, pz(140), 3.0), // Green Truck Street
    P('hq6', px(148), 0, pz(310), 3.0), // Wrecked Bus Street
    P('hq7', px(244), 0, pz(414), 3.2), // South Manor Courtyard
    P('hq8', px(150), 0, pz(358), 3.0), // Burnt Ruins
  ];

  // ---- Hotspots (18 landmarks across ground & upper floors) ----
  const hotspots: Vec3[] = [
    { x: px(208), y: 0, z: pz(136) },
    { x: px(194), y: 0, z: pz(264) },
    { x: px(184), y: 0, z: pz(380) },
    { x: px(303), y: 0.48, z: pz(262) },
    { x: px(138), y: 0, z: pz(310) },
    { x: px(146), y: 0, z: pz(132) },
    { x: px(274), y: 0, z: pz(126) },
    { x: px(176), y: 0, z: pz(232) },
    { x: px(266), y: 0, z: pz(232) },
    { x: px(104), y: 0, z: pz(296) },
    { x: px(150), y: 0, z: pz(358) },
    { x: px(269), y: 0, z: pz(342) },
    { x: px(194), y: L.rubble, z: pz(288) },
    { x: px(142), y: L.upper, z: pz(194) },
    { x: px(252), y: L.upper, z: pz(196) },
    { x: px(152), y: L.upper, z: pz(272) },
    { x: px(248), y: L.upper, z: pz(278) },
    { x: px(210), y: L.upper, z: pz(348) },
  ];

  return {
    id: 'cracked',
    name: 'Cracked',
    bounds: CRACKED_BOUNDS,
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
        id: 'haze',
        name: 'Haze',
        clock: '14:30',
        sky: 'ck_skyHaze',
        unlit: [0.88, 0.86, 0.8],
        skyRot: 0,
        sunDir: unitVec(0.45, 0.72, -0.52),
        sun: [0.95, 0.88, 0.76],
        amb: [0.46, 0.46, 0.44],
        fog: [0.58, 0.58, 0.52],
        fogNear: 28,
        fogFar: 125,
        lights: { street: 0.4, fire: 1, interior: 0.85 },
        glow: 0.9,
      },
      {
        id: 'sunset',
        name: 'Sunset',
        clock: '17:50',
        sky: 'ck_skySunset',
        unlit: [0.92, 0.72, 0.56],
        skyRot: 0.35,
        sunDir: unitVec(0.68, 0.34, -0.64),
        sun: [1.15, 0.68, 0.42],
        amb: [0.38, 0.32, 0.32],
        fog: [0.54, 0.36, 0.28],
        fogNear: 24,
        fogFar: 112,
        lights: { street: 1, fire: 1, interior: 1 },
        glow: 1,
      },
    ],
    defaultTime: 'haze',
    hotspots,
  };
}
