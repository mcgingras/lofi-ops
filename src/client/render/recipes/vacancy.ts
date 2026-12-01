/**
 * Texture recipes for Vacancy (`vc_*` ids, see src/shared/maps/vacancy.ts): sun-faded stucco (tinted
 * per wall), pool tile, room number plates, the motel's pole sign and neon, the diner and trading
 * post boards, a mesa skyline card and two skies. Photos: Poly Haven CC0 (assets/textures).
 */
import { blotch, grain, stencilText, streaks } from '../developer';
import { registerTexture } from '../textures';

registerTexture('vc_stucco', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#ece6dc', 0.07);
    blotch(g, R, w, h, 8, '#c8bca8', 0.3, 2, 6);
    streaks(g, R, w, 0, 4, 14, 0.15, '120,100,80');
  },
  photos: ['painted_plaster_wall'],
  photo: (c) => c.fromPhoto('painted_plaster_wall', { filter: 'grayscale(1) brightness(1.2) contrast(1.15)' }),
});

registerTexture('vc_pooltile', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#6ab4c8', 0.06);
    g.fillStyle = 'rgba(230,245,250,.7)';
    for (let i = 0; i < w; i += 8) {
      g.fillRect(i, 0, 1, h);
      g.fillRect(0, i, w, 1);
    }
    // Dry leaves and grime.
    blotch(g, R, w, h, 6, '#7a6a48', 0.35, 1, 3);
  },
  photos: ['stone_tiles'],
  photo: (c) => c.fromPhoto('stone_tiles', { filter: 'grayscale(1) sepia(1) hue-rotate(150deg) saturate(2.2) brightness(1.25)' }),
});

/** Brass room-number plate over a motel door. */
registerTexture('vc_door', {
  w: 32,
  h: 16,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#2a3a38', 0.04);
    g.fillStyle = '#d8b860';
    g.fillRect(2, 2, w - 4, h - 4);
    g.fillStyle = '#2a2018';
    g.textAlign = 'center';
    g.font = 'bold 10px "Courier New",monospace';
    g.fillText(String(100 + ((R.rr(0, 1) * 20) | 0)), w / 2, h - 4);
  },
  photo: 'none',
});

/** The pole sign: a starburst over the motel name. */
registerTexture('vc_sign', {
  w: 128,
  h: 64,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#2a8a80', 0.05);
    g.fillStyle = '#f2e8cc';
    g.fillRect(3, 3, w - 6, 2);
    g.fillRect(3, h - 5, w - 6, 2);
    // Starburst.
    g.strokeStyle = '#ffd860';
    g.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(20, 20);
      g.lineTo(20 + Math.cos(t) * 13, 20 + Math.sin(t) * 13);
      g.stroke();
    }
    g.textAlign = 'center';
    stencilText(g, ['DESERT STAR', 'MOTEL'], 74, 26, [14, 18], '#fff2d0');
    g.fillStyle = '#f2e8cc';
    g.font = 'bold 8px "Courier New",monospace';
    g.fillText('POOL  TV  AIR COOLED', w / 2, h - 9);
  },
  photo: 'none',
});

registerTexture('vc_neon', {
  w: 64,
  h: 16,
  wrap: false,
  draw(g, w, h) {
    g.fillStyle = '#1a0a10';
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    g.font = 'bold 12px "Courier New",monospace';
    g.fillStyle = 'rgba(255,80,110,.45)';
    g.fillText('VACANCY', w / 2 + 1, h - 3);
    g.fillStyle = '#ff7a98';
    g.fillText('VACANCY', w / 2, h - 4);
  },
  photo: 'none',
});

registerTexture('vc_diner', {
  w: 128,
  h: 32,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#f2ead8', 0.04);
    g.fillStyle = '#c83a3a';
    g.fillRect(0, 0, w, 4);
    g.fillRect(0, h - 4, w, 4);
    g.textAlign = 'center';
    stencilText(g, ['EAT  ROUTE DINER'], w / 2, 21, [11], '#c83a3a');
  },
  photo: 'none',
});

