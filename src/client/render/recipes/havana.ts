/**
 * Texture recipes for Havana (`hv_*` ids, see src/shared/maps/havana.ts): sun-baked Cuban colonial
 * plaster (neutral so the map tints each building coral, turquoise, ochre, cream, mint, or blue),
 * cobblestones, colonial terracotta/stone floor tiles, ornate wrought-iron balconies, striped cafe
 * awnings, shuttered facades, signs ("EL BOLIVAR", "LA CANTINA", "HOTEL", "VIVA FIDEL"), street
 * pennant bunting, Caribbean fountain/sea water, Havana skyline silhouettes, and noon/sunset skies.
 * Photos: Poly Haven CC0 (assets/textures).
 */
import { blotch, dirtBottom, grain, stencilText, streaks } from '../developer';
import { registerTexture } from '../textures';

/** Weathered colonial stucco, near-neutral so MaterialDef.tint shifts it per pastel facade. */
registerTexture('hv_plaster', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#e2dac8', 0.06);
    blotch(g, R, w, h, 8, '#b8a88c', 0.28, 2, 7);
    streaks(g, R, w, 0, 5, 18, 0.18, '90,74,52');
  },
  photos: ['painted_plaster_wall'],
  photo: (c) =>
    c.fromPhoto('painted_plaster_wall', {
      filter: 'grayscale(.55) brightness(1.18) contrast(.92)',
      over: (g, w, h) => {
        dirtBottom(g, w, h, 0.72, 0.38);
        g.fillStyle = 'rgba(72,58,42,.14)';
        for (let i = 0; i < 6; i++) g.fillRect((i * 89) % w, 0, 7, h * 0.45);
      },
    }),
});

/** Sun-baked Havana cobblestone street and alley paving. */
registerTexture('hv_cobble', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#8c8478', 0.11);
    g.fillStyle = 'rgba(38,34,28,.55)';
    for (let y = 0; y < h; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < w; x += 4) g.fillRect(x, y, 1, 1);
  },
  photos: ['cobblestone_floor_04'],
  photo: (c) => c.fromPhoto('cobblestone_floor_04', { filter: 'sepia(.25) saturate(.55) brightness(1.02)' }),
});

/** Colonial stone / terracotta courtyard and interior floor tiles. */
registerTexture('hv_tile', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#c2b094', 0.07);
    g.fillStyle = 'rgba(72,56,42,.55)';
    for (let i = 0; i < w; i += 8) {
      g.fillRect(i, 0, 1, h);
      g.fillRect(0, i, w, 1);
    }
    g.fillStyle = 'rgba(140,84,56,.18)';
    for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) g.fillRect(x + 1, y + 1, 7, 7);
  },
  photos: ['stone_tiles'],
  photo: (c) => c.fromPhoto('stone_tiles', { filter: 'sepia(.35) saturate(.7) brightness(1.06)' }),
});

/** Ornate black wrought-iron Cuban colonial balcony railing (alpha cut-out). */
registerTexture('hv_balcony', {
  w: 32,
  h: 32,
  draw(g, w, h) {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#1e2022';
    // Top handrail, mid band, bottom rail.
    g.fillRect(0, 1, w, 3);
    g.fillRect(0, 7, w, 1);
    g.fillRect(0, h - 3, w, 3);
    // Vertical spindles and diamond scroll motifs.
    for (let x = 2; x < w; x += 4) g.fillRect(x, 4, 1, h - 7);
    for (let x = 0; x < w; x += 16) {
      g.fillRect(x, 1, 2, h - 1);
      g.fillStyle = '#2d3134';
      g.fillRect(x + 6, 12, 4, 1);
      g.fillRect(x + 5, 13, 1, 5);
      g.fillRect(x + 10, 13, 1, 5);
      g.fillRect(x + 6, 18, 4, 1);
      g.fillStyle = '#1e2022';
    }
  },
  photo: 'none',
});

/** Striped canvas cafe and market awning. */
registerTexture('hv_awning', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    for (let x = 0; x < w; x += 8) {
      grain(g, R, x, 0, 4, h, '#b83c2e', 0.06);
      grain(g, R, x + 4, 0, 4, h, '#ebe0c6', 0.05);
    }
    g.fillStyle = 'rgba(30,18,12,.32)';
    g.fillRect(0, h - 4, w, 4);
  },
  photos: ['rough_linen'],
  photo: (c) =>
    c.fromPhoto('rough_linen', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'brightness(1.25) saturate(.7)',
      over: (g, w, h) => {
        for (let x = 0; x < w; x += 64) {
          g.fillStyle = 'rgba(176,46,34,.78)';
          g.fillRect(x, 0, 32, h);
          g.fillStyle = 'rgba(244,232,204,.55)';
          g.fillRect(x + 32, 0, 32, h);
        }
        dirtBottom(g, w, h, 0.8, 0.3);
      },
    }),
});

