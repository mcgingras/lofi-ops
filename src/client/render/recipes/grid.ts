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

/** Weathered Soviet five-pointed star emblem (West Arch Hangar concrete portal & Pripyat monument). */
registerTexture('gr_star', {
  w: 64,
  h: 64,
  wrap: false,
  posterize: false,
  draw(g, w, h) {
    g.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2 + 2;
    const ro = 25;
    const ri = 10;
    // Recessed concrete shadow bevel + weathered dark Soviet crimson-charcoal relief (step_8.png).
    g.fillStyle = 'rgba(28,30,28,.45)';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? ro : ri;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = cx + 1.5 + Math.cos(a) * r;
      const y = cy + 1.5 + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    g.fillStyle = '#5e2a24';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? ro - 1 : ri - 0.5;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    g.strokeStyle = '#381a18';
    g.lineWidth = 2;
    g.stroke();
  },
  photo: 'none',
});

/** Carved Soviet concrete lintel sign reading "ПРИПЯТЬ" (cantilevered Pripyat monument, step_29_shot_2.png). */
registerTexture('gr_pripyat', {
  w: 96,
  h: 32,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#9e9c96', 0.08);
    g.strokeStyle = '#585650';
    g.lineWidth = 2;
    g.strokeRect(2, 2, w - 4, h - 4);
    stencilText(g, ['ПРИПЯТЬ'], 8, 21, [14], '#2e2d2a');
    streaks(g, R, w, 0, 10, 16, 0.2, '60,58,54');
  },
  photos: ['stone_wall'],
  photo: (c) =>
    c.fromPhoto('stone_wall', {
      w: 256,
      h: 96,
      tile: 96,
      filter: 'grayscale(.75) brightness(.96)',
      over: (g, w, h) => {
        g.globalAlpha = 0.82;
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

/** 2F Control Room Soviet mainframe rack: red-rimmed upper reel/dial bays + steel cabinet (step_18_shot_2.png). */
registerTexture('gr_mainframe', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#6e7274', 0.06);
    for (let col = 0; col < 2; col++) {
      const x = 2 + col * 31;
      // Crimson-red upper tape/dial bay bezel.
      g.fillStyle = '#7e2a24';
      g.fillRect(x, 3, 29, 22);
      g.strokeStyle = '#3c1412';
      g.lineWidth = 1;
      g.strokeRect(x + 0.5, 3.5, 28, 21);
      // Twin circular tape reels / orange-rimmed dials inside each unit.
      for (const cx of [x + 8, x + 21]) {
        g.fillStyle = '#241a18';
        g.beginPath();
        g.arc(cx, 14, 5.5, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#c86442';
        g.lineWidth = 1.2;
        g.stroke();
        g.fillStyle = '#9aa0a4';
        g.beginPath();
        g.arc(cx, 14, 2, 0, Math.PI * 2);
        g.fill();
      }
      // Indicator LED strip below dials.
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 3 === 0 ? '#e8c458' : i % 2 === 0 ? '#50b868' : '#c84032';
        g.fillRect(x + 3 + i * 4, 27, 2, 2);
      }
      // Grey steel lower cabinet doors with louver vents.
      g.fillStyle = '#565c60';
      g.fillRect(x + 1, 32, 27, 29);
      g.strokeStyle = '#2a2e30';
      g.strokeRect(x + 1.5, 32.5, 26, 28);
      g.fillStyle = '#363a3e';
      for (let y = 36; y < 58; y += 4) g.fillRect(x + 4, y, 21, 1.5);
    }
  },
  photos: ['blue_metal_plate'],
  photo: (c) =>
    c.fromPhoto('blue_metal_plate', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'grayscale(.7) brightness(.75)',
      over: (g, w, h) => {
        g.globalAlpha = 0.92;
        g.imageSmoothingEnabled = false;
        g.drawImage(c.base, 0, 0, w, h);
        g.globalAlpha = 1;
      },
    }),
});

/** Glowing blue backlit radar & telemetry wall map board (2F Control Room, step_18_shot_2.png). */
registerTexture('gr_wallMap', {
  w: 96,
  h: 48,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#c8c4b6', 0.05);
    g.strokeStyle = '#4a4c4e';
    g.lineWidth = 2;
    g.strokeRect(1, 1, w - 2, h - 2);
    // Left warm-lit status chart + right bright blue backlit Soviet strategic radar map.
    g.fillStyle = '#d4d0be';
    g.fillRect(5, 5, 26, h - 10);
    g.fillStyle = '#5c6670';
    for (let y = 9; y < h - 9; y += 5) g.fillRect(8, y, 19, 2);
    // Glowing blue map screen.
    const lg = g.createLinearGradient(34, 5, 34, h - 5);
    lg.addColorStop(0, '#5a9ce8');
    lg.addColorStop(0.5, '#3b78cc');
    lg.addColorStop(1, '#2658a4');
    g.fillStyle = lg;
    g.fillRect(34, 5, 57, h - 10);
    // Map grid lines & radar sweep arcs.
    g.strokeStyle = 'rgba(184,224,255,.45)';
    g.lineWidth = 1;
    for (let x = 44; x < 90; x += 10) {
      g.beginPath();
      g.moveTo(x, 5);
      g.lineTo(x, h - 5);
      g.stroke();
    }
    for (let y = 14; y < h - 6; y += 10) {
      g.beginPath();
      g.moveTo(34, y);
      g.lineTo(91, y);
      g.stroke();
    }
    g.strokeStyle = 'rgba(220,242,255,.8)';
    g.beginPath();
    g.arc(62, 26, 12, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(62, 26, 6, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#ff6848';
    g.fillRect(61, 25, 3, 3);
    g.fillRect(75, 16, 2, 2);
  },
  photo: 'small',
});

/** Yellow-brown vertical rectangular ceramic facade tiles (South Complex exterior, step_16_shot_4.png & step_18_shot_3.png). */
registerTexture('gr_tanTile', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#a69674', 0.08);
    // Narrow vertical rectangular tiles with dark mortar lines.
    g.fillStyle = 'rgba(54,48,38,.55)';
    for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);
    blotch(g, R, w, h, 14, '#7a6c52', 0.25, 3, 9);
    blotch(g, R, w, h, 8, '#d4dce4', 0.22, 3, 8);
    streaks(g, R, w, 0, 8, 22, 0.2, '48,42,34');
  },
  photos: ['stone_tiles'],
  photo: (c) =>
    c.fromPhoto('stone_tiles', {
      filter: 'sepia(.52) saturate(.78) brightness(.96) contrast(1.1)',
      over: (g, w, h) => {
        // Vertical rectangular Soviet facade tile grid.
        g.fillStyle = 'rgba(46,40,30,.38)';
        for (let x = 0; x < w; x += 14) g.fillRect(x, 0, 2, h);
        for (let y = 0; y < h; y += 42) g.fillRect(0, y, w, 2);
        // Subtle frost dusting along mortar ledges.
        for (let i = 0; i < 24; i++) {
          g.fillStyle = `rgba(222,228,236,${c.rr(0.08, 0.18)})`;
          g.fillRect(c.rr(0, w), c.rr(0, h), c.rr(8, 24), c.rr(3, 7));
        }
      },
    }),
});

