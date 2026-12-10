/**
 * Texture recipes for Crisis (`cs_*` ids, see src/shared/maps/crisis.ts): Cuban coastal sand,
 * wet beach shoreline, turquoise Caribbean shallows, weathered coastal bunker concrete, tropical
 * sun-bleached colonial stucco plaster, terracotta clay roof & floor tiles, industrial chimney
 * brick, coopered-wood water silo staves, horizontal fuel tank skin, military camo netting, white
 * landing-craft star stencil, Cuban revolutionary wall graffiti, yellow bunker hazard sign,
 * industrial steel grid windows, the Cuban flag, coastal jungle hills backdrop, and the two
 * Caribbean skies (bright coastal day and golden Cuban sunset).
 * Photos: existing Poly Haven CC0 set in assets/textures (no new downloads).
 */
import { blotch, grain, streaks, type Rand } from '../developer';
import { registerTexture } from '../textures';

/** Pale tropical Cuban beach sand with shell flecks and wind ripples. */
registerTexture('cs_sand', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#d6c6a2', 0.08);
    blotch(g, R, w, h, 14, '#c0ae88', 0.35, 3, 12);
    blotch(g, R, w, h, 8, '#e8dcc0', 0.35, 2, 8);
    g.fillStyle = 'rgba(160,142,108,.22)';
    for (let i = 0; i < 18; i++) g.fillRect(R.rr(0, w), R.rr(0, h), R.rr(8, 22), 1);
  },
  photos: ['coast_sand_04'],
  photo: (c) =>
    c.fromPhoto('coast_sand_04', {
      filter: 'sepia(.28) saturate(.85) brightness(1.12) contrast(.92)',
      over: (g, w, h) => {
        g.filter = 'blur(8px)';
        for (let i = 0; i < 14; i++) {
          g.fillStyle = i % 2 ? `rgba(242,232,206,${c.rr(0.12, 0.24)})` : `rgba(164,146,112,${c.rr(0.12, 0.24)})`;
          g.beginPath();
          g.ellipse(c.rr(0, w), c.rr(0, h), c.rr(28, 86), c.rr(14, 42), c.rr(-0.3, 0.3), 0, 7);
          g.fill();
        }
        g.filter = 'none';
      },
    }),
});

/** Damp dark shoreline sand and seaweed-stained beach edge. */
registerTexture('cs_wetSand', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#9a8c6c', 0.09);
    blotch(g, R, w, h, 14, '#6e6a4a', 0.45, 3, 12);
    blotch(g, R, w, h, 8, '#b4a684', 0.3, 2, 8);
  },
  photos: ['coast_sand_04'],
  photo: (c) =>
    c.fromPhoto('coast_sand_04', {
      filter: 'sepia(.45) saturate(.75) hue-rotate(8deg) brightness(.72) contrast(1.08)',
      over: (g, w, h) => {
        g.filter = 'blur(7px)';
        for (let i = 0; i < 16; i++) {
          g.fillStyle = i % 3 ? `rgba(74,82,52,${c.rr(0.16, 0.3)})` : `rgba(128,112,84,${c.rr(0.14, 0.28)})`;
          g.beginPath();
          g.ellipse(c.rr(0, w), c.rr(0, h), c.rr(24, 72), c.rr(14, 44), c.rr(0, 3), 0, 7);
          g.fill();
        }
        g.filter = 'none';
      },
    }),
});

/** Turquoise Caribbean coastal water with sunlit ripples and light foam streaks. */
registerTexture('cs_water', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#2c888c', 0.05);
    blotch(g, R, w, h, 12, '#1e6e76', 0.45, 4, 14);
    blotch(g, R, w, h, 10, '#44a8a4', 0.35, 3, 10);
    g.fillStyle = 'rgba(218,244,242,.42)';
    for (let i = 0; i < 28; i++) g.fillRect(R.rr(0, w), R.rr(0, h), R.rr(5, 16), 1);
  },
  photos: ['coast_sand_04'],
  photo: (c) =>
    c.fromPhoto('coast_sand_04', {
      filter: 'sepia(1) hue-rotate(142deg) saturate(1.85) brightness(.88) contrast(.78)',
      over: (g, w, h) => {
        g.filter = 'blur(5px)';
        for (let i = 0; i < 36; i++) {
          g.fillStyle = i % 3 ? `rgba(210,248,244,${c.rr(0.14, 0.34)})` : `rgba(20,96,108,${c.rr(0.16, 0.32)})`;
          g.fillRect(c.rr(0, w), c.rr(0, h), c.rr(28, 124), c.rr(2, 7));
        }
        g.filter = 'none';
      },
    }),
});

