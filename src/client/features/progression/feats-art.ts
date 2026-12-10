/**
 * Pixel art for feat rewards (shared/defs/feats.ts), all procedural and original, in the emblem
 * style (flat colours, ink outline, no assets):
 *
 *   charmPixels(id)      16x16 trinket with a ring on top (the pivot it hangs from)
 *   mysteryPixels()      16x16 "?" silhouette for unearned feats
 *   cardPixels(id)       48x12 calling-card banner ('?' banner for unknown / unearned)
 *   counterPixels(n)     24x9 kill-counter plate: five amber digits over ghost 8s
 *
 * Every function returns a flat colour grid (`PixelMap`, null = transparent) so the HUD, the menus
 * (`pixelMapCanvas`) and the 3D quads (canvas textures) all draw the same pixels.
 */

export interface PixelMap {
  w: number;
  h: number;
  px: (string | null)[];
}

const INK = '#0a0a0a';
const RING = '#c8ccd4';

// ---------------------------------------------------------------------------------------------
// Charms: 16x16 ASCII sprites, a palette per charm ('.' transparent).
// ---------------------------------------------------------------------------------------------

const RING_ROWS = ['.......ss.......', '......s..s......', '.......ss.......'];

const CHARM_ART: Record<string, { rows: string[]; pal: Record<string, string> }> = {
  toy_car: {
    // A little toy car, charred black with embers still glowing in the paint.
    rows: [
      ...RING_ROWS,
      '.......s........',
      '.....kkkkkk.....',
      '....kdlkkldk....',
      '...kddlkkldddk..',
      '.kkddddddddddok.',
      'kgddoddddddddddk',
      'kdddddddoddddddk',
      'kkkwwkkkkkkwwkkk',
      '..kwwk....kwwk..',
      '...kk......kk...',
      '................',
      '................',
      '................',
    ],
    pal: { k: INK, d: '#3a3430', g: '#6a625a', l: '#8a9aa4', o: '#ff7a1a', w: '#1a1a1a', s: RING },
  },
  mortar_shell: {
    // A finned shell, olive drab with a yellow band and a brass fuse.
    rows: [
      ...RING_ROWS,
      '.......kk.......',
      '......kbbk......',
      '.....kbyybk.....',
      '.....kooook.....',
      '....koooOOok....',
      '....kooooOok....',
      '....koooOOok....',
      '....kyyyyyyk....',
      '....koooOOok....',
      '.....kooook.....',
      '....kOkOOkOk....',
      '...kOOk..kOOk...',
      '...kkk....kkk...',
    ],
    pal: { k: INK, o: '#6a7a3a', O: '#3e4a22', y: '#e8c040', b: '#c8a048', s: RING },
  },
  satellite: {
    // A tiny satellite: a silver body between two blue solar wings, an antenna below.
    rows: [
      ...RING_ROWS,
      '.......kk.......',
      '.......ky.......',
      'kkkkk.kkkk.kkkkk',
      'kpPpk.kggk.kpPpk',
      'kPpPkkkggkkkPpPk',
      'kpPpk.kGGk.kpPpk',
      'kPpPk.kggk.kPpPk',
      'kkkkk.kGGk.kkkkk',
      '......kkkk......',
      '.......kk.......',
      '.......y........',
      '................',
      '................',
    ],
    pal: { k: INK, p: '#3a64c8', P: '#8ab0ff', g: '#c8ccd4', G: '#727884', y: '#e8b830', s: RING },
  },
  lucky_coin: {
    // A gold coin stamped with a four-leaf clover.
    rows: [
      ...RING_ROWS,
      '.....kkkkkk.....',
      '...kkYYYYYYkk...',
      '..kYyyyyyyyydk..',
      '..kYyyggyggydk..',
      '.kYyyygggyyyydk.',
      '.kYyyyggggyyydk.',
      '.kYyyygggyyyydk.',
      '..kYyyggyggydk..',
      '..kYyyyygyyydk..',
      '...kkdddddddk...',
      '.....kkkkkk.....',
      '................',
      '................',
    ],
    pal: { k: INK, y: '#e8b830', Y: '#fff09a', d: '#8a6410', g: '#4f9a3c', s: RING },
  },
  moving_box: {
    // A taped cardboard moving box with a "this way up" arrow.
    rows: [
      ...RING_ROWS,
      '.......kk.......',
      '..kkkkkkkkkkkk..',
      '..kcccttcccCCk..',
      '..kcccttcccCCk..',
      '..kkkkkkkkkkkk..',
      '..kccattcccCCk..',
      '..kcaaatccccCk..',
      '..kccattcccCCk..',
      '..kcccttcccCCk..',
      '..kcccttcccCCk..',
      '..kCCCttCCCCCk..',
      '..kkkkkkkkkkkk..',
      '................',
    ],
    pal: { k: INK, c: '#c8965a', C: '#8a6034', t: '#e8dcb0', a: '#3a2a1a', s: RING },
  },
  pixel_heart: {
    // A chunky pixel heart with a shine.
    rows: [
      ...RING_ROWS,
      '..kkkk.kk.kkkk..',
      '.kRRrrk..krrrrk.',
      'kRRrrrrkkrrrrrdk',
      'kRrrrrrrrrrrrrdk',
      'krrrrrrrrrrrrrdk',
      '.krrrrrrrrrrrdk.',
      '..krrrrrrrrrdk..',
      '...krrrrrrrdk...',
      '....krrrrrdk....',
      '.....krrrdk.....',
      '......krdk......',
      '.......kk.......',
      '................',
    ],
    pal: { k: INK, r: '#d0342a', R: '#ff7a5a', d: '#701810', s: RING },
  },
  floor_tile: {
    // A cracked chequerboard floor tile.
    rows: [
      ...RING_ROWS,
      '.......kk.......',
      '..kkkkkkkkkkkk..',
      '..kwwbbwwbbwwk..',
      '..kwwbbwwbbwwk..',
      '..kbbwwbbwwbbk..',
      '..kbbwcbbwwbbk..',
      '..kwwbbcwbbwwk..',
      '..kwwbbwcbbwwk..',
      '..kbbwwbbcwbbk..',
      '..kbbwwbbwcbbk..',
      '..kwwbbwwbbwck..',
      '..kwwbbwwbbwwk..',
      '..kkkkkkkkkkkk..',
    ],
    pal: { k: INK, w: '#e6dcc4', b: '#2a2a34', c: '#7a7a8a', s: RING },
  },
  dog_tag: {
    // A stamped steel dog tag.
    rows: [
      ...RING_ROWS,
      '.......kk.......',
      '....kkkkkkkk....',
      '...kSSSShSSsk...',
      '...kSssssssgk...',
      '...kSllllllgk...',
      '...kSssssssgk...',
      '...kSlllllsgk...',
      '...kSssssssgk...',
      '...kSllllssgk...',
      '...kSssssssgk...',
      '...ksgggggggk...',
      '....kkkkkkkk....',
      '................',
    ],
    pal: { k: INK, s: RING, S: '#ffffff', g: '#727884', h: '#101014', l: '#4a4e56' },
  },
};

