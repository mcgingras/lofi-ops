/**
 * Texture recipes for Array (Black Ops 1's snowy Soviet satellite relay & numbers-broadcast
 * station): `ar_*` ids. Reuses existing Poly Haven CC0 photos from `assets/textures/`.
 * Owner: the array map.
 */
import { blotch, grain, stencilText, streaks } from '../developer';
import { registerTexture } from '../textures';

/** White painted ribbed parabolic radar dish panels with radial/grid seams & red warning trim. */
registerTexture('ar_dish', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#e4e8ec', 0.05);
    blotch(g, R, w, h, 14, '#c4ccd4', 0.35, 3, 10);
    // Ribbed panel seams & rivets.
    g.fillStyle = '#8e96a0';
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 1, h);
    g.fillStyle = '#aeb6be';
    for (let y = 4; y < h; y += 16) for (let x = 4; x < w; x += 8) g.fillRect(x, y, 1, 1);
    // Bold Soviet red warning trim band along the top border.
    g.fillStyle = '#b43428';
    g.fillRect(0, 0, w, 5);
    g.fillStyle = '#e8ecf0';
    g.fillRect(0, 5, w, 1);
  },
  photos: ['blue_metal_plate'],
  photo: (c) =>
    c.fromPhoto('blue_metal_plate', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'grayscale(.92) brightness(1.62) contrast(.9)',
      over: (g, w, h) => {
        // Horizontal ribs and radial seam lines across the painted steel dish plates.
        g.fillStyle = 'rgba(72,80,88,.48)';
        for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 3);
        for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 3, h);
        // Subtle bevel highlight beneath each rib seam.
        g.fillStyle = 'rgba(250,252,255,.55)';
        for (let y = 3; y < h; y += 64) g.fillRect(0, y, w, 2);
        // Rivet rows near panel joints.
        g.fillStyle = 'rgba(84,92,100,.55)';
        for (let y = 10; y < h; y += 64) for (let x = 12; x < w; x += 24) g.fillRect(x, y, 3, 3);
        // Red warning trim stripe with subtle frost wear.
        g.fillStyle = 'rgba(178,48,38,.88)';
        g.fillRect(0, 0, w, 20);
        for (let i = 0; i < 36; i++) {
          g.fillStyle = `rgba(238,242,248,${c.rr(0.18, 0.45)})`;
          g.fillRect(c.rr(0, w), c.rr(0, 22), c.rr(4, 18), c.rr(2, 6));
        }
      },
    }),
});

/** Soviet muted teal-grey horizontal insulated station siding. */
registerTexture('ar_siding', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#6a7c7a', 0.07);
    blotch(g, R, w, h, 16, '#50605e', 0.35, 3, 12);
    // Horizontal insulated cladding ribs and weathered drip lines.
    for (let y = 0; y < h; y += 8) {
      g.fillStyle = '#3e4a48';
      g.fillRect(0, y, w, 1);
      g.fillStyle = '#889a98';
      g.fillRect(0, y + 1, w, 1);
    }
    streaks(g, R, w, 0, 12, 16, 0.22, '50,42,36');
    // Light snow dusting along upper panel ledges.
    for (let i = 0; i < 18; i++) {
      g.fillStyle = 'rgba(226,232,238,.35)';
      g.fillRect(R.rr(0, w) | 0, ((R.rr(0, 8) | 0) * 8) + 1, R.rr(3, 10) | 0, 1);
    }
  },
  photos: ['weathered_plank_siding'],
  photo: (c) =>
    c.fromPhoto('weathered_plank_siding', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'hue-rotate(140deg) saturate(.42) brightness(.86) contrast(1.08)',
      over: (g, w, h) => {
        // Horizontal insulated metal-panel seams + cold teal-grey wash.
        g.fillStyle = 'rgba(72,96,94,.28)';
        g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 32) {
          g.fillStyle = 'rgba(34,44,44,.52)';
          g.fillRect(0, y, w, 2);
          g.fillStyle = 'rgba(182,198,196,.3)';
          g.fillRect(0, y + 2, w, 2);
        }
        // Subtle vertical panel joints.
        g.fillStyle = 'rgba(38,48,48,.35)';
        for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 2, h);
      },
    }),
});