/** Multi-storey colonial Cuban facade bay (uv raw), for out-of-bounds surrounding city blocks. */
registerTexture('hv_facade', {
  w: 64,
  h: 128,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#dfd0b0', 0.06);
    dirtBottom(g, w, h, 0.78, 0.35);
    // Decorative cornices and floor ledges.
    g.fillStyle = 'rgba(92,76,56,.6)';
    for (const y of [4, 44, 86]) g.fillRect(0, y, w, 3);
    g.fillStyle = 'rgba(255,248,232,.45)';
    for (const y of [7, 47, 89]) g.fillRect(0, y, w, 2);
    // Ground-floor arched shop doorway + shuttered window.
    g.fillStyle = '#3b332c';
    g.fillRect(8, 94, 20, 34);
    g.fillStyle = '#2d5c5a';
    g.fillRect(36, 96, 20, 26);
    g.fillStyle = 'rgba(16,28,26,.55)';
    for (let y = 98; y < 122; y += 3) g.fillRect(36, y, 20, 1);
    // Two upper storeys of louvered French windows with wrought-iron balconies.
    for (const y of [12, 52]) {
      for (const x of [8, 26, 44]) {
        g.fillStyle = '#262b30';
        g.fillRect(x, y, 12, 24);
        g.fillStyle = '#ece6d4';
        g.fillRect(x - 2, y - 2, 16, 2);
        g.fillStyle = '#3c6e68';
        g.fillRect(x - 3, y, 3, 24);
        g.fillRect(x + 12, y, 3, 24);
        g.fillStyle = 'rgba(14,24,22,.55)';
        for (let yy = y + 2; yy < y + 24; yy += 3) {
          g.fillRect(x - 3, yy, 3, 1);
          g.fillRect(x + 12, yy, 3, 1);
        }
      }
      g.fillStyle = '#1b1d1f';
      g.fillRect(2, y + 23, w - 4, 2);
      for (let x = 4; x < w - 2; x += 3) g.fillRect(x, y + 25, 1, 6);
      g.fillRect(2, y + 31, w - 4, 1);
    }
  },
  photo: 'auto',
});

/** Louvered colonial shuttered window decal (uv raw). */
registerTexture('hv_window', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#282c32', 0.05);
    g.fillStyle = '#e8dfc8';
    g.fillRect(0, 0, w, 2);
    g.fillRect(0, h - 2, w, 2);
    g.fillStyle = '#48766e';
    g.fillRect(1, 2, 7, 28);
    g.fillRect(24, 2, 7, 28);
    g.fillStyle = 'rgba(18,32,30,.6)';
    for (let y = 4; y < 30; y += 3) {
      g.fillRect(1, y, 7, 1);
      g.fillRect(24, y, 7, 1);
    }
    // Interior panes with subtle warm light.
    g.fillStyle = '#5c584a';
    g.fillRect(9, 4, 14, 24);
    g.fillStyle = '#e8dfc8';
    g.fillRect(15, 4, 2, 24);
    g.fillRect(9, 15, 14, 2);
  },
  photo: 'auto',
});

/** Carved colonial stone sign ("EL BOLIVAR"), matching the BO1 loading screen landmark (uv raw). */
registerTexture('hv_sign', {
  w: 64,
  h: 24,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#7a7568', 0.08);
    g.fillStyle = 'rgba(40,36,30,.45)';
    g.fillRect(0, 0, w, 2);
    g.fillRect(0, h - 2, w, 2);
    stencilText(g, ['EL BOLIVAR'], w / 2, h / 2 + 1, [9], '#e8d4a4');
  },
  photo: 'none',
});

/** Painted street sign ("LA CANTINA") for the west colonial bar (uv raw). */
registerTexture('hv_signCantina', {
  w: 64,
  h: 20,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#24585c', 0.06);
    g.strokeStyle = '#e8c474';
    g.lineWidth = 1;
    g.strokeRect(2, 2, w - 4, h - 4);
    stencilText(g, ['LA CANTINA'], w / 2, h / 2 + 1, [8], '#f5e2b0');
  },
  photo: 'none',
});

/** Vintage modernist rooftop sign ("HOTEL") for the SE tower (uv raw). */
registerTexture('hv_signHotel', {
  w: 64,
  h: 20,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#1e3554', 0.05);
    stencilText(g, ['HOTEL'], w / 2, h / 2 + 1, [12], '#f2e8cc');
  },
  photo: 'none',
});

/** Stencilled revolutionary wall graffiti ("VIVA FIDEL", BO1 Havana detail, uv raw). */
registerTexture('hv_graffiti', {
  w: 64,
  h: 16,
  draw(g, w, h) {
    g.clearRect(0, 0, w, h);
    stencilText(g, ['VIVA FIDEL'], w / 2, h / 2 + 1, [9], 'rgba(155,34,26,.85)');
  },
  photo: 'none',
});

