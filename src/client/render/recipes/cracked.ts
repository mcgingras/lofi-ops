/**
 * Texture recipes for Cracked (`ck_*` ids, see src/shared/maps/cracked.ts): war-torn Huế City
 * colonial ochre/teal/cream plaster, charred brick ruins, blasted concrete rubble, checkered tile
 * floor, colonial shutters, iconic Vietnamese signs (MỸ TOÀN, RẠP HÁT, TÂM PHƯƠNG), wall clock,
 * distant ruined skyline, and the hazy overcast & Tet-sunset skies.
 * Photos: Poly Haven CC0 (assets/textures).
 */
import { blotch, dirtBottom, grain, stencilText, streaks } from '../developer';
import { registerTexture } from '../textures';

registerTexture('ck_rubble', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#8c8070', 0.14);
    blotch(g, R, w, h, 14, '#5a5046', 0.45, 2, 6);
    blotch(g, R, w, h, 8, '#a86a4c', 0.35, 1, 4);
    blotch(g, R, w, h, 10, '#bab2a4', 0.4, 1, 4);
  },
  photos: ['dry_ground_rocks'],
  photo: (c) =>
    c.fromPhoto('dry_ground_rocks', {
      filter: 'saturate(.55) brightness(.96) contrast(1.1)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(130,78,52,.18)';
        for (let i = 0; i < 18; i++) g.fillRect((i * 73) % w, (i * 119) % h, 12, 8);
      },
    }),
});

registerTexture('ck_plasterOchre', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#c8a868', 0.08);
    blotch(g, R, w, h, 8, '#8a6c40', 0.35, 2, 7);
    streaks(g, R, w, 0, 7, 22, 0.22, '55,44,28');
    dirtBottom(g, w, h, 0.72, 0.42);
  },
  photos: ['painted_plaster_wall'],
  photo: (c) =>
    c.fromPhoto('painted_plaster_wall', {
      filter: 'sepia(.75) saturate(1.15) brightness(1.0) contrast(1.04)',
      over: (g, w, h) => {
        dirtBottom(g, w, h, 0.68, 0.48);
        g.fillStyle = 'rgba(48,38,24,.22)';
        for (let i = 0; i < 6; i++) g.fillRect((i * 89) % w, 0, 8, h * 0.45);
      },
    }),
});

registerTexture('ck_plasterTeal', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#5a8a7c', 0.08);
    blotch(g, R, w, h, 8, '#385c52', 0.35, 2, 7);
    streaks(g, R, w, 0, 7, 22, 0.22, '30,45,40');
    dirtBottom(g, w, h, 0.72, 0.42);
  },
  photos: ['painted_plaster_wall'],
  photo: (c) =>
    c.fromPhoto('painted_plaster_wall', {
      filter: 'grayscale(.5) sepia(.4) hue-rotate(115deg) saturate(1.3) brightness(.9)',
      over: (g, w, h) => {
        dirtBottom(g, w, h, 0.68, 0.48);
        g.fillStyle = 'rgba(26,42,38,.22)';
        for (let i = 0; i < 6; i++) g.fillRect((i * 83) % w, 0, 7, h * 0.45);
      },
    }),
});

registerTexture('ck_plasterCream', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#cfc8b4', 0.07);
    blotch(g, R, w, h, 8, '#908876', 0.32, 2, 7);
    streaks(g, R, w, 0, 6, 20, 0.2, '60,54,44');
    dirtBottom(g, w, h, 0.7, 0.42);
  },
  photos: ['painted_plaster_wall'],
  photo: (c) =>
    c.fromPhoto('painted_plaster_wall', {
      filter: 'saturate(.35) brightness(1.08) contrast(.96)',
      over: (g, w, h) => dirtBottom(g, w, h, 0.68, 0.45),
    }),
});

registerTexture('ck_brickRuins', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#7a4234', 0.12);
    g.strokeStyle = 'rgba(32,22,18,.75)';
    for (let y = 0; y < h; y += 4) for (let x = (y / 4) % 2 ? -4 : 0; x < w; x += 8) g.strokeRect(x + 0.5, y + 0.5, 8, 4);
    blotch(g, R, w, h, 10, '#201a16', 0.48, 2, 7);
  },
  photos: ['concrete_block_wall_02'],
  photo: (c) =>
    c.fromPhoto('concrete_block_wall_02', {
      filter: 'sepia(.9) hue-rotate(-25deg) saturate(1.5) brightness(.72) contrast(1.18)',
      over: (g, w, h) => {
        dirtBottom(g, w, h, 0.6, 0.55);
        const lg = g.createLinearGradient(0, 0, 0, h * 0.45);
        lg.addColorStop(0, 'rgba(18,14,12,.55)');
        lg.addColorStop(1, 'rgba(18,14,12,0)');
        g.fillStyle = lg;
        g.fillRect(0, 0, w, h * 0.45);
      },
    }),
});

