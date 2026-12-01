/**
 * Texture recipes for Lockgate (`lk_*` ids, see src/shared/maps/lockgate.ts): red dockside brick,
 * cobbles, canal stone and mud, rusted plate, the painted warehouse sign, a town skyline card and
 * two skies. Photos: Poly Haven CC0 (assets/textures).
 */
import { blotch, grain, stencilText, streaks } from '../developer';
import { registerTexture } from '../textures';

registerTexture('lk_brick', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#8c3c2c', 0.12);
    blotch(g, R, w, h, 8, '#5a2418', 0.35, 1, 4);
    g.fillStyle = '#bdb2a0';
    for (let y = 0; y < h; y += 4) {
      g.fillRect(0, y, w, 1);
      for (let x = (y / 4) % 2 ? 0 : 4; x < w; x += 8) g.fillRect(x, y, 1, 4);
    }
    streaks(g, R, w, 0, 4, 18, 0.2, '30,20,16');
  },
});

registerTexture('lk_cobble', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#6a6660', 0.12);
    g.fillStyle = 'rgba(20,20,20,.55)';
    for (let y = 0; y < h; y += 5) {
      g.fillRect(0, y, w, 1);
      for (let x = (y / 5) % 2 ? 2 : 5; x < w; x += 6) g.fillRect(x, y, 1, 5);
    }
  },
  photos: ['cobblestone_floor_04'],
  photo: (c) => c.fromPhoto('cobblestone_floor_04', { filter: 'saturate(.6) brightness(.95)' }),
});

registerTexture('lk_stone', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#8e8a80', 0.08);
    g.fillStyle = 'rgba(40,38,34,.5)';
    for (let y = 0; y < h; y += 8) {
      g.fillRect(0, y, w, 1);
      for (let x = (y / 8) % 2 ? 0 : 8; x < w; x += 16) g.fillRect(x, y, 1, 8);
    }
    blotch(g, R, w, h, 6, '#5a6450', 0.25, 2, 6);
  },
  photos: ['stone_wall'],
  photo: (c) => c.fromPhoto('stone_wall', { filter: 'saturate(.5) brightness(1.05)' }),
});

registerTexture('lk_mud', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#4a4234', 0.1);
    blotch(g, R, w, h, 12, '#2e2a22', 0.45, 2, 7);
    blotch(g, R, w, h, 6, '#5a6448', 0.3, 2, 5);
  },
  photos: ['dirt'],
  photo: (c) => c.fromPhoto('dirt', { filter: 'brightness(.6) saturate(.7) contrast(1.1)' }),
});

registerTexture('lk_rust', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#7a4a2c', 0.12);
    blotch(g, R, w, h, 10, '#4a2a18', 0.4, 2, 6);
  },
  photos: ['rusty_metal'],
  photo: (c) => c.fromPhoto('rusty_metal', { filter: 'brightness(.95)' }),
});

/** The painted board over the warehouse loading doors. */
registerTexture('lk_sign', {
  w: 256,
  h: 32,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#22302a', 0.06);
    g.fillStyle = '#d8c89a';
    g.fillRect(3, 3, w - 6, 1);
    g.fillRect(3, h - 4, w - 6, 1);
    g.textAlign = 'center';
    stencilText(g, ['LOCK 7  BONDED STORES'], w / 2, h / 2 + 6, [17], '#e8dcb4');
  },
  photo: 'none',
});

/** Town roofline beyond the walls: an alpha-cut card of terraces, chimneys and a church spire. */
registerTexture('lk_skyline', {
  w: 256,
  h: 64,
  wrap: false,
  posterize: false,
  draw(g, w, h, R) {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#4a4650';
    let x = 0;
    while (x < w) {
      const bw = R.rr(14, 36) | 0;
      const edge = Math.min(1, Math.min(x, w - x) / (w * 0.15));
      const bh = (R.rr(14, 34) | 0) * edge;
      g.fillRect(x, h - bh, bw, bh);
      // Pitched roof and a chimney or two.
      g.beginPath();
      g.moveTo(x, h - bh);
      g.lineTo(x + bw / 2, h - bh - 6 * edge);
      g.lineTo(x + bw, h - bh);
      g.fill();
      if (R.rr(0, 1) > 0.4) g.fillRect(x + R.rr(2, bw - 4), h - bh - 9 * edge, 3, 9 * edge);
      x += bw;
    }
    // A spire.
    g.fillRect(150, h - 44, 8, 44);
    g.beginPath();
    g.moveTo(149, h - 44);
    g.lineTo(154, h - 62);
    g.lineTo(159, h - 44);
    g.fill();
    // Lit windows.
    g.fillStyle = 'rgba(230,200,120,.55)';
    for (let i = 0; i < 40; i++) g.fillRect(R.rr(0, w) | 0, R.rr(h * 0.55, h - 3) | 0, 2, 2);
  },
});

registerTexture('lk_skyOvercast', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [[0, '#7c8490'], [0.35, '#a4aab2'], [0.49, '#c4c6c8'], [0.53, '#9a9a96'], [1, '#6e6c66']] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    // Low rolls of cloud.
    for (let i = 0; i < 60; i++) {
      const x = R.rr(0, 256);
      const y = R.rr(8, 60);
      const w = R.rr(20, 70);
      g.fillStyle = `rgba(${R.rr(0, 1) > 0.5 ? '90,96,108' : '210,212,216'},${R.rr(0.15, 0.4)})`;
      for (const ox of [0, -256]) g.fillRect(x + ox, y, w, R.rr(2, 6));
    }
  },
  photo: 'sky',
});

registerTexture('lk_skyNight', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [[0, '#05060c'], [0.4, '#121828'], [0.49, '#3a3040'], [0.52, '#20202a'], [1, '#0a0a10']] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(230,235,255,${R.rr(0.2, 0.7)})`;
      g.fillRect(R.rr(0, 256) | 0, R.rr(0, 54) | 0, 1, 1);
    }
    // Sodium glow of the town on the horizon, a hazy moon.
    g.fillStyle = 'rgba(200,120,60,.18)';
    g.fillRect(0, 56, 256, 8);
    g.fillStyle = 'rgba(200,210,240,.2)';
    g.beginPath();
    g.arc(190, 26, 10, 0, 7);
    g.fill();
    g.fillStyle = '#dfe4f0';
    g.beginPath();
    g.arc(190, 26, 4, 0, 7);
    g.fill();
  },
  photo: 'sky',
});