/** Brutalist coastal military bunker concrete: salt-stained, poured formwork seams, tropical moss. */
registerTexture('cs_bunker', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#8e9088', 0.08);
    g.fillStyle = 'rgba(42,46,40,.55)';
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 1, h);
    blotch(g, R, w, h, 12, '#5c6454', 0.38, 2, 10);
    streaks(g, R, w, 0, 10, 32, 0.28, '36,42,32');
  },
  photos: ['concrete_block_wall_02'],
  photo: (c) =>
    c.fromPhoto('concrete_block_wall_02', {
      filter: 'saturate(.42) sepia(.18) brightness(.94) contrast(1.12)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(34,38,34,.38)';
        for (let y = 0; y < h; y += h / 4) g.fillRect(0, y, w, 3);
        streaks(g, c, w, 0, 22, h * 0.55, 0.24, '42,50,36');
      },
    }),
});

/** Sun-bleached Cuban colonial stucco plaster: warm cream/ochre with damp streaks. */
registerTexture('cs_plaster', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#cfc0a2', 0.07);
    blotch(g, R, w, h, 14, '#a69474', 0.4, 3, 12);
    blotch(g, R, w, h, 8, '#dfd4bc', 0.35, 2, 9);
    streaks(g, R, w, 0, 10, 28, 0.22, '88,74,52');
  },
  photos: ['painted_plaster_wall'],
  photo: (c) =>
    c.fromPhoto('painted_plaster_wall', {
      filter: 'sepia(.38) saturate(.88) brightness(.96) contrast(1.06)',
      over: (g, w, h) => {
        g.filter = 'blur(6px)';
        for (let i = 0; i < 16; i++) {
          g.fillStyle = `rgba(116,96,68,${c.rr(0.12, 0.28)})`;
          g.beginPath();
          g.ellipse(c.rr(0, w), c.rr(0, h), c.rr(18, 64), c.rr(12, 48), c.rr(0, 3), 0, 7);
          g.fill();
        }
        g.filter = 'none';
        streaks(g, c, w, 0, 18, h * 0.5, 0.2, '68,58,42');
      },
    }),
});

/** Weathered Cuban terracotta clay roof tiles. */
registerTexture('cs_tiles', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 4; i++) {
        const x = (i + (r % 2) * 0.5) * (w / 4);
        const y = r * (h / 4);
        const k = R.rr(0.82, 1.08);
        g.fillStyle = `rgb(${(158 * k) | 0},${(76 * k) | 0},${(50 * k) | 0})`;
        g.fillRect(x, y, w / 4 - 1, h / 4 - 1);
      }
      g.fillStyle = 'rgba(34,16,10,.65)';
      g.fillRect(0, (r + 1) * (h / 4) - 1, w, 1);
    }
  },
  photos: ['clay_roof_tiles'],
  photo: (c) =>
    c.fromPhoto('clay_roof_tiles', {
      filter: 'sepia(.35) saturate(1.15) brightness(.86) contrast(1.08)',
      over: (g, w, h) => {
        streaks(g, c, w, 0, 14, h * 0.45, 0.22, '42,36,24');
      },
    }),
});

/** Weathered industrial chimney brick for the iconic E4 smokestack. */
registerTexture('cs_brick', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#947860', 0.08);
    g.fillStyle = 'rgba(46,38,32,.6)';
    for (let y = 0; y < h; y += 8) {
      g.fillRect(0, y, w, 1);
      for (let x = ((y / 8) % 2) * 8; x < w; x += 16) g.fillRect(x, y, 1, 8);
    }
    blotch(g, R, w, h, 10, '#6a5646', 0.4, 3, 10);
  },
  photos: ['stone_wall'],
  photo: (c) =>
    c.fromPhoto('stone_wall', {
      filter: 'sepia(.65) saturate(.95) hue-rotate(-10deg) brightness(.88) contrast(1.12)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(40,34,28,.42)';
        for (let y = 0; y < h; y += 24) {
          g.fillRect(0, y, w, 2);
          for (let x = ((y / 24) % 2) * 24; x < w; x += 48) g.fillRect(x, y, 2, 24);
        }
        streaks(g, c, w, 0, 18, h * 0.6, 0.25, '30,26,22');
      },
    }),
});