/** Green-wainscoted Soviet institutional interior plaster (South 1F hallway & 2F East Office, step_18_shot_5.png & step_53_shot_5.png). */
registerTexture('gr_wainscot', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    // Upper weathered cream-grey plaster.
    grain(g, R, 0, 0, w, 30, '#c2c4bc', 0.06);
    streaks(g, R, w, 0, 8, 16, 0.18, '80,72,62');
    // Dark green-grey dado trim stripe.
    g.fillStyle = '#4e6258';
    g.fillRect(0, 29, w, 2);
    // Lower institutional sage-mint green paint.
    grain(g, R, 0, 31, w, 29, '#769284', 0.06);
    blotch(g, R, w, h, 10, '#5a7266', 0.25, 3, 9);
    // Dark scuffed baseboard.
    g.fillStyle = '#3c423e';
    g.fillRect(0, 60, w, 4);
  },
  photos: ['painted_plaster_wall'],
  photo: (c) =>
    c.fromPhoto('painted_plaster_wall', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'saturate(.25) brightness(.95)',
      over: (g, w, h) => {
        // Lower green wainscot band + dark dado rail + scuffed kickboard.
        g.fillStyle = 'rgba(92,130,112,.58)';
        g.fillRect(0, h * 0.48, w, h * 0.46);
        g.fillStyle = 'rgba(54,74,64,.75)';
        g.fillRect(0, h * 0.47, w, 5);
        g.fillStyle = 'rgba(42,46,44,.75)';
        g.fillRect(0, h * 0.94, w, h * 0.06);
      },
    }),
});

/** Glowing green backlit Soviet "ВЫХОД" exit sign (South 1F Hallway, step_18_shot_5.png). */
registerTexture('gr_exit', {
  w: 64,
  h: 24,
  wrap: false,
  draw(g, w, h) {
    g.fillStyle = '#1e2824';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2d8a52';
    g.fillRect(3, 3, w - 6, h - 6);
    g.strokeStyle = '#98eab4';
    g.lineWidth = 1;
    g.strokeRect(4.5, 4.5, w - 9, h - 9);
    stencilText(g, ['ВЫХОД'], 10, 16, [11], '#ecfff2');
  },
  photo: 'small',
});