/** Charm ids with art (every charm in shared/defs/feats.ts). */
export const CHARM_ART_IDS = Object.keys(CHARM_ART);

function fromRows(rows: string[], pal: Record<string, string>): PixelMap {
  const h = rows.length;
  const w = rows[0]!.length;
  const px: (string | null)[] = [];
  for (const r of rows) for (let x = 0; x < w; x++) px.push(r[x] === '.' || r[x] === undefined ? null : (pal[r[x]!] ?? null));
  return { w, h, px };
}

/** Fill-only mask -> colour grid with a one-pixel ink outline around it. */
function outlined(rows: string[], fill: string): PixelMap {
  const m = fromRows(rows, { q: fill });
  const out = [...m.px];
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < m.w && y < m.h && !!m.px[y * m.w + x];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (!m.px[y * m.w + x] && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) out[y * m.w + x] = INK;
  return { ...m, px: out };
}

const charmCache = new Map<string, PixelMap>();

/** A charm's 16x16 art ("?" silhouette for an unknown id). */
export function charmPixels(id: string): PixelMap {
  const hit = charmCache.get(id);
  if (hit) return hit;
  const art = CHARM_ART[id];
  const m = art ? fromRows(art.rows, art.pal) : mysteryPixels();
  charmCache.set(id, m);
  return m;
}