/** Packed coastal dirt convoy road with tire ruts. */
registerTexture('cs_dirtRoad', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#9a8462', 0.09);
    blotch(g, R, w, h, 14, '#766246', 0.45, 3, 11);
    g.fillStyle = 'rgba(68,54,36,.32)';
    g.fillRect(14, 0, 8, h);
    g.fillRect(42, 0, 8, h);
  },
  photos: ['dirt'],
  photo: (c) =>
    c.fromPhoto('dirt', {
      filter: 'sepia(.48) saturate(.88) brightness(.86) contrast(1.08)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(54,42,26,.22)';
        g.fillRect(w * 0.2, 0, w * 0.14, h);
        g.fillRect(w * 0.66, 0, w * 0.14, h);
      },
    }),
});

/** Worn concrete pad / bunker interior floor. */
registerTexture('cs_bunkerFloor', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#787a74', 0.08);
    blotch(g, R, w, h, 12, '#5a5c56', 0.4, 3, 12);
    g.fillStyle = 'rgba(34,36,34,.45)';
    for (let i = 0; i < w; i += 32) {
      g.fillRect(i, 0, 1, h);
      g.fillRect(0, i, w, 1);
    }
  },
  photos: ['concrete_floor_worn_001'],
  photo: (c) => c.fromPhoto('concrete_floor_worn_001', { filter: 'saturate(.45) brightness(.85) contrast(1.12)' }),
});

/** Olive military camo netting (alpha cut-out). */
registerTexture('cs_camoNet', {
  w: 64,
  h: 64,
  wrap: false,
  posterize: false,
  draw(g, w, h, R) {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(56,64,38,1)';
    g.lineWidth = 1;
    for (let i = -w; i < w * 2; i += 6) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + h, h);
      g.moveTo(i, h);
      g.lineTo(i + h, 0);
      g.stroke();
    }
    for (let i = 0; i < 95; i++) {
      const k = R.rnd();
      g.fillStyle = k < 0.4 ? '#4d5d32' : k < 0.72 ? '#6d6b42' : '#3a4228';
      g.beginPath();
      g.ellipse(R.rr(0, w), R.rr(0, h), R.rr(1.5, 4.2), R.rr(1, 2.5), R.rr(0, 3), 0, 7);
      g.fill();
    }
  },
  photo: 'none',
});

/** Cuban flag (blue/white stripes, red chevron, white five-point star) from the Crisis loading screen. */
registerTexture('cs_flag', {
  w: 64,
  h: 40,
  wrap: false,
  draw(g, w, h, R) {
    const sh = h / 5;
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 === 0 ? '#1e3e8a' : '#e6e2d6';
      g.fillRect(0, i * sh, w, sh + 0.5);
    }
    g.fillStyle = '#b42228';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w * 0.44, h / 2);
    g.lineTo(0, h);
    g.closePath();
    g.fill();
    // White star in the red triangle.
    g.fillStyle = '#f2efe4';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 2.6 : 6.4;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      g.lineTo(w * 0.16 + Math.cos(a) * r, h / 2 + Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
    // Weathering folds.
    for (let x = 0; x < w; x += 8) {
      g.fillStyle = `rgba(0,0,0,${R.rr(0.08, 0.22)})`;
      g.fillRect(x, 0, 2, h);
    }
  },
  photo: 'small',
});

/** Weathered white five-point US military star stencil for the beached amphibious landing craft. */
registerTexture('cs_whiteStar', {
  w: 64,
  h: 64,
  wrap: false,
  posterize: false,
  draw(g, w, h, R) {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(232,228,214,.92)';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 10 : 25;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = w / 2 + Math.cos(a) * r;
      const py = h / 2 + Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
    // Subtle paint wear chips over the star.
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 24; i++) {
      g.fillStyle = `rgba(0,0,0,${R.rr(0.18, 0.45)})`;
      g.fillRect(R.rr(10, 54), R.rr(10, 54), R.rr(1, 3), R.rr(1, 3));
    }
    g.globalCompositeOperation = 'source-over';
  },
  photo: 'none',
});

