/**
 * Texture recipes for Grid (Black Ops 1's `mp_duga`, the snowy Soviet radar & substation facility
 * near Pripyat): `gr_*` ids. Photos are Poly Haven CC0 (`assets/textures`); shared snow, concrete,
 * plaster, tile, console, pine and mountain recipes come from summit / bo-common / core.
 * Owner: the grid map.
 */
import { blotch, grain, stencilText, streaks } from '../developer';
import { registerTexture } from '../textures';

/** Weathered Soviet ochre-grey brick & cinderblock (Pump House, Substation walls, Hangar base). */
registerTexture('gr_brick', {
  w: 64,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#8c8476', 0.08);
    g.fillStyle = 'rgba(44,40,36,.65)';
    for (let y = 0; y < h; y += 8) {
      g.fillRect(0, y, w, 1);
      const off = ((y / 8) % 2) * 8;
      for (let x = off; x < w; x += 16) g.fillRect(x, y, 1, 8);
    }
    blotch(g, R, w, h, 14, '#c8ccd2', 0.25, 2, 7);
    streaks(g, R, w, 0, 8, 18, 0.22, '50,48,44');
  },
  photos: ['concrete_block_wall_02'],
  photo: (c) =>
    c.fromPhoto('concrete_block_wall_02', {
      filter: 'sepia(.25) saturate(.65) brightness(.95) contrast(1.08)',
      over: (g, w, h) => {
        for (let i = 0; i < 40; i++) {
          g.fillStyle = `rgba(224,230,238,${c.rr(0.08, 0.22)})`;
          g.fillRect(c.rr(0, w), c.rr(0, h), c.rr(8, 28), c.rr(3, 8));
        }
      },
    }),
});

/** Dark olive-charcoal high-voltage transformer casing with vertical cooling radiator fins. */
registerTexture('gr_transformer', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#3c423c', 0.08);
    for (let x = 2; x < w; x += 4) {
      g.fillStyle = '#242824';
      g.fillRect(x, 3, 1, h - 6);
      g.fillStyle = '#565e56';
      g.fillRect(x + 1, 3, 1, h - 6);
    }
    g.fillStyle = '#2e322e';
    g.fillRect(0, 0, w, 3);
    g.fillRect(0, h - 3, w, 3);
    blotch(g, R, w, h, 6, '#705038', 0.28, 2, 6);
  },
  photos: ['box_profile_metal_sheet'],
  photo: (c) =>
    c.fromPhoto('box_profile_metal_sheet', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'hue-rotate(-40deg) saturate(.3) brightness(.52) contrast(1.25)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(24,28,24,.75)';
        g.fillRect(0, 0, w, 14);
        g.fillRect(0, h - 14, w, 14);
        g.fillStyle = 'rgba(180,150,50,.45)';
        g.fillRect(0, h - 22, w, 5);
      },
    }),
});

/** Soviet substation switchgear panel: olive-grey steel cabinet with meters, breakers & gauges. */
registerTexture('gr_switchgear', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#5a625c', 0.06);
    for (let col = 0; col < 2; col++) {
      const x = 3 + col * 31;
      g.strokeStyle = '#2a302c';
      g.lineWidth = 1;
      g.strokeRect(x, 3, 27, 58);
      // Analog voltmeters across top.
      for (let i = 0; i < 3; i++) {
        g.fillStyle = '#1a1e1c';
        g.fillRect(x + 3 + i * 8, 7, 6, 6);
        g.fillStyle = '#dcd8c8';
        g.fillRect(x + 4 + i * 8, 8, 4, 4);
      }
      // Indicator lamps & breaker switches.
      for (let i = 0; i < 4; i++) {
        g.fillStyle = i % 2 === 0 ? '#c83c2c' : '#409e54';
        g.fillRect(x + 4 + i * 5, 18, 2, 2);
      }
      g.fillStyle = '#2e3430';
      for (let y = 26; y < 56; y += 7) g.fillRect(x + 4, y, 19, 4);
    }
  },
  photos: ['blue_metal_plate'],
  photo: (c) =>
    c.fromPhoto('blue_metal_plate', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'hue-rotate(-70deg) saturate(.3) brightness(.72)',
      over: (g, w, h) => {
        g.globalAlpha = 0.88;
        g.imageSmoothingEnabled = false;
        g.drawImage(c.base, 0, 0, w, h);
        g.globalAlpha = 1;
      },
    }),
});

/** Dark industrial slate/tar roof panels lightly dusted with winter snow. */
registerTexture('gr_roofSlate', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#464a50', 0.08);
    g.fillStyle = 'rgba(24,26,30,.55)';
    for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h);
    blotch(g, R, w, h, 14, '#d8dee6', 0.4, 3, 12);
  },
  photos: ['grey_roof_01'],
  photo: (c) =>
    c.fromPhoto('grey_roof_01', {
      filter: 'grayscale(.65) brightness(.78) contrast(1.12)',
      over: (g, w, h) => {
        for (let i = 0; i < 55; i++) {
          g.fillStyle = `rgba(232,238,246,${c.rr(0.15, 0.45)})`;
          g.beginPath();
          g.ellipse(c.rr(0, w), c.rr(0, h), c.rr(8, 30), c.rr(4, 14), c.rr(-0.3, 0.3), 0, 7);
          g.fill();
        }
      },
    }),
});