registerTexture('ck_concreteCracked', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#948e82', 0.1);
    blotch(g, R, w, h, 10, '#5c564e', 0.35, 2, 8);
    g.strokeStyle = 'rgba(30,26,22,.75)';
    g.beginPath();
    g.moveTo(4, 2);
    g.lineTo(14, 12);
    g.lineTo(11, 22);
    g.lineTo(26, 30);
    g.moveTo(14, 12);
    g.lineTo(25, 16);
    g.stroke();
  },
  photos: ['concrete_floor_worn_001'],
  photo: (c) =>
    c.fromPhoto('concrete_floor_worn_001', {
      filter: 'saturate(.45) brightness(.95) contrast(1.15)',
      over: (g, w, h) => dirtBottom(g, w, h, 0.72, 0.35),
    }),
});

registerTexture('ck_checker', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    for (let y = 0; y < h; y += 8)
      for (let x = 0; x < w; x += 8) {
        const dark = ((x + y) / 8) % 2 === 0;
        grain(g, R, x, y, 8, 8, dark ? '#34322e' : '#c6bfb0', 0.06);
      }
    blotch(g, R, w, h, 8, '#6e6454', 0.25, 2, 6);
  },
  photos: ['stone_tiles'],
  photo: (c) =>
    c.fromPhoto('stone_tiles', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'saturate(.25) brightness(1.05)',
      over: (g, w, h) => {
        const s = w / 4;
        for (let r = 0; r < 4; r++)
          for (let col = 0; col < 4; col++) {
            g.fillStyle = (r + col) % 2 === 0 ? 'rgba(22,20,18,.68)' : 'rgba(235,228,212,.45)';
            g.fillRect(col * s, r * s, s, s);
          }
      },
    }),
});

registerTexture('ck_shutter', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#5a685e', 0.08);
    g.fillStyle = 'rgba(22,26,24,.65)';
    for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  },
  photos: ['rusty_metal_shutter'],
  photo: (c) => c.fromPhoto('rusty_metal_shutter', { filter: 'saturate(.7) brightness(.95)' }),
});

/** Red rooftop sign "MỸ TOÀN" above the NW two-storey house (Full Metal Jacket / BO1 Cracked easter egg). */
registerTexture('ck_signMyToan', {
  w: 96,
  h: 24,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#c8c0ac', 0.05);
    g.fillStyle = '#3a342c';
    g.fillRect(0, 0, w, 2);
    g.fillRect(0, h - 2, w, 2);
    stencilText(g, ['MY TOAN'], w / 2, h / 2 + 1, [14], 'rgba(182,36,28,.96)');
  },
  photo: 'none',
});

/** Vertical cinema sign "RẠP HÁT" by the west street bus (visible on the BO1 loading screen). */
registerTexture('ck_signRapHat', {
  w: 24,
  h: 80,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#8c2a22', 0.08);
    g.strokeStyle = '#dfd4b8';
    g.lineWidth = 2;
    g.strokeRect(2, 2, w - 4, h - 4);
    stencilText(g, ['R', 'A', 'P', 'H', 'A', 'T'], w / 2, 12, [10, 10, 10, 10, 10, 10], '#f0e4c8');
  },
  photo: 'none',
});

/** Blue "TÂM PHƯƠNG" rooftop sign on the SE backdrop building (Full Metal Jacket / BO1 Cracked easter egg). */
registerTexture('ck_signTamPhuong', {
  w: 112,
  h: 24,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#284a70', 0.06);
    stencilText(g, ['TAM PHUONG'], w / 2, h / 2 + 1, [12], '#e8e4d4');
  },
  photo: 'none',
});