let mystery: PixelMap | null = null;
/** 16x16 grey "?" on nothing: what an unearned feat shows. */
export function mysteryPixels(): PixelMap {
  mystery ??= outlined(
    [
      '................',
      '................',
      '.....qqqqqq.....',
      '....qqqqqqqq....',
      '....qqq..qqq....',
      '.........qqq....',
      '........qqq.....',
      '.......qqq......',
      '.......qqq......',
      '.......qqq......',
      '................',
      '.......qqq......',
      '.......qqq......',
      '................',
      '................',
      '................',
    ],
    '#5a5a6a',
  );
  return mystery;
}

// ---------------------------------------------------------------------------------------------
// Calling cards: 48x12 banners painted on a small raster.
// ---------------------------------------------------------------------------------------------

export const CARD_W = 48;
export const CARD_H = 12;

class Raster {
  readonly px: (string | null)[];
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.px = new Array<string | null>(w * h).fill(null);
  }
  set(x: number, y: number, c: string | null): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c;
  }
  rect(x: number, y: number, w: number, h: number, c: string | null): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c);
  }
  /** Stamp ASCII rows at (x, y): '.' leaves the pixel, any other char looks up `pal`. */
  stamp(x: number, y: number, rows: string[], pal: Record<string, string>): void {
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (r[i] !== '.' && pal[r[i]!]) this.set(x + i, y + j, pal[r[i]!]!);
    });
  }
  /** Ink frame with a lighter inner bevel on top. */
  frame(light: string, dark: string): void {
    this.rect(0, 0, this.w, 1, INK);
    this.rect(0, this.h - 1, this.w, 1, INK);
    this.rect(0, 0, 1, this.h, INK);
    this.rect(this.w - 1, 0, 1, this.h, INK);
    this.rect(1, 1, this.w - 2, 1, light);
    this.rect(1, this.h - 2, this.w - 2, 1, dark);
  }
  map(): PixelMap {
    return { w: this.w, h: this.h, px: [...this.px] };
  }
}