/** Muddy, snow-rutted Soviet asphalt road (the east-west Main Road). */
registerTexture('gr_road', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#5a5e62', 0.09);
    // Dark muddy tyre tracks along x, snow piled on the shoulders.
    g.fillStyle = 'rgba(34,32,30,.55)';
    g.fillRect(0, 14, w, 10);
    g.fillRect(0, 40, w, 10);
    blotch(g, R, w, h, 24, '#dce2ea', 0.55, 2, 10);
  },
  photos: ['asphalt_snow'],
  photo: (c) =>
    c.fromPhoto('asphalt_snow', {
      filter: 'saturate(.45) brightness(.86) contrast(1.15)',
      over: (g, w, h) => {
        // Longitudinal dark vehicle ruts.
        g.fillStyle = 'rgba(34,32,30,.38)';
        g.fillRect(0, h * 0.22, w, h * 0.14);
        g.fillRect(0, h * 0.64, w, h * 0.14);
      },
    }),
});

/** Worn Soviet industrial concrete interior floor (Control, Lab, Boiler Shed). */
registerTexture('gr_floor', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#7e8284', 0.07);
    g.fillStyle = 'rgba(40,42,44,.45)';
    for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);
    blotch(g, R, w, h, 10, '#5a5e60', 0.35, 3, 10);
  },
  photos: ['concrete_floor_worn_001'],
  photo: (c) => c.fromPhoto('concrete_floor_worn_001', { filter: 'saturate(.4) brightness(.92)' }),
});

/** Massive alpha-cut steel lattice grid for the Duga-1 Over-the-Horizon Radar array. */
registerTexture('gr_duga', {
  w: 64,
  h: 128,
  posterize: false,
  draw(g, w, h) {
    g.clearRect(0, 0, w, h);
    // Heavy vertical support columns + cross-bracing bays.
    g.fillStyle = '#50565c';
    g.fillRect(0, 0, 4, h);
    g.fillRect(w - 4, 0, 4, h);
    g.fillRect(w / 2 - 2, 0, 3, h);
    // Horizontal dipole catwalk girders.
    g.fillStyle = '#626a72';
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 2);
    // Diagonal X-truss steel bars.
    g.strokeStyle = '#484e54';
    g.lineWidth = 1.5;
    for (let y = 0; y < h; y += 16) {
      g.beginPath();
      g.moveTo(2, y);
      g.lineTo(w / 2, y + 16);
      g.moveTo(w / 2, y);
      g.lineTo(2, y + 16);
      g.moveTo(w / 2, y);
      g.lineTo(w - 2, y + 16);
      g.moveTo(w - 2, y);
      g.lineTo(w / 2, y + 16);
      g.stroke();
    }
    // Fine vertical dipole wire curtain across the front.
    g.fillStyle = 'rgba(130,138,146,.55)';
    for (let x = 8; x < w; x += 6) g.fillRect(x, 0, 1, h);
  },
  photo: 'none',
});

/** Soviet high-voltage danger sign ("ОПАСНО / 220 КВ" with red lightning bolt). */
registerTexture('gr_danger', {
  w: 64,
  h: 40,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#e2c852', 0.06);
    g.strokeStyle = '#1c1c1c';
    g.lineWidth = 2;
    g.strokeRect(2, 2, w - 4, h - 4);
    stencilText(g, ['ОПАСНО', '220 КВ'], 6, 15, [10, 9], '#1c1c1c');
    // Red lightning bolt on the right.
    g.fillStyle = '#b8241c';
    g.beginPath();
    g.moveTo(52, 6);
    g.lineTo(44, 20);
    g.lineTo(50, 20);
    g.lineTo(46, 34);
    g.lineTo(56, 18);
    g.lineTo(50, 18);
    g.closePath();
    g.fill();
  },
  photo: 'small',
});

/** Weathered Soviet red five-pointed star emblem (West Arch Hangar concrete portal). */
registerTexture('gr_star', {
  w: 64,
  h: 64,
  wrap: false,
  posterize: false,
  draw(g, w, h) {
    g.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2 + 2;
    const ro = 24;
    const ri = 9.5;
    g.fillStyle = '#8e2420';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? ro : ri;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
    g.strokeStyle = '#5a1614';
    g.lineWidth = 2;
    g.stroke();
  },
  photo: 'none',
});

/** Carved Soviet stone monument plaque reading "ПРИПЯТЬ" (East Woods landmark). */
registerTexture('gr_pripyat', {
  w: 64,
  h: 32,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#94928c', 0.08);
    g.strokeStyle = '#585650';
    g.lineWidth = 2;
    g.strokeRect(2, 2, w - 4, h - 4);
    stencilText(g, ['ПРИПЯТЬ', '1968'], 7, 15, [9, 8], '#363430');
  },
  photos: ['stone_wall'],
  photo: (c) =>
    c.fromPhoto('stone_wall', {
      w: 256,
      h: 128,
      tile: 128,
      filter: 'grayscale(.7) brightness(.95)',
      over: (g, w, h) => {
        g.globalAlpha = 0.78;
        g.imageSmoothingEnabled = false;
        g.drawImage(c.base, 0, 0, w, h);
        g.globalAlpha = 1;
      },
    }),
});