/** Sun-faded Cuban colonial wall graffiti ("REVOLUCION SI") for Main HQ exterior plaster. */
registerTexture('cs_graffiti', {
  w: 192,
  h: 48,
  wrap: false,
  posterize: false,
  draw(g, w, h, R) {
    g.clearRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2 + 4);
    g.rotate(-0.025);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 21px monospace';
    g.fillStyle = 'rgba(46,36,28,.82)';
    g.fillText('REVOLUCION SI', 0, 0);
    // Hand-painted underline brush stroke.
    g.fillStyle = 'rgba(132,38,30,.72)';
    g.fillRect(-74, 13, 148, 3);
    g.restore();
    // Weathering scuffs.
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 42; i++) {
      g.fillStyle = `rgba(0,0,0,${R.rr(0.15, 0.42)})`;
      g.fillRect(R.rr(8, w - 8), R.rr(8, h - 8), R.rr(1, 4), R.rr(1, 3));
    }
    g.globalCompositeOperation = 'source-over';
  },
  photo: 'none',
});

/** Cracked weathered Cuban terracotta clay floor tiles (Main 2F Cuban HQ interior). */
registerTexture('cs_terracottaFloor', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#8e5a42', 0.08);
    const s = w / 4;
    for (let ry = 0; ry < 4; ry++) {
      for (let rx = 0; rx < 4; rx++) {
        const k = R.rr(0.84, 1.12);
        g.fillStyle = `rgb(${(142 * k) | 0},${(84 * k) | 0},${(60 * k) | 0})`;
        g.fillRect(rx * s + 1, ry * s + 1, s - 2, s - 2);
      }
    }
    g.fillStyle = 'rgba(38,26,20,.65)';
    for (let i = 0; i < w; i += s) {
      g.fillRect(i, 0, 1, h);
      g.fillRect(0, i, w, 1);
    }
    blotch(g, R, w, h, 10, '#5a4234', 0.35, 3, 10);
  },
  photos: ['stone_tiles'],
  photo: (c) =>
    c.fromPhoto('stone_tiles', {
      filter: 'sepia(.78) saturate(1.35) hue-rotate(-18deg) brightness(.74) contrast(1.14)',
      over: (g, w, h) => {
        g.strokeStyle = 'rgba(32,20,14,.42)';
        g.lineWidth = 3;
        for (let i = 0; i < 4; i++) {
          const p = (i * w) / 4;
          g.beginPath();
          g.moveTo(p, 0);
          g.lineTo(p, h);
          g.moveTo(0, p);
          g.lineTo(w, p);
          g.stroke();
        }
        g.filter = 'blur(6px)';
        for (let i = 0; i < 14; i++) {
          g.fillStyle = `rgba(92,72,56,${c.rr(0.14, 0.28)})`;
          g.beginPath();
          g.ellipse(c.rr(0, w), c.rr(0, h), c.rr(16, 54), c.rr(12, 40), c.rr(0, 3), 0, 7);
          g.fill();
        }
        g.filter = 'none';
      },
    }),
});