/** Wall clock face inside the NW building beside the staircase (BO1 Cracked trivia). */
registerTexture('ck_clock', {
  w: 32,
  h: 32,
  draw(g, w, h) {
    g.fillStyle = '#4a3422';
    g.beginPath();
    g.arc(w / 2, h / 2, 14, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ece4ce';
    g.beginPath();
    g.arc(w / 2, h / 2, 11, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#201c18';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(16, 16);
    g.lineTo(16, 8);
    g.moveTo(16, 16);
    g.lineTo(22, 18);
    g.stroke();
  },
  photo: 'none',
});

/** Alpha-cut distant ruined Huế roofline & jungle trees backdrop card. */
registerTexture('ck_skyline', {
  w: 128,
  h: 48,
  wrap: false,
  draw(g, w, h, R) {
    g.clearRect(0, 0, w, h);
    // Distant hills behind the ruined city.
    g.fillStyle = '#4c544c';
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const y = h - 18 - Math.sin(x * 0.05) * 7 - Math.cos(x * 0.13) * 4;
      g.lineTo(x, y);
    }
    g.lineTo(w, h);
    g.closePath();
    g.fill();
    // Ruined colonial silhouettes and tropical tree crowns.
    g.fillStyle = '#383d38';
    for (let x = 2; x < w - 6; x += 14) {
      const bh = R.rr(10, 24) | 0;
      const bw = R.rr(7, 13) | 0;
      g.fillRect(x, h - bh, bw, bh);
      if (R.rnd() > 0.4) {
        g.beginPath();
        g.arc(x + bw + 2, h - (R.rr(10, 18) | 0), R.rr(4, 7), 0, Math.PI * 2);
        g.fill();
      }
    }
  },
  photo: 'none',
});

/** War-torn hazy Huế overcast sky: smoky grey-olive clouds, diffused sun glow, rising smoke plumes. */
registerTexture('ck_skyHaze', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [
      [0, '#4a524c'],
      [0.24, '#6b7268'],
      [0.44, '#9ea296'],
      [0.52, '#b8b6a4'],
      [0.58, '#8a887a'],
      [1, '#4c4a42'],
    ] as const) {
      lg.addColorStop(o, c);
    }
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    // Diffused sun breaking through tropical haze.
    const rg = g.createRadialGradient(176, 36, 3, 176, 36, 46);
    rg.addColorStop(0, 'rgba(250,244,224,.75)');
    rg.addColorStop(0.28, 'rgba(220,214,192,.35)');
    rg.addColorStop(1, 'rgba(140,142,130,0)');
    g.fillStyle = rg;
    g.fillRect(110, 0, 130, 88);
    // Low monsoon cloud streaks.
    for (let i = 0; i < 44; i++) {
      const v = (R.rr(85, 135) | 0);
      g.fillStyle = `rgba(${v},${v + 3},${v - 4},${R.rr(0.22, 0.55)})`;
      const x = R.rr(0, 256);
      const y = R.rr(6, 62);
      const ww = R.rr(24, 80);
      const hh = R.rr(2, 6) | 0;
      g.fillRect(x, y, ww, hh);
      g.fillRect(x - 256, y, ww, hh);
    }
    // Rising dark smoke plumes on the horizon.
    for (const sx of [42, 118, 212]) {
      const sg = g.createRadialGradient(sx, 58, 2, sx + 8, 36, 30);
      sg.addColorStop(0, 'rgba(34,32,28,.6)');
      sg.addColorStop(0.5, 'rgba(54,50,44,.32)');
      sg.addColorStop(1, 'rgba(60,58,52,0)');
      g.fillStyle = sg;
      g.fillRect(sx - 28, 8, 66, 60);
    }
  },
  photo: 'sky',
});

/** Tet Offensive dusk/sunset over Huế: burnt amber horizon beneath smoky storm clouds. */
registerTexture('ck_skySunset', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [
      [0, '#242632'],
      [0.24, '#463842'],
      [0.42, '#9a543c'],
      [0.5, '#df8c4e'],
      [0.55, '#8a4a34'],
      [1, '#322622'],
    ] as const) {
      lg.addColorStop(o, c);
    }
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    const rg = g.createRadialGradient(184, 54, 3, 184, 54, 48);
    rg.addColorStop(0, 'rgba(255,220,150,.92)');
    rg.addColorStop(0.25, 'rgba(240,145,75,.52)');
    rg.addColorStop(1, 'rgba(150,70,40,0)');
    g.fillStyle = rg;
    g.fillRect(120, 8, 130, 84);
    for (let i = 0; i < 42; i++) {
      g.fillStyle = `rgba(${R.rr(50, 95) | 0},${R.rr(36, 58) | 0},${R.rr(42, 62) | 0},${R.rr(0.28, 0.65)})`;
      const x = R.rr(0, 256);
      const y = R.rr(8, 58);
      const ww = R.rr(26, 86);
      const hh = R.rr(2, 6) | 0;
      g.fillRect(x, y, ww, hh);
      g.fillRect(x - 256, y, ww, hh);
    }
  },
  photo: 'sky',
});
