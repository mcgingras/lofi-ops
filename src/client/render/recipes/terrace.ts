/**
 * Texture recipes for Terrace (`tr_*` ids, see src/shared/maps/terrace.ts): limewash, warm stone
 * for the retaining walls, paving, terracotta roof tiles, blue shutters, the sea, an islands card
 * and two skies. Photos: Poly Haven CC0 (assets/textures).
 */
import { blotch, grain } from '../developer';
import { registerTexture } from '../textures';

registerTexture('tr_white', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#f4f0e6', 0.05);
    blotch(g, R, w, h, 6, '#d8d0bc', 0.25, 2, 6);
  },
  photos: ['painted_plaster_wall'],
  photo: (c) => c.fromPhoto('painted_plaster_wall', { filter: 'grayscale(1) brightness(1.35) contrast(.9)' }),
});

registerTexture('tr_stone', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#b09a7a', 0.1);
    g.fillStyle = 'rgba(60,48,36,.5)';
    for (let y = 0; y < h; y += 6) {
      g.fillRect(0, y, w, 1);
      for (let x = ((y / 6) % 2) * 5; x < w; x += 10) g.fillRect(x, y, 1, 6);
    }
    blotch(g, R, w, h, 6, '#8a7458', 0.3, 2, 5);
  },
  photos: ['stone_wall'],
  photo: (c) => c.fromPhoto('stone_wall', { filter: 'sepia(.45) saturate(1.1) brightness(1.15)' }),
});

registerTexture('tr_paving', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#c8b898', 0.08);
    g.fillStyle = 'rgba(80,66,50,.45)';
    for (let y = 0; y < h; y += 8) {
      g.fillRect(0, y, w, 1);
      for (let x = ((y / 8) % 2) * 6; x < w; x += 12) g.fillRect(x, y, 1, 8);
    }
  },
  photos: ['cobblestone_floor_04'],
  photo: (c) => c.fromPhoto('cobblestone_floor_04', { filter: 'sepia(.5) brightness(1.25) saturate(.9)' }),
});

registerTexture('tr_roof', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#b85a36', 0.1);
    g.fillStyle = 'rgba(70,24,10,.55)';
    for (let y = 0; y < h; y += 5) g.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h);
  },
  photos: ['clay_roof_tiles'],
  photo: (c) => c.fromPhoto('clay_roof_tiles', { filter: 'saturate(1.1) brightness(1.05)' }),
});

/** A louvred blue shutter (one leaf). */
registerTexture('tr_shutter', {
  w: 16,
  h: 32,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#2f6aa8', 0.06);
    g.fillStyle = 'rgba(10,30,60,.55)';
    for (let y = 3; y < h - 2; y += 3) g.fillRect(2, y, w - 4, 1);
    g.fillRect(0, 0, w, 1);
    g.fillRect(0, h - 1, w, 1);
    g.fillRect(0, 0, 1, h);
    g.fillRect(w - 1, 0, 1, h);
  },
  photo: 'small',
});

registerTexture('tr_sea', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#2a6a90', 0.05);
    g.fillStyle = 'rgba(200,230,245,.3)';
    for (let i = 0; i < 40; i++) g.fillRect(R.rr(0, w) | 0, R.rr(0, h) | 0, R.rr(3, 9) | 0, 1);
  },
  photo: 'small',
});

/** Low hazy islands on the horizon: an alpha-cut card for the backdrop ring. */
registerTexture('tr_islands', {
  w: 256,
  h: 32,
  wrap: false,
  posterize: false,
  draw(g, w, h, R) {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#7a8a90';
    for (let i = 0; i < 3; i++) {
      const cx = R.rr(40, w - 40);
      const rw = R.rr(20, 50);
      const rh = R.rr(8, h - 4);
      g.beginPath();
      g.moveTo(cx - rw, h);
      g.quadraticCurveTo(cx - rw * 0.3, h - rh, cx, h - rh);
      g.quadraticCurveTo(cx + rw * 0.4, h - rh, cx + rw, h);
      g.fill();
    }
  },
});

registerTexture('tr_skyNoon', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [[0, '#1e5ca8'], [0.3, '#4a8ed0'], [0.47, '#a8d0ec'], [0.5, '#d4e6f0'], [0.53, '#5a90b0'], [1, '#2a5a7a']] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 14; i++) {
      const x = R.rr(0, 256);
      const y = R.rr(20, 56);
      const w = R.rr(12, 34);
      for (const ox of [0, -256]) {
        g.fillStyle = `rgba(255,255,255,${R.rr(0.25, 0.5)})`;
        g.fillRect(x + ox, y, w, R.rr(2, 4));
      }
    }
    g.fillStyle = 'rgba(255,250,230,.5)';
    g.beginPath();
    g.arc(150, 14, 9, 0, 7);
    g.fill();
    g.fillStyle = '#fffcec';
    g.beginPath();
    g.arc(150, 14, 4, 0, 7);
    g.fill();
  },
  photo: 'sky',
});

registerTexture('tr_skyGolden', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [[0, '#2a3a6a'], [0.28, '#7a6a90'], [0.42, '#e89a6a'], [0.49, '#ffd08a'], [0.52, '#c88a60'], [1, '#3a3a50']] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = 'rgba(255,220,150,.45)';
    g.beginPath();
    g.arc(40, 54, 13, 0, 7);
    g.fill();
    g.fillStyle = '#ffe8b0';
    g.beginPath();
    g.arc(40, 54, 6, 0, 7);
    g.fill();
    for (let i = 0; i < 18; i++) {
      g.fillStyle = `rgba(${R.rr(0, 1) > 0.5 ? '150,90,110' : '255,190,140'},${R.rr(0.3, 0.6)})`;
      const x = R.rr(0, 256);
      const y = R.rr(28, 56);
      g.fillRect(x, y, R.rr(20, 60), 2);
      g.fillRect(x - 256, y, 50, 2);
    }
  },
  photo: 'sky',
});