/** Coopered weathered wooden barrel staves bound with dark riveted iron hoops (Water Silo). */
registerTexture('cs_woodSilo', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#7c6448', 0.09);
    // Vertical coopered wooden staves.
    for (let x = 0; x < w; x += 4) {
      const k = R.rr(0.82, 1.14);
      g.fillStyle = `rgb(${(118 * k) | 0},${(96 * k) | 0},${(70 * k) | 0})`;
      g.fillRect(x, 0, 3, h);
      g.fillStyle = 'rgba(32,24,16,.65)';
      g.fillRect(x + 3, 0, 1, h);
    }
    // Horizontal rusted iron tension hoops.
    for (const y of [10, 26, 42, 56]) {
      g.fillStyle = '#36322e';
      g.fillRect(0, y, w, 3);
      g.fillStyle = 'rgba(134,76,48,.48)';
      g.fillRect(0, y + 2, w, 1);
    }
    streaks(g, R, w, 0, 12, 34, 0.25, '30,26,18');
  },
  photos: ['weathered_plank_siding'],
  photo: (c) =>
    c.fromPhoto('weathered_plank_siding', {
      filter: 'sepia(.42) saturate(.82) brightness(.78) contrast(1.16)',
      over: (g, w, h) => {
        // Vertical stave seams + dark iron tension hoops across the silo.
        g.fillStyle = 'rgba(24,18,12,.45)';
        for (let x = 0; x < w; x += w / 16) g.fillRect(x, 0, 2, h);
        for (const frac of [0.16, 0.4, 0.64, 0.86]) {
          const y = h * frac;
          g.fillStyle = 'rgba(42,38,34,.92)';
          g.fillRect(0, y, w, h * 0.036);
          g.fillStyle = 'rgba(124,68,42,.55)';
          g.fillRect(0, y + h * 0.036, w, h * 0.012);
        }
        streaks(g, c, w, 0, 22, h * 0.6, 0.24, '28,24,18');
      },
    }),
});

/** Weathered pale industrial metal plating for the horizontal cylindrical fuel tank. */
registerTexture('cs_fuelTank', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#a6a49a', 0.07);
    blotch(g, R, w, h, 10, '#7c624a', 0.35, 3, 10);
    g.fillStyle = 'rgba(48,46,44,.5)';
    g.fillRect(0, 20, w, 1);
    g.fillRect(0, 44, w, 1);
    streaks(g, R, w, 0, 10, 28, 0.28, '94,58,36');
  },
  photos: ['rusty_painted_metal'],
  photo: (c) =>
    c.fromPhoto('rusty_painted_metal', {
      filter: 'saturate(.45) sepia(.22) brightness(1.06) contrast(1.04)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(44,42,40,.42)';
        g.fillRect(0, h * 0.33, w, 3);
        g.fillRect(0, h * 0.67, w, 3);
        streaks(g, c, w, 0, 16, h * 0.45, 0.22, '104,62,38');
      },
    }),
});

/** Yellow-and-black triangular hazard warning placard for Central Bunker barred bays. */
registerTexture('cs_hazardSign', {
  w: 48,
  h: 48,
  wrap: false,
  draw(g, w, h, R) {
    g.fillStyle = '#3c3e3a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#d4a624';
    g.beginPath();
    g.moveTo(w / 2, 5);
    g.lineTo(w - 5, h - 6);
    g.lineTo(5, h - 6);
    g.closePath();
    g.fill();
    g.strokeStyle = '#1e1c18';
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = '#1e1c18';
    g.fillRect(w / 2 - 2, 16, 4, 14);
    g.fillRect(w / 2 - 2, 33, 4, 4);
    blotch(g, R, w, h, 8, '#5a4e32', 0.25, 2, 6);
  },
  photo: 'small',
});

/** Weathered industrial steel mullion grid window / wire-mesh frame (alpha cut-out). */
registerTexture('cs_gridWindow', {
  w: 64,
  h: 64,
  wrap: false,
  posterize: false,
  draw(g, w, h, R) {
    g.clearRect(0, 0, w, h);
    // Faint dusty translucent glass glint in select panes.
    g.fillStyle = 'rgba(136,154,158,.14)';
    g.fillRect(2, 2, w - 4, h - 4);
    // Heavy outer rusted iron frame.
    g.strokeStyle = '#383632';
    g.lineWidth = 4;
    g.strokeRect(2, 2, w - 4, h - 4);
    // Mullion grid bars.
    g.fillStyle = '#423c36';
    for (let x = 16; x < w; x += 16) g.fillRect(x - 1, 2, 2, h - 4);
    for (let y = 16; y < h; y += 16) g.fillRect(2, y - 1, w - 4, 2);
    // Rust flecks on bars.
    for (let i = 0; i < 16; i++) {
      g.fillStyle = 'rgba(126,72,44,.55)';
      g.fillRect(R.rr(0, w), R.rr(0, h), 2, 2);
    }
  },
  photo: 'none',
});