/** Backlit Soviet "ОСВЕЖАТЬ" drink vending machine (South 1F Hallway, step_18_shot_5.png). */
registerTexture('gr_vending', {
  w: 64,
  h: 96,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#cfd2cc', 0.05);
    g.strokeStyle = '#5c605e';
    g.lineWidth = 2;
    g.strokeRect(2, 2, w - 4, h - 4);
    // Backlit amber-cream marquee glass reading "ОСВЕЖАТЬ".
    const lg = g.createLinearGradient(6, 6, 6, 36);
    lg.addColorStop(0, '#c8a66c');
    lg.addColorStop(0.5, '#e6d2a4');
    lg.addColorStop(1, '#a68854');
    g.fillStyle = lg;
    g.fillRect(6, 6, w - 12, 30);
    g.strokeStyle = '#3c3428';
    g.lineWidth = 1.5;
    g.strokeRect(6, 6, w - 12, 30);
    stencilText(g, ['ОСВЕЖАТЬ'], 8, 22, [9], '#f8f2e2');
    // Left service door + right glass dispenser bay & coin slots.
    g.strokeStyle = '#6c706e';
    g.strokeRect(6, 40, 22, 48);
    g.fillStyle = '#383c3c';
    g.fillRect(32, 42, 24, 24);
    g.fillStyle = '#666c6e';
    g.fillRect(34, 44, 20, 18);
    g.fillStyle = '#242628';
    g.fillRect(32, 72, 24, 14);
  },
  photo: 'small',
});

/** Pale grey-cream horizontal venetian window blinds (2F East Office, step_53_shot_5.png). */
registerTexture('gr_blinds', {
  w: 64,
  h: 64,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#c4c6be', 0.04);
    g.fillStyle = '#848882';
    for (let y = 3; y < h - 2; y += 4) g.fillRect(2, y, w - 4, 1);
    g.fillStyle = '#dcdfd8';
    for (let y = 4; y < h - 2; y += 4) g.fillRect(2, y, w - 4, 1);
    // Vertical blind cords & frame border.
    g.fillStyle = '#6c706a';
    g.fillRect(14, 2, 1, h - 4);
    g.fillRect(w - 15, 2, 1, h - 4);
    g.strokeStyle = '#5c5e5a';
    g.lineWidth = 2;
    g.strokeRect(1, 1, w - 2, h - 2);
  },
  photo: 'small',
});

/** Cork office bulletin board pinned with notices, blueprints & papers (2F East Office, step_18_shot_4.png). */
registerTexture('gr_bulletin', {
  w: 64,
  h: 40,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#8c6e4a', 0.08);
    g.strokeStyle = '#483422';
    g.lineWidth = 2;
    g.strokeRect(1, 1, w - 2, h - 2);
    // Pinned paper notices & maps.
    const papers: [number, number, number, number, string][] = [
      [6, 6, 12, 14, '#e2dfd4'],
      [21, 5, 16, 12, '#d4d8d2'],
      [40, 7, 14, 16, '#ebe7da'],
      [10, 22, 14, 11, '#d8d2c0'],
      [28, 20, 11, 13, '#e6e2d6'],
    ];
    for (const [x, y, pw, ph, col] of papers) {
      g.fillStyle = col;
      g.fillRect(x, y, pw, ph);
      g.fillStyle = 'rgba(60,64,68,.45)';
      g.fillRect(x + 2, y + 3, pw - 4, 1.5);
      g.fillRect(x + 2, y + 6, pw - 5, 1.5);
      g.fillStyle = '#b03428';
      g.fillRect(x + pw / 2 - 1, y + 1, 2, 2);
    }
  },
  photo: 'small',
});

/** Dark warm vertical-grooved Soviet office wood paneling (2F East Office end wall, step_53_shot_5.png). */
registerTexture('gr_woodPanel', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#5c3c28', 0.08);
    g.fillStyle = 'rgba(28,16,10,.6)';
    for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h);
    g.fillStyle = 'rgba(128,88,58,.22)';
    for (let x = 1; x < w; x += 8) g.fillRect(x, 0, 1, h);
  },
  photos: ['brown_planks_05'],
  photo: (c) =>
    c.fromPhoto('brown_planks_05', {
      filter: 'sepia(.35) saturate(.9) brightness(.65) contrast(1.15)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(24,14,8,.45)';
        for (let x = 0; x < w; x += 24) g.fillRect(x, 0, 2, h);
      },
    }),
});