/** A deterministic 0..1 hash for pattern noise. */
const hash = (x: number, y: number, s = 0) => {
  let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

const CARD_ART: Record<string, (r: Raster) => void> = {
  // Untouchable: a midnight banner with a gold shield and a faint shimmer of diagonal light.
  untouchable(r) {
    r.rect(0, 0, CARD_W, CARD_H, '#14203e');
    for (let x = -12; x < CARD_W; x += 7) for (let y = 0; y < CARD_H; y++) r.set(x + y, y, '#1e2e58');
    r.stamp(4, 2, ['.kkkkk.', 'kyYYyyk', 'kyYyyyk', 'kyyyydk', '.kyydk.', '..kdk..', '...k...'], { k: INK, y: '#e8b830', Y: '#fff09a', d: '#8a6410' });
    for (const [x, y] of [[16, 3], [24, 7], [33, 4], [41, 8], [29, 2]] as const) r.set(x, y, '#fff09a');
    r.frame('#3a5aa0', '#0a1020');
  },
  // Scattershot: pellets fanning out of a muzzle flash on dark red.
  scattershot(r) {
    r.rect(0, 0, CARD_W, CARD_H, '#3a0e0c');
    r.stamp(2, 3, ['.yy.', 'yYYy', 'yYYy', '.yy.'], { y: '#ff9a2a', Y: '#fff09a' });
    for (let i = 0; i < 9; i++) {
      const a = -0.45 + (i / 8) * 0.9;
      for (let d = 7; d < 44; d += 5 + (i % 3)) r.set(6 + d, 5.5 + Math.sin(a) * d * 0.28, d > 36 ? '#ff7a5a' : '#e8c060');
    }
    r.frame('#7a1e18', '#1a0604');
  },
  // Clutch: one white figure in a spotlight facing three red marks.
  clutch(r) {
    r.rect(0, 0, CARD_W, CARD_H, '#0e0e12');
    for (let y = 1; y < CARD_H - 1; y++) for (let x = 6 - Math.floor(y / 2); x <= 12 + Math.floor(y / 2); x++) r.set(x, y, '#24242c');
    r.stamp(8, 2, ['.w.', 'www', '.w.', 'w.w', 'w.w'], { w: '#ece2ce' });
    for (const x of [30, 36, 42]) r.stamp(x, 3, ['.r.', 'rrr', '.r.', 'r.r'], { r: '#d0342a' });
    r.frame('#3a3a46', '#050506');
  },
  // Clean Sweep: green felt swept clean, four tally notches and a broom stroke.
  clean_sweep(r) {
    r.rect(0, 0, CARD_W, CARD_H, '#1e4a26');
    for (let x = 2; x < 30; x++) r.set(x, 6 + Math.round(Math.sin(x * 0.35) * 1.5), '#3a7a3c');
    for (let x = 4; x < 26; x += 2) r.set(x, 8 + Math.round(Math.sin(x * 0.3)), '#2e6a32');
    for (let i = 0; i < 4; i++) r.rect(32 + i * 3, 3, 1, 6, '#ece2ce');
    r.rect(31, 6, 11, 1, '#ffd84a');
    r.frame('#4a9a4c', '#0a2410');
  },
  // From the Grave: a tombstone under a violet night, a spark rising out of the soil.
  from_the_grave(r) {
    r.rect(0, 0, CARD_W, CARD_H, '#1c1030');
    for (let x = 0; x < CARD_W; x++) for (let y = 1; y < 6; y++) if (hash(x, y, 3) < 0.05) r.set(x, y, '#c89aff');
    r.rect(0, 9, CARD_W, 2, '#2e1e18');
    r.stamp(5, 2, ['.ggg.', 'ggGgg', 'gGGGg', 'ggGgg', 'ggggg', 'ggggg', 'ddddd'], { g: '#8a8f98', G: '#c4c8d0', d: '#4a4e56' });
    r.stamp(20, 3, ['..y..', '.yoy.', 'yoOoy', '.yoy.', '..y..'], { y: '#ff7a1a', o: '#ffd060', O: '#ffffff' });
    for (let y = 8; y < 10; y++) r.set(22, y, '#ffd060');
    r.frame('#4a2e7a', '#0a0612');
  },
  // Overkill: hazard stripes with three streak icons (a plane, a rotor, a dish).
  overkill(r) {
    for (let x = 0; x < CARD_W; x++) for (let y = 0; y < CARD_H; y++) r.set(x, y, Math.floor((x + y) / 3) % 2 ? '#1a1a1a' : '#c87a1a');
    r.rect(3, 2, 42, 8, '#1a1a1a');
    r.stamp(6, 3, ['...w...', 'wwwwwww', '..www..', '...w...', '..w.w..'], { w: '#ece2ce' });
    r.stamp(20, 3, ['wwwwwww', '...w...', '.wwwww.', '.wwwwww', '..w..w.'], { w: '#ece2ce' });
    r.stamp(34, 3, ['w...w..', '.w.w...', '..w....', '.www...', 'wwwww..'], { w: '#ece2ce' });
    r.frame('#e8a03a', '#3a2008');
  },
  // Merciless: thirty tally marks in six bundles on crimson.
  merciless(r) {
    r.rect(0, 0, CARD_W, CARD_H, '#5a0a10');
    for (let g = 0; g < 6; g++) {
      const x0 = 3 + g * 7;
      for (let i = 0; i < 4; i++) r.rect(x0 + i, 3, 1, 6, '#ece2ce');
      for (let i = 0; i < 6; i++) r.set(x0 - 1 + i, 8 - i, '#ff6a4a');
    }
    r.frame('#a01e24', '#1a0204');
  },
};

/** Card ids with art (every card in shared/defs/feats.ts). */
export const CARD_ART_IDS = Object.keys(CARD_ART);

const cardCache = new Map<string, PixelMap>();

/** A calling card's 48x12 banner; unknown ids (and unearned previews) get the "?" banner. */
export function cardPixels(id: string | null): PixelMap {
  const key = id && CARD_ART[id] ? id : '?';
  const hit = cardCache.get(key);
  if (hit) return hit;
  const r = new Raster(CARD_W, CARD_H);
  if (key === '?') {
    r.rect(0, 0, CARD_W, CARD_H, '#24242c');
    r.stamp(21, 2, ['.qqqq.', 'qq..qq', '...qq.', '..qq..', '......', '..qq..', '..qq..'], { q: '#5a5a6a' });
    r.frame('#3a3a46', '#101014');
  } else CARD_ART[key]!(r);
  const m = r.map();
  cardCache.set(key, m);
  return m;
}

// ---------------------------------------------------------------------------------------------
// Kill counter plate
// ---------------------------------------------------------------------------------------------

/** 3x5 digit glyphs. */
const DIGITS = ['###.#.#.#.#.###', '.#.##..#..#.###', '###..#####..###', '###..####..####', '#.##.####..#..#', '####..###..####', '####..####.####', '###..#.#..#..#.', '####.#####.####', '####.####..####'];

export const COUNTER_W = 24;
export const COUNTER_H = 9;
const COUNTER_DIGITS = 5;

/** The counter plate for a kill count (capped at 99999): lit digits, dim leading zeros, ghost 8s. */
export function counterPixels(value: number): PixelMap {
  const r = new Raster(COUNTER_W, COUNTER_H);
  r.rect(0, 0, COUNTER_W, COUNTER_H, '#0c0e0c');
  r.rect(0, 0, COUNTER_W, 1, '#3a3a36');
  r.rect(0, COUNTER_H - 1, COUNTER_W, 1, '#1a1a18');
  const n = Math.max(0, Math.min(99999, Math.floor(value)));
  const s = String(n).padStart(COUNTER_DIGITS, '0');
  const lead = COUNTER_DIGITS - String(n).length;
  for (let i = 0; i < COUNTER_DIGITS; i++) {
    const x0 = 2 + i * 4;
    const glyph = DIGITS[Number(s[i])]!;
    const ghost = DIGITS[8]!;
    for (let j = 0; j < 15; j++) {
      const x = x0 + (j % 3);
      const y = 2 + Math.floor(j / 3);
      if (glyph[j] === '#') r.set(x, y, i < lead ? '#5a4a1a' : '#ffd84a');
      else if (ghost[j] === '#') r.set(x, y, '#1e1c12');
    }
  }
  return r.map();
}

// ---------------------------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------------------------

/** Draw a pixel map at (x, y), `scale` screen pixels per map pixel. */
export function drawPixelMap(g: CanvasRenderingContext2D, m: PixelMap, x: number, y: number, scale: number): void {
  for (let j = 0; j < m.h; j++) {
    for (let i = 0; i < m.w; i++) {
      const c = m.px[j * m.w + i];
      if (!c) continue;
      g.fillStyle = c;
      g.fillRect(Math.round(x + i * scale), Math.round(y + j * scale), Math.ceil(scale), Math.ceil(scale));
    }
  }
}

/** A crisp canvas element of a pixel map (CSS-scaled, pixelated). */
export function pixelMapCanvas(m: PixelMap, cssWidth: number, label?: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = m.w;
  c.height = m.h;
  c.style.width = `${cssWidth}px`;
  c.style.height = `${Math.round((cssWidth * m.h) / m.w)}px`;
  c.style.imageRendering = 'pixelated';
  if (label) {
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', label);
  }
  const g = c.getContext('2d');
  if (g) drawPixelMap(g, m, 0, 0, 1);
  return c;
}