/** Distant lush Cuban coastal hills silhouette (alpha cut-out backdrop ring). */
registerTexture('cs_hills', {
  w: 256,
  h: 96,
  wrap: false,
  posterize: false,
  draw(g, w, h, R: Rand) {
    g.clearRect(0, 0, w, h);
    const drawLayer = (amp: number, base: number, colTop: string, colBot: string) => {
      const lg = g.createLinearGradient(0, base - amp, 0, h);
      lg.addColorStop(0, colTop);
      lg.addColorStop(1, colBot);
      g.fillStyle = lg;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 4) {
        const edge = Math.min(1, Math.min(x, w - x) / (w * 0.14));
        const y = base - (Math.sin(x * 0.045 + amp) * 0.5 + 0.5 + Math.sin(x * 0.11) * 0.25) * amp * edge;
        g.lineTo(x, y);
      }
      g.lineTo(w, h);
      g.closePath();
      g.fill();
    };
    drawLayer(44, h * 0.68, '#7a9082', '#4c6252');
    drawLayer(28, h * 0.8, '#5a7256', '#384c36');
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 110; i++) {
      g.fillStyle = R.rnd() > 0.5 ? 'rgba(42,60,36,.42)' : 'rgba(150,168,148,.22)';
      g.beginPath();
      g.arc(R.rr(0, w), R.rr(h * 0.25, h), R.rr(2, 6), 0, 7);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  },
  photo: 'none',
});

/** Bright misty Cuban coastal sky (default day preset, matching BO1 Crisis). */
registerTexture('cs_skyCoast', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [
      [0, '#6a8ea8'],
      [0.26, '#94b2c4'],
      [0.44, '#c2d2d4'],
      [0.5, '#cbd4cc'],
      [0.56, '#7ba4a8'],
      [1, '#3c6e78'],
    ] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    // Trade-wind tropical cumulus clouds.
    for (let i = 0; i < 42; i++) {
      const x = R.rr(0, 256);
      const y = R.rr(10, 58);
      const w = R.rr(18, 56);
      for (const ox of [0, -256]) {
        g.fillStyle = `rgba(238,242,240,${R.rr(0.22, 0.52)})`;
        g.fillRect(x + ox, y, w, R.rr(2, 6));
        g.fillStyle = `rgba(136,154,166,${R.rr(0.12, 0.26)})`;
        g.fillRect(x + ox + w * 0.1, y + 4, w * 0.8, 2);
      }
    }
    const rg = g.createRadialGradient(168, 24, 0, 168, 24, 38);
    rg.addColorStop(0, 'rgba(255,252,232,.9)');
    rg.addColorStop(0.35, 'rgba(255,244,212,.35)');
    rg.addColorStop(1, 'rgba(255,244,212,0)');
    g.fillStyle = rg;
    g.fillRect(120, 0, 96, 66);
  },
  photo: 'sky',
});

/** Warm golden-amber Caribbean sunset sky (sunset preset). */
registerTexture('cs_skySunset', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [
      [0, '#384a70'],
      [0.24, '#7a687c'],
      [0.42, '#d88c66'],
      [0.5, '#f0b67a'],
      [0.58, '#8a6864'],
      [1, '#2c4252'],
    ] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    // Low sun over the Caribbean horizon.
    const rg = g.createRadialGradient(64, 56, 0, 64, 56, 46);
    rg.addColorStop(0, 'rgba(255,238,186,.95)');
    rg.addColorStop(0.32, 'rgba(255,172,102,.48)');
    rg.addColorStop(1, 'rgba(255,140,86,0)');
    g.fillStyle = rg;
    g.fillRect(10, 8, 110, 96);
    for (let i = 0; i < 34; i++) {
      const x = R.rr(0, 256);
      const y = R.rr(24, 62);
      const w = R.rr(22, 72);
      for (const ox of [0, -256]) {
        g.fillStyle = `rgba(248,182,124,${R.rr(0.18, 0.42)})`;
        g.fillRect(x + ox, y, w, R.rr(2, 5));
        g.fillStyle = `rgba(88,58,76,${R.rr(0.16, 0.32)})`;
        g.fillRect(x + ox + w * 0.08, y + 3, w * 0.84, 2);
      }
    }
  },
  photo: 'sky',
});