/** Soviet numbers-station broadcast console & reel-to-reel tape rack with Cyrillic "СВЯЗЬ". */
registerTexture('ar_numbers', {
  w: 64,
  h: 48,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#4c5652', 0.06);
    // Steel rack cabinet bezel.
    g.strokeStyle = '#262c2a';
    g.lineWidth = 2;
    g.strokeRect(1, 1, w - 2, h - 2);
    // Header nameplate with Cyrillic "СВЯЗЬ" (Communications).
    g.fillStyle = '#202624';
    g.fillRect(4, 3, w - 8, 9);
    stencilText(g, ['СВЯЗЬ'], 14, 10, [8], '#d8d4c0');
    // Two magnetic tape reels (upper deck).
    for (const rx of [18, 44]) {
      g.fillStyle = '#181c1a';
      g.beginPath();
      g.arc(rx, 22, 8, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#aeb6b2';
      g.beginPath();
      g.arc(rx, 22, 6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#2a302e';
      g.beginPath();
      g.arc(rx, 22, 2.2, 0, Math.PI * 2);
      g.fill();
    }
    // Tape bridge between reels.
    g.fillStyle = '#24201e';
    g.fillRect(18, 29, 26, 2);
    // Lower broadcast panel: glowing red status lamps, VU meters & dials.
    g.fillStyle = '#242a28';
    g.fillRect(4, 33, w - 8, 11);
    for (let i = 0; i < 5; i++) {
      const lx = 7 + i * 5;
      g.fillStyle = i < 3 ? '#e23b2c' : i === 3 ? '#e6bc38' : '#40b860';
      g.fillRect(lx, 35, 3, 2);
      g.fillStyle = '#8a9490';
      g.fillRect(lx, 39, 3, 3);
    }
    // Illuminated amber frequency display on right.
    g.fillStyle = '#301a10';
    g.fillRect(35, 35, 22, 7);
    g.fillStyle = '#f0a838';
    for (let x = 37; x < 55; x += 3) g.fillRect(x, 37, 2, 3);
  },
  photos: ['blue_metal_plate'],
  photo: (c) =>
    c.fromPhoto('blue_metal_plate', {
      w: 512,
      h: 384,
      tile: 256,
      filter: 'hue-rotate(-55deg) saturate(.3) brightness(.72)',
      over: (g, w, h) => {
        g.globalAlpha = 0.92;
        g.imageSmoothingEnabled = false;
        g.drawImage(c.base, 0, 0, w, h);
        g.globalAlpha = 1;
      },
    }),
});

/** Weathered Soviet red-brown industrial brick with frost mortar (Barracks / Warehouse). */
registerTexture('ar_brick', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#78463a', 0.08);
    blotch(g, R, w, h, 14, '#5a3228', 0.4, 3, 10);
    g.fillStyle = '#b4b8bc';
    for (let y = 0; y < h; y += 8) {
      g.fillRect(0, y, w, 1);
      const off = (y / 8) % 2 ? 8 : 0;
      for (let x = off; x < w; x += 16) g.fillRect(x, y, 1, 8);
    }
    streaks(g, R, w, 0, 10, 14, 0.25, '220,228,236');
  },
  photos: ['concrete_block_wall_02'],
  photo: (c) =>
    c.fromPhoto('concrete_block_wall_02', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'sepia(.75) hue-rotate(-32deg) saturate(1.45) brightness(.74) contrast(1.12)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(130,52,38,.28)';
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 30; i++) {
          g.fillStyle = `rgba(228,234,240,${c.rr(0.14, 0.34)})`;
          g.fillRect(c.rr(0, w), c.rr(0, h), c.rr(6, 22), c.rr(2, 5));
        }
      },
    }),
});

/** Heavy cast concrete with cold mountain frost and vertical form seams (Bunker Garages, Roundhouse). */
registerTexture('ar_bunker', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#8c9294', 0.07);
    blotch(g, R, w, h, 16, '#646a6c', 0.38, 4, 12);
    g.fillStyle = '#52585a';
    for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h);
    g.fillRect(0, 32, w, 1);
    streaks(g, R, w, 0, 14, 18, 0.22, '44,48,50');
  },
  photos: ['concrete'],
  photo: (c) =>
    c.fromPhoto('concrete', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'saturate(.3) brightness(.94) contrast(1.14)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(46,52,54,.42)';
        for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 2, h);
        g.fillRect(0, 128, w, 2);
        // Subtle frosty dusting along horizontal seam.
        for (let i = 0; i < 24; i++) {
          g.fillStyle = `rgba(228,236,244,${c.rr(0.15, 0.35)})`;
          g.fillRect(c.rr(0, w), 126 + c.rr(-3, 4), c.rr(8, 24), c.rr(2, 5));
        }
      },
    }),
});