/** Double pale olive-green Soviet steel exterior doors with twin vertical slit windows (step_18_shot_3.png). */
registerTexture('gr_greenDoor', {
  w: 64,
  h: 64,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#78886e', 0.06);
    g.strokeStyle = '#384234';
    g.lineWidth = 2;
    g.strokeRect(1, 1, w - 2, h - 2);
    // Center double-door seam.
    g.fillStyle = '#2e362a';
    g.fillRect(w / 2 - 1, 2, 2, h - 4);
    // Twin vertical white-framed narrow vision slits.
    for (const sx of [w / 2 - 11, w / 2 + 5]) {
      g.fillStyle = '#d4d8d2';
      g.fillRect(sx, 14, 6, 16);
      g.fillStyle = '#283034';
      g.fillRect(sx + 1, 15, 4, 14);
    }
    streaks(g, R, w, 0, 8, 20, 0.18, '42,46,38');
  },
  photos: ['painted_plaster_wall'],
  photo: (c) =>
    c.fromPhoto('painted_plaster_wall', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'hue-rotate(60deg) saturate(.42) brightness(.72)',
      over: (g, w, h) => {
        g.globalAlpha = 0.88;
        g.imageSmoothingEnabled = false;
        g.drawImage(c.base, 0, 0, w, h);
        g.globalAlpha = 1;
      },
    }),
});

/** Worn concrete Control Room floor with faded yellow industrial safety guide stripe (step_18_shot_2.png). */
registerTexture('gr_floorStriped', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#7c8082', 0.07);
    g.fillStyle = 'rgba(40,42,44,.4)';
    for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);
    g.fillStyle = 'rgba(202,176,72,.7)';
    g.fillRect(w / 2 - 2, 0, 4, h);
  },
  photos: ['concrete_floor_worn_001'],
  photo: (c) =>
    c.fromPhoto('concrete_floor_worn_001', {
      filter: 'saturate(.4) brightness(.9)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(206,180,74,.52)';
        g.fillRect(w * 0.47, 0, w * 0.06, h);
      },
    }),
});

/** Concrete North 1F vehicle/service corridor floor with dual muddy tire tracks (step_53_shot_3.png). */
registerTexture('gr_floorTracks', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#74787a', 0.08);
    g.fillStyle = 'rgba(32,30,28,.55)';
    g.fillRect(0, 14, w, 8);
    g.fillRect(0, 42, w, 8);
    g.fillStyle = 'rgba(56,54,52,.45)';
    for (let x = 0; x < w; x += 4) {
      g.fillRect(x, 15, 2, 6);
      g.fillRect(x, 43, 2, 6);
    }
  },
  photos: ['concrete_floor_worn_001'],
  photo: (c) =>
    c.fromPhoto('concrete_floor_worn_001', {
      filter: 'saturate(.35) brightness(.84) contrast(1.12)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(30,28,26,.46)';
        g.fillRect(0, h * 0.2, w, h * 0.14);
        g.fillRect(0, h * 0.66, w, h * 0.14);
        g.fillStyle = 'rgba(20,18,16,.32)';
        for (let x = 0; x < w; x += 12) {
          g.fillRect(x, h * 0.21, 6, h * 0.12);
          g.fillRect(x + 4, h * 0.67, 6, h * 0.12);
        }
      },
    }),
});

/** Frosty vertical-grooved concrete block wall for the tight Pump House pipe room (step_29_shot_3.png). */
registerTexture('gr_pipeWall', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#848882', 0.08);
    g.fillStyle = 'rgba(38,40,36,.6)';
    for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);
    // Heavy white frost patches along lower walls.
    blotch(g, R, w, h, 22, '#dce4ec', 0.45, 3, 10);
  },
  photos: ['concrete_block_wall_02'],
  photo: (c) =>
    c.fromPhoto('concrete_block_wall_02', {
      filter: 'saturate(.45) brightness(.88) contrast(1.15)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(34,38,34,.38)';
        for (let x = 0; x < w; x += 18) g.fillRect(x, 0, 2, h);
        for (let i = 0; i < 36; i++) {
          g.fillStyle = `rgba(226,234,242,${c.rr(0.14, 0.34)})`;
          g.fillRect(c.rr(0, w), c.rr(h * 0.45, h), c.rr(8, 28), c.rr(5, 16));
        }
      },
    }),
});

/** Coiled alpha-cut concertina razor wire atop substation concrete blast walls (step_18_shot_1.png & step_29_shot_5.png). */
registerTexture('gr_razorWire', {
  w: 64,
  h: 32,
  posterize: false,
  draw(g, w, h) {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#4c5258';
    g.lineWidth = 1.5;
    // Overlapping coiled wire loops.
    for (let cx = 6; cx < w; cx += 10) {
      g.beginPath();
      g.ellipse(cx, h * 0.56, 7.5, 10.5, 0.15, 0, Math.PI * 2);
      g.stroke();
    }
    g.strokeStyle = '#8a929a';
    g.lineWidth = 1;
    for (let cx = 11; cx < w; cx += 10) {
      g.beginPath();
      g.ellipse(cx, h * 0.52, 6.5, 9.5, -0.15, 0, Math.PI * 2);
      g.stroke();
    }
    // Support base wire.
    g.fillStyle = '#3c4044';
    g.fillRect(0, h - 3, w, 2);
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