/** Soviet military aerodynamics poster (aircraft nuclear drop schematic, South Building trivia). */
registerTexture('gr_poster', {
  w: 64,
  h: 48,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#dfd8c4', 0.05);
    g.strokeStyle = '#2c2c2c';
    g.lineWidth = 1.5;
    g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = '#9c2c24';
    g.fillRect(4, 4, w - 8, 6);
    // Trajectory curve & shockwave rings.
    g.strokeStyle = '#204060';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(10, 16);
    g.quadraticCurveTo(36, 18, 46, 38);
    g.stroke();
    g.strokeStyle = '#b43428';
    g.beginPath();
    g.arc(46, 38, 6, Math.PI, 0);
    g.stroke();
    g.fillStyle = '#2e3438';
    g.fillRect(8, 14, 12, 3);
    g.fillRect(12, 12, 4, 7);
  },
  photo: 'small',
});

/** Soviet analog wall clock (North Building Lab room near Domination A). */
registerTexture('gr_clock', {
  w: 32,
  h: 32,
  wrap: false,
  posterize: false,
  draw(g, w, h) {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#383c40';
    g.beginPath();
    g.arc(16, 16, 14, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e6e2d6';
    g.beginPath();
    g.arc(16, 16, 11.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#202224';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      g.fillRect(Math.round(15.5 + Math.cos(a) * 9), Math.round(15.5 + Math.sin(a) * 9), 1.5, 1.5);
    }
    g.strokeStyle = '#181a1c';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(16, 16);
    g.lineTo(16, 8);
    g.moveTo(16, 16);
    g.lineTo(22, 19);
    g.stroke();
  },
  photo: 'none',
});

// ----- skies (dome textures; the horizon sits at the middle) -----

/** Early-evening Ukrainian winter sky: overcast slate clouds with a low pale amber sun setting west. */
registerTexture('gr_skyWinter', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [
      [0, '#4a5c72'],
      [0.28, '#7a8a9c'],
      [0.45, '#b6bec6'],
      [0.5, '#d8d4ce'],
      [0.55, '#b8bec6'],
      [1, '#7e8894'],
    ] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    // Low setting winter sun glow in the west behind the Duga radar wall.
    const rg = g.createRadialGradient(192, 62, 0, 192, 62, 52);
    rg.addColorStop(0, 'rgba(248,224,186,.72)');
    rg.addColorStop(0.45, 'rgba(226,196,164,.32)');
    rg.addColorStop(1, 'rgba(226,196,164,0)');
    g.fillStyle = rg;
    g.fillRect(130, 14, 126, 94);
    // Heavy flat winter stratus clouds.
    for (let i = 0; i < 54; i++) {
      const x = R.rr(0, 256);
      const y = R.rr(10, 62);
      for (const ox of [0, -256]) {
        g.fillStyle = `rgba(${R.rnd() > 0.45 ? '220,224,230' : '96,106,118'},${R.rr(0.16, 0.38)})`;
        g.fillRect(x + ox, y, R.rr(24, 88), R.rr(2, 7));
      }
    }
  },
  photo: 'sky',
});

/** Crisp Soviet winter night: deep indigo overhead, cold moonlit stratus clouds, faint horizon haze. */
registerTexture('gr_skyNight', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [
      [0, '#0c1220'],
      [0.32, '#1a2438'],
      [0.48, '#303c52'],
      [0.52, '#3a465c'],
      [0.6, '#263042'],
      [1, '#141a26'],
    ] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    // Cold pale moon halo.
    const rg = g.createRadialGradient(72, 34, 0, 72, 34, 34);
    rg.addColorStop(0, 'rgba(216,230,248,.65)');
    rg.addColorStop(0.4, 'rgba(140,168,204,.22)');
    rg.addColorStop(1, 'rgba(140,168,204,0)');
    g.fillStyle = rg;
    g.fillRect(36, 0, 72, 72);
    // Stars and night cloud bands.
    g.fillStyle = 'rgba(220,232,248,.6)';
    for (let i = 0; i < 40; i++) g.fillRect(R.rr(0, 256) | 0, R.rr(2, 42) | 0, 1, 1);
    for (let i = 0; i < 42; i++) {
      const x = R.rr(0, 256);
      const y = R.rr(16, 62);
      for (const ox of [0, -256]) {
        g.fillStyle = `rgba(${R.rnd() > 0.5 ? '70,84,108' : '20,26,38'},${R.rr(0.18, 0.4)})`;
        g.fillRect(x + ox, y, R.rr(28, 92), R.rr(2, 6));
      }
    }
  },
  photo: 'sky',
});