/** Corrugated ribbed metal roof with snow collected in the troughs (Barracks roof). */
registerTexture('ar_roofRib', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#6a544a', 0.06);
    for (let x = 0; x < w; x += 8) {
      g.fillStyle = '#3c2e28';
      g.fillRect(x, 0, 2, h);
      g.fillStyle = '#dde4ec';
      g.fillRect(x + 2, 0, 4, h);
      g.fillStyle = '#9aa2aa';
      g.fillRect(x + 6, 0, 2, h);
    }
  },
  photos: ['box_profile_metal_sheet'],
  photo: (c) =>
    c.fromPhoto('box_profile_metal_sheet', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'sepia(.45) saturate(.7) brightness(.82) contrast(1.18)',
      over: (g, w, h) => {
        for (let x = 0; x < w; x += 32) {
          g.fillStyle = 'rgba(232,238,246,.76)';
          g.fillRect(x + 6, 0, 14, h);
          g.fillStyle = 'rgba(42,36,34,.45)';
          g.fillRect(x, 0, 4, h);
        }
      },
    }),
});

/** Unfinished timber concrete formwork & dark raw concrete (B3 Unfinished Building). */
registerTexture('ar_formwork', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#5e5044', 0.08);
    blotch(g, R, w, h, 14, '#44382e', 0.4, 3, 10);
    g.fillStyle = '#2e241c';
    for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h);
  },
  photos: ['brown_planks_05'],
  photo: (c) =>
    c.fromPhoto('brown_planks_05', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'saturate(.5) brightness(.72) contrast(1.15)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(34,28,22,.48)';
        for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 6, h);
        for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2);
      },
    }),
});

/** Open alpha-cut steel parabolic truss for the unfinished panels of the giant Radar Dish. */
registerTexture('ar_dishTruss', {
  w: 64,
  h: 64,
  posterize: false,
  draw(g, w, h) {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#4a525a';
    g.strokeStyle = '#5a626a';
    g.lineWidth = 3;
    // Outer ring border and radial girders.
    g.fillRect(0, 0, w, 4);
    g.fillRect(0, h - 4, w, 4);
    g.fillRect(0, 0, 4, h);
    g.fillRect(w - 4, 0, 4, h);
    g.fillRect(0, h / 2 - 2, w, 3);
    g.fillRect(w / 2 - 2, 0, 3, h);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w, h);
    g.moveTo(w, 0);
    g.lineTo(0, h);
    g.stroke();
    // Red warning stripe on upper rim edge.
    g.fillStyle = '#a83428';
    g.fillRect(0, 0, w, 3);
  },
  photo: 'none',
});

/** Olive-drab Soviet ribbed insulated steel wall panels (SW Control Annex). */
registerTexture('ar_olive', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#5b634a', 0.07);
    blotch(g, R, w, h, 14, '#444b36', 0.36, 3, 10);
    for (let x = 0; x < w; x += 8) {
      g.fillStyle = '#363b2a';
      g.fillRect(x, 0, 1, h);
      g.fillStyle = '#747e60';
      g.fillRect(x + 1, 0, 1, h);
    }
    streaks(g, R, w, 0, 10, 14, 0.22, '38,34,26');
  },
  photos: ['box_profile_metal_sheet'],
  photo: (c) =>
    c.fromPhoto('box_profile_metal_sheet', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'sepia(.55) hue-rotate(36deg) saturate(.75) brightness(.72) contrast(1.12)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(72,82,54,.32)';
        g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(32,36,24,.42)';
        for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 3);
        for (let i = 0; i < 24; i++) {
          g.fillStyle = `rgba(226,232,238,${c.rr(0.12, 0.28)})`;
          g.fillRect(c.rr(0, w), c.rr(0, 28), c.rr(6, 20), c.rr(2, 5));
        }
      },
    }),
});