registerTexture('vc_store', {
  w: 128,
  h: 32,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#e8c070', 0.06);
    g.fillStyle = '#5a3020';
    g.fillRect(0, 0, w, 3);
    g.fillRect(0, h - 3, w, 3);
    g.textAlign = 'center';
    stencilText(g, ['TRADING POST', 'GAS  ICE  ROCKS'], w / 2, 14, [12, 8], '#5a3020');
  },
  photo: 'none',
});

/** Flat-topped mesas and buttes: an alpha-cut card for the backdrop rings. */
registerTexture('vc_mesas', {
  w: 256,
  h: 64,
  wrap: false,
  posterize: false,
  draw(g, w, h, R) {
    g.clearRect(0, 0, w, h);
    const lg = g.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, '#b06a4a');
    lg.addColorStop(1, '#d8a078');
    g.fillStyle = lg;
    // A few broad mesas with sloped talus skirts and open desert between them.
    let x = R.rr(0, 20);
    while (x < w - 30) {
      const span = Math.min(R.rr(40, 90), w - x);
      const edge = Math.max(0.25, Math.min(1, Math.min(x, w - x - span) / (w * 0.12) + 0.25));
      const top = h - R.rr(12, 26) * edge;
      const cap = R.rr(0.35, 0.6) * span;
      const sx = x + (span - cap) / 2;
      g.beginPath();
      g.moveTo(x, h);
      g.quadraticCurveTo(sx - 2, h - (h - top) * 0.35, sx, top + 2);
      g.lineTo(sx + 1, top);
      g.lineTo(sx + cap - 1, top);
      g.lineTo(sx + cap, top + 2);
      g.quadraticCurveTo(sx + cap + 2, h - (h - top) * 0.35, x + span, h);
      g.closePath();
      g.fill();
      x += span + R.rr(10, 40);
    }
    // Strata streaks, kept on the rock (not in the gaps).
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(90,40,30,.35)';
    for (let i = 0; i < 50; i++) g.fillRect(R.rr(0, w) | 0, R.rr(h * 0.3, h) | 0, 1, R.rr(3, 10) | 0);
    g.globalCompositeOperation = 'source-over';
  },
});

registerTexture('vc_skyDusk', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [[0, '#1c1848'], [0.22, '#4a2c6a'], [0.38, '#c0506a'], [0.47, '#ff9a5a'], [0.51, '#ffc878'], [0.54, '#b0684a'], [1, '#5a3830']] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    // The sun on the horizon to the west and long thin clouds.
    g.fillStyle = 'rgba(255,210,140,.45)';
    g.beginPath();
    g.arc(64, 62, 14, 0, 7);
    g.fill();
    g.fillStyle = '#ffe0a0';
    g.beginPath();
    g.arc(64, 62, 6, 0, 7);
    g.fill();
    for (let i = 0; i < 24; i++) {
      g.fillStyle = `rgba(${R.rr(0, 1) > 0.5 ? '120,50,90' : '255,160,120'},${R.rr(0.35, 0.7)})`;
      const x = R.rr(0, 256);
      const y = R.rr(24, 58);
      g.fillRect(x, y, R.rr(24, 80), R.rr(1, 3) | 0);
      g.fillRect(x - 256, y, 60, 2);
    }
  },
  photo: 'sky',
});

registerTexture('vc_skyNoon', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [[0, '#2a64b0'], [0.32, '#5a96d2'], [0.47, '#b8d4e8'], [0.5, '#ead8b8'], [0.54, '#d4b48c'], [1, '#a88a64']] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 10; i++) {
      const x = R.rr(0, 256);
      const y = R.rr(16, 50);
      const w = R.rr(10, 30);
      for (const ox of [0, -256]) {
        g.fillStyle = `rgba(255,255,255,${R.rr(0.2, 0.45)})`;
        g.fillRect(x + ox, y, w, R.rr(2, 4));
      }
    }
    g.fillStyle = 'rgba(255,250,225,.5)';
    g.beginPath();
    g.arc(170, 16, 9, 0, 7);
    g.fill();
    g.fillStyle = '#fffbe8';
    g.beginPath();
    g.arc(170, 16, 4, 0, 7);
    g.fill();
  },
  photo: 'sky',
});