/** Cuban fiesta pennant bunting stretched across the Main Boulevard (alpha cut-out). */
registerTexture('hv_bunting', {
  w: 64,
  h: 16,
  draw(g, w, h) {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#242220';
    g.fillRect(0, 2, w, 1);
    const colors = ['#c8322a', '#efe8d8', '#2a4e8c'];
    for (let i = 0; i < 8; i++) {
      const x = i * 8 + 1;
      g.fillStyle = colors[i % 3]!;
      g.beginPath();
      g.moveTo(x, 3);
      g.lineTo(x + 6, 3);
      g.lineTo(x + 3, 13);
      g.closePath();
      g.fill();
    }
  },
  photo: 'none',
});

/** Turquoise Caribbean fountain and sea water. */
registerTexture('hv_water', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#2c7e88', 0.08);
    blotch(g, R, w, h, 10, '#4caab0', 0.35, 3, 8);
    g.fillStyle = 'rgba(215,244,248,.32)';
    for (let i = 0; i < 12; i++) g.fillRect(R.rr(0, w - 6) | 0, R.rr(0, h) | 0, R.rr(4, 9) | 0, 1);
  },
  photo: 'none',
});

/** Distant Havana skyline backdrop card: modernist towers, colonial domes, palm crowns (alpha cut-out). */
registerTexture('hv_skyline', {
  w: 128,
  h: 64,
  wrap: false,
  draw(g, w, h, R) {
    g.clearRect(0, 0, w, h);
    // Far pastel silhouette ridge of Havana roofs and mid-century towers.
    g.fillStyle = '#9aa4a8';
    g.fillRect(0, 44, w, 20);
    const towers: [number, number, number, string][] = [
      [8, 16, 20, '#b8b6aa'],
      [26, 12, 32, '#c8bfa8'],
      [44, 18, 14, '#a6aeb2'],
      [68, 14, 28, '#c2b69e'],
      [88, 22, 22, '#aeb4b2'],
      [112, 14, 30, '#bab4a4'],
    ];
    for (const [x, bw, y0, c] of towers) {
      g.fillStyle = c;
      g.fillRect(x, y0, bw, h - y0);
      g.fillStyle = 'rgba(70,76,82,.35)';
      for (let yy = y0 + 3; yy < 52; yy += 4) g.fillRect(x + 2, yy, bw - 4, 1);
    }
    // Low colonial domes & terracotta roofline bumps.
    g.fillStyle = '#9c7a64';
    for (let i = 0; i < 16; i++) g.fillRect((R.rr(0, w - 10) | 0), R.rr(42, 50) | 0, R.rr(6, 14) | 0, 14);
  },
  photo: 'none',
});

/** Bright Caribbean afternoon sky over Havana: azure zenith, warm coastal cumulus, tropical sun. */
registerTexture('hv_skySun', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [[0, '#2a6aa8'], [0.28, '#5898c8'], [0.46, '#a8c8d8'], [0.51, '#dfd8c4'], [0.56, '#c4b89e'], [1, '#78746a']] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    // High tropical sun.
    const rg = g.createRadialGradient(86, 24, 2, 86, 24, 34);
    rg.addColorStop(0, 'rgba(255,252,235,1)');
    rg.addColorStop(0.22, 'rgba(255,244,204,.55)');
    rg.addColorStop(1, 'rgba(255,235,180,0)');
    g.fillStyle = rg;
    g.fillRect(40, 0, 92, 68);
    // Soft trade-wind cumulus banks.
    for (let i = 0; i < 36; i++) {
      g.fillStyle = `rgba(250,248,240,${R.rr(0.25, 0.55)})`;
      const x = R.rr(0, 256);
      const y = R.rr(14, 56);
      const ww = R.rr(20, 64);
      const hh = R.rr(3, 8) | 0;
      g.fillRect(x, y, ww, hh);
      g.fillRect(x - 256, y, ww, hh);
    }
  },
  photo: 'sky',
});

/** Golden-hour Cuban sunset sky over the Malecon: deep twilight cobalt to coral-amber horizon. */
registerTexture('hv_skySunset', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [[0, '#1e2c52'], [0.24, '#4a466e'], [0.4, '#a85a58'], [0.48, '#e8985c'], [0.52, '#f2c478'], [0.56, '#84584c'], [1, '#342a2c']] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    // Low warm sunset disc.
    const rg = g.createRadialGradient(184, 56, 2, 184, 56, 40);
    rg.addColorStop(0, 'rgba(255,245,205,1)');
    rg.addColorStop(0.25, 'rgba(255,175,95,.65)');
    rg.addColorStop(1, 'rgba(235,105,65,0)');
    g.fillStyle = rg;
    g.fillRect(130, 12, 108, 86);
    for (let i = 0; i < 32; i++) {
      g.fillStyle = `rgba(${R.rr(220, 255) | 0},${R.rr(130, 175) | 0},${R.rr(95, 130) | 0},${R.rr(0.25, 0.55)})`;
      const x = R.rr(0, 256);
      const y = R.rr(20, 58);
      const ww = R.rr(24, 72);
      const hh = R.rr(2, 5) | 0;
      g.fillRect(x, y, ww, hh);
      g.fillRect(x - 256, y, ww, hh);
    }
  },
  photo: 'sky',
});