/** Soviet acoustic drop-ceiling grid tiles (Central Roundhouse 2F Enclosed Control Room). */
registerTexture('ar_ceilingTile', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#a8b0b4', 0.05);
    blotch(g, R, w, h, 10, '#8d969a', 0.28, 3, 8);
    g.fillStyle = '#5a6268';
    for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);
    g.fillStyle = '#c4ccd0';
    for (let x = 1; x < w; x += 16) g.fillRect(x, 0, 1, h);
    for (let y = 1; y < h; y += 16) g.fillRect(0, y, w, 1);
  },
  photos: ['concrete'],
  photo: (c) =>
    c.fromPhoto('concrete', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'saturate(.2) brightness(1.18) contrast(.92)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(74,82,88,.55)';
        for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 3, h);
        for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 3);
        g.fillStyle = 'rgba(232,238,242,.4)';
        for (let x = 3; x < w; x += 64) g.fillRect(x, 0, 2, h);
        for (let y = 3; y < h; y += 64) g.fillRect(0, y, w, 2);
      },
    }),
});

/** Dark snow-dusted industrial sloped roofing (West Industrial Building & annexes). */
registerTexture('ar_darkRoof', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#484e54', 0.07);
    blotch(g, R, w, h, 14, '#343a40', 0.35, 4, 12);
    for (let x = 0; x < w; x += 8) {
      g.fillStyle = '#2a3036';
      g.fillRect(x, 0, 2, h);
      g.fillStyle = 'rgba(220,228,236,.52)';
      g.fillRect(x + 3, 0, 3, h);
    }
  },
  photos: ['grey_roof_01'],
  photo: (c) =>
    c.fromPhoto('grey_roof_01', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'saturate(.35) brightness(.78) contrast(1.18)',
      over: (g, w, h) => {
        for (let i = 0; i < 42; i++) {
          g.fillStyle = `rgba(228,236,244,${c.rr(0.24, 0.56)})`;
          g.fillRect(c.rr(0, w), c.rr(0, h), c.rr(14, 48), c.rr(6, 22));
        }
      },
    }),
});

// ----- skies (dome textures; the horizon sits at the middle) -----

/** Crisp high-altitude snowy mountain sky with pale overcast mist. */
registerTexture('ar_skySnow', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [
      [0, '#4f6d88'],
      [0.24, '#7f99b0'],
      [0.44, '#bccad6'],
      [0.5, '#dde5ec'],
      [0.56, '#cbd5de'],
      [1, '#9ca8b4'],
    ] as const)
      lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    // Layered overcast snow clouds & misty horizon bands.
    for (let i = 0; i < 54; i++) {
      const x = R.rr(0, 256);
      const y = R.rr(10, 68);
      const bright = R.rnd() > 0.35;
      for (const ox of [0, -256]) {
        g.fillStyle = `rgba(${bright ? '234,240,246' : '142,158,174'},${R.rr(0.18, 0.48)})`;
        g.fillRect(x + ox, y, R.rr(24, 86), R.rr(2, 7));
      }
    }
    // Pale winter sun break through high cloud.
    const rg = g.createRadialGradient(178, 38, 0, 178, 38, 34);
    rg.addColorStop(0, 'rgba(250,252,255,.55)');
    rg.addColorStop(1, 'rgba(250,252,255,0)');
    g.fillStyle = rg;
    g.fillRect(140, 4, 76, 68);
  },
  photo: 'sky',
});

/** Deep steel-blue & violet arctic twilight sky. */
registerTexture('ar_skyDusk', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [
      [0, '#182238'],
      [0.28, '#2d3b5a'],
      [0.45, '#5b5878'],
      [0.5, '#7e6e8a'],
      [0.55, '#595570'],
      [1, '#2f3448'],
    ] as const)
      lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    // Cold arctic horizon afterglow (violet-rose).
    const rg = g.createRadialGradient(64, 62, 0, 64, 62, 54);
    rg.addColorStop(0, 'rgba(196,136,162,.52)');
    rg.addColorStop(0.55, 'rgba(132,102,148,.28)');
    rg.addColorStop(1, 'rgba(132,102,148,0)');
    g.fillStyle = rg;
    g.fillRect(0, 12, 140, 96);
    // High slate cloud ribbons.
    for (let i = 0; i < 48; i++) {
      const x = R.rr(0, 256);
      const y = R.rr(8, 60);
      for (const ox of [0, -256]) {
        g.fillStyle = `rgba(${R.rnd() > 0.45 ? '118,116,148' : '30,38,58'},${R.rr(0.2, 0.45)})`;
        g.fillRect(x + ox, y, R.rr(26, 88), R.rr(2, 6));
      }
    }
  },
  photo: 'sky',
});
