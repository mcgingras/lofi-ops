/**
 * Texture recipes for WMD (Black Ops 1's snowy Mount Yamantau Soviet Nova 6 chemical facility,
 * `mp_russianbase`; owner: the wmd map): `wm_*` ids. Uses only Poly Haven CC0 photos already in
 * `assets/textures/`.
 */
import { blotch, dirtBottom, drips, grain, stencilText, streaks } from '../developer';
import { registerTexture } from '../textures';

/** Dusty slate-blue Soviet corrugated iron (Central Processing / industrial halls). */
registerTexture('wm_blueCorr', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#546878', 0.06);
    for (let x = 0; x < w; x += 4) {
      g.fillStyle = 'rgba(20,28,36,.42)';
      g.fillRect(x, 0, 1, h);
      g.fillStyle = 'rgba(190,210,224,.22)';
      g.fillRect(x + 2, 0, 1, h);
    }
    blotch(g, R, w, h, 8, '#6a4a3a', 0.25, 2, 6);
    dirtBottom(g, w, h, 0.35);
  },
  photos: ['worn_corrugated_iron'],
  photo: (c) =>
    c.fromPhoto('worn_corrugated_iron', {
      filter: 'hue-rotate(175deg) saturate(.75) brightness(.95) contrast(1.08)',
      over: (g, w, h) => {
        // Frost/grime near seams and bottom splash.
        dirtBottom(g, w, h, 0.3);
        g.fillStyle = 'rgba(226,234,242,.22)';
        g.fillRect(0, 0, w, 12);
      },
    }),
});

/** Weathered rusty-brown corrugated roofing (Building 3 warehouse & SE shed). */
registerTexture('wm_brownRoof', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#6e5240', 0.08);
    for (let x = 0; x < w; x += 4) {
      g.fillStyle = 'rgba(32,20,12,.48)';
      g.fillRect(x, 0, 1, h);
      g.fillStyle = 'rgba(180,145,120,.2)';
      g.fillRect(x + 2, 0, 1, h);
    }
    blotch(g, R, w, h, 10, '#dce2ea', 0.42, 2, 8);
  },
  photos: ['worn_corrugated_iron'],
  photo: (c) =>
    c.fromPhoto('worn_corrugated_iron', {
      filter: 'sepia(.72) hue-rotate(-14deg) saturate(1.1) brightness(.88) contrast(1.12)',
      over: (g, w, h) => {
        // Wind-blown snow drifts caught in the roof corrugations.
        for (let i = 0; i < 65; i++) {
          g.fillStyle = `rgba(232,238,244,${c.rr(0.18, 0.45)})`;
          g.beginPath();
          g.ellipse(c.rr(0, w), c.rr(0, h), c.rr(8, 34), c.rr(4, 14), c.rr(-0.2, 0.2), 0, 7);
          g.fill();
        }
      },
    }),
});

/** Dark cold weathered Soviet concrete block / brick (East Wing "2", heavy bases). */
registerTexture('wm_brickDark', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#60666c', 0.08);
    g.fillStyle = 'rgba(24,26,30,.55)';
    for (let y = 0; y < h; y += 8) {
      g.fillRect(0, y, w, 1);
      const off = (y / 8) % 2 ? 8 : 0;
      for (let x = off; x < w; x += 16) g.fillRect(x, y, 1, 8);
    }
    blotch(g, R, w, h, 8, '#3c4046', 0.38, 2, 6);
  },
  photos: ['concrete_block_wall_02'],
  photo: (c) =>
    c.fromPhoto('concrete_block_wall_02', {
      filter: 'saturate(.25) brightness(.82) contrast(1.18)',
      over: (g, w, h) => {
        dirtBottom(g, w, h, 0.35);
        drips(g, c, w, 12, 60, 0.18);
      },
    }),
});

/** Pressurized Nova 6 chemical vat & tank steel with hazard olive/yellow band. */
registerTexture('wm_novaTank', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#6a7468', 0.06);
    g.fillStyle = '#3c423c';
    g.fillRect(0, 0, w, 3);
    g.fillRect(0, h - 3, w, 3);
    g.fillStyle = '#c4a836';
    g.fillRect(0, 12, w, 5);
    g.fillStyle = '#262a24';
    for (let x = 0; x < w; x += 6) g.fillRect(x, 12, 3, 5);
    streaks(g, R, w, 4, 8, 18, 0.25, '30,34,28');
  },
  photos: ['blue_metal_plate'],
  photo: (c) =>
    c.fromPhoto('blue_metal_plate', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'hue-rotate(-75deg) saturate(.45) brightness(.88) contrast(1.1)',
      over: (g, w, h) => {
        // Rivet bands & Nova 6 yellow/black stripe around the vat waist.
        g.fillStyle = 'rgba(40,46,40,.85)';
        g.fillRect(0, 0, w, 18);
        g.fillRect(0, h - 18, w, 18);
        g.fillStyle = 'rgba(196,170,56,.82)';
        g.fillRect(0, h * 0.42, w, 28);
        g.fillStyle = 'rgba(28,32,26,.85)';
        for (let x = -28; x < w + 28; x += 36) {
          g.beginPath();
          g.moveTo(x, h * 0.42);
          g.lineTo(x + 16, h * 0.42);
          g.lineTo(x + 4, h * 0.42 + 28);
          g.lineTo(x - 12, h * 0.42 + 28);
          g.closePath();
          g.fill();
        }
        drips(g, c, w, 10, 90, 0.22);
      },
    }),
});

/** Soviet industrial interior plaster & institutional green-grey dado wall. */
registerTexture('wm_panel', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#c4c2b6', 0.05);
    grain(g, R, 0, h * 0.52, w, h * 0.48, '#6c7c72', 0.06);
    g.fillStyle = '#404a44';
    g.fillRect(0, (h * 0.52) | 0, w, 1);
    dirtBottom(g, w, h, 0.3);
  },
  photos: ['painted_plaster_wall'],
  photo: (c) =>
    c.fromPhoto('painted_plaster_wall', {
      filter: 'saturate(.45) brightness(.96) contrast(1.05)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(72,94,84,.58)';
        g.fillRect(0, h * 0.52, w, h * 0.48);
        g.fillStyle = 'rgba(34,42,38,.75)';
        g.fillRect(0, h * 0.52, w, 6);
        dirtBottom(g, w, h, 0.35);
      },
    }),
});

/** Worn factory concrete floor with oil stains and frost near thresholds. */
registerTexture('wm_floor', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#84888c', 0.07);
    blotch(g, R, w, h, 10, '#5a5e62', 0.35, 2, 7);
    g.fillStyle = 'rgba(30,32,34,.45)';
    g.fillRect(0, 0, w, 1);
    g.fillRect(0, 0, 1, h);
  },
  photos: ['concrete_floor_worn_001'],
  photo: (c) =>
    c.fromPhoto('concrete_floor_worn_001', {
      filter: 'saturate(.3) brightness(.92) contrast(1.08)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(28,30,32,.6)';
        g.fillRect(0, 0, w, 4);
        g.fillRect(0, 0, 4, h);
        for (let i = 0; i < 6; i++) {
          g.fillStyle = `rgba(34,36,38,${c.rr(0.12, 0.24)})`;
          g.beginPath();
          g.ellipse(c.rr(0, w), c.rr(0, h), c.rr(24, 70), c.rr(18, 50), c.rr(0, 3), 0, 7);
          g.fill();
        }
      },
    }),
});

/** Muddy snow-packed industrial track road with embedded steel rails and sleepers. */
registerTexture('wm_railRoad', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#aeb4ba', 0.08);
    blotch(g, R, w, h, 14, '#5a5248', 0.45, 3, 12);
    // Wooden sleepers across x, steel rails running along z (canvas y).
    g.fillStyle = '#4c3e32';
    for (let y = 2; y < h; y += 8) g.fillRect(10, y, w - 20, 3);
    g.fillStyle = '#3a4046';
    g.fillRect(16, 0, 3, h);
    g.fillRect(w - 19, 0, 3, h);
    g.fillStyle = '#b4bcc4';
    g.fillRect(17, 0, 1, h);
    g.fillRect(w - 18, 0, 1, h);
  },
  photos: ['asphalt_snow'],
  photo: (c) =>
    c.fromPhoto('asphalt_snow', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'sepia(.22) saturate(.6) brightness(.95) contrast(1.1)',
      over: (g, w, h) => {
        // Dark muddy wheel ruts + sleepers + steel rail heads.
        g.fillStyle = 'rgba(56,48,38,.48)';
        g.fillRect(w * 0.16, 0, w * 0.2, h);
        g.fillRect(w * 0.64, 0, w * 0.2, h);
        g.fillStyle = 'rgba(72,56,42,.75)';
        for (let y = 6; y < h; y += 28) g.fillRect(w * 0.14, y, w * 0.72, 10);
        g.fillStyle = 'rgba(42,46,52,.92)';
        g.fillRect(w * 0.24, 0, 12, h);
        g.fillRect(w * 0.76 - 12, 0, 12, h);
        g.fillStyle = 'rgba(186,194,202,.85)';
        g.fillRect(w * 0.24 + 4, 0, 4, h);
        g.fillRect(w * 0.76 - 8, 0, 4, h);
      },
    }),
});

/** Cyrillic Soviet Nova 6 biohazard / restricted area warning sign. */
registerTexture('wm_warning', {
  w: 64,
  h: 40,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#e2c848', 0.05);
    g.strokeStyle = '#1e201e';
    g.lineWidth = 2;
    g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = '#a82820';
    g.fillRect(4, 4, w - 8, 10);
    stencilText(g, ['ОПАСНО', 'НОВА-6'], 8, 25, [9, 10], '#1c1e1c');
    stencilText(g, ['ВНИМАНИЕ'], 10, 12, [7], '#f0ece0');
  },
  photo: 'small',
});

/** Stenciled giant Soviet industrial numbers (1 & 2 on Twin Silos, 3 on Warehouse/Stack, 4 on Stack). */
function siloNumRecipe(num: string, color: string, ringed: boolean) {
  return {
    w: 64,
    h: 64,
    wrap: false,
    posterize: false,
    draw(g: CanvasRenderingContext2D, w: number, h: number) {
      g.clearRect(0, 0, w, h);
      if (ringed) {
        g.strokeStyle = color;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(w / 2, h / 2, 26, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = color;
      g.font = 'bold 42px monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(num, w / 2, h / 2 + 2);
    },
    photo: 'none' as const,
  };
}

registerTexture('wm_siloNum1', siloNumRecipe('1', 'rgba(232,236,240,.85)', false));
registerTexture('wm_siloNum2', siloNumRecipe('2', 'rgba(232,236,240,.85)', false));
registerTexture('wm_siloNum3', siloNumRecipe('3', 'rgba(130,52,44,.88)', true));
registerTexture('wm_siloNum4', siloNumRecipe('4', 'rgba(130,52,44,.88)', true));
/** Faded white "3" stenciled on Building 3's east gable (BO1 tour & Bird's Eye View). */
registerTexture('wm_bldgNum3', siloNumRecipe('3', 'rgba(224,226,222,.84)', false));
/** Dark weathered ringed "2" painted on East Wing's brick wall (BO1 Load Screen). */
registerTexture('wm_wingNum2', siloNumRecipe('2', 'rgba(42,46,48,.86)', true));

/** Weathered yellow tubular industrial safety railing (Central Processing, C2 deck, South Hall stairs). */
registerTexture('wm_railYellow', {
  w: 32,
  h: 32,
  posterize: false,
  draw(g, w, h) {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#c8b44c';
    g.fillRect(0, 0, 3, h);
    g.fillRect(0, 0, w, 3);
    g.fillRect(0, 14, w, 2);
    g.fillStyle = '#8b7a2a';
    g.fillRect(0, h - 4, w, 4);
    g.fillRect(2, 0, 1, h);
    g.fillRect(0, 2, w, 1);
    g.fillStyle = '#e4d478';
    g.fillRect(1, 0, 1, h);
    g.fillRect(0, 1, w, 1);
  },
  photo: 'none',
});

/** Diamond-plate steel catwalk deck (Central Processing 2F walkway). */
registerTexture('wm_diamondPlate', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#6c7278', 0.07);
    g.fillStyle = '#aeb6be';
    for (let y = 2; y < h; y += 6) {
      for (let x = ((y / 6) % 2) * 3; x < w; x += 6) {
        g.fillRect(x, y, 2, 1);
        g.fillRect(x + 1, y + 1, 1, 2);
      }
    }
    g.fillStyle = 'rgba(24,28,32,.4)';
    g.fillRect(0, 0, w, 1);
    g.fillRect(0, 0, 1, h);
  },
  photos: ['blue_metal_plate'],
  photo: (c) =>
    c.fromPhoto('blue_metal_plate', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'grayscale(1) brightness(.96) contrast(1.18)',
      over: (g, w, h) => {
        for (let y = 8; y < h; y += 24) {
          for (let x = ((y / 24) % 2) * 12; x < w; x += 24) {
            g.fillStyle = 'rgba(220,226,232,.42)';
            g.fillRect(x, y, 7, 3);
            g.fillRect(x + 8, y + 8, 3, 7);
            g.fillStyle = 'rgba(26,30,34,.35)';
            g.fillRect(x + 1, y + 3, 7, 2);
          }
        }
        g.fillStyle = 'rgba(30,34,38,.55)';
        g.fillRect(0, 0, w, 4);
        g.fillRect(0, 0, 4, h);
      },
    }),
});

/** Recessed industrial floor rail tracks & central steel grate trench (Central Processing 1F & Building 3 1F). */
registerTexture('wm_indoorRails', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#6e7276', 0.07);
    // Dark recessed central trench with metal grating bars.
    g.fillStyle = '#2c3034';
    g.fillRect(18, 0, w - 36, h);
    g.fillStyle = '#5c6268';
    for (let y = 0; y < h; y += 4) g.fillRect(20, y, w - 40, 2);
    for (let x = 22; x < w - 20; x += 6) g.fillRect(x, 0, 1, h);
    // Twin steel rails flanking the trench.
    g.fillStyle = '#363a40';
    g.fillRect(13, 0, 4, h);
    g.fillRect(w - 17, 0, 4, h);
    g.fillStyle = '#c4ccd4';
    g.fillRect(14, 0, 2, h);
    g.fillRect(w - 16, 0, 2, h);
  },
  photos: ['concrete_floor_worn_001'],
  photo: (c) =>
    c.fromPhoto('concrete_floor_worn_001', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'saturate(.25) brightness(.86) contrast(1.12)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(28,30,34,.88)';
        g.fillRect(w * 0.27, 0, w * 0.46, h);
        g.fillStyle = 'rgba(98,104,110,.78)';
        for (let y = 0; y < h; y += 14) g.fillRect(w * 0.29, y, w * 0.42, 5);
        for (let x = w * 0.31; x < w * 0.7; x += 22) g.fillRect(x, 0, 4, h);
        g.fillStyle = 'rgba(42,46,52,.95)';
        g.fillRect(w * 0.21, 0, 14, h);
        g.fillRect(w * 0.79 - 14, 0, 14, h);
        g.fillStyle = 'rgba(196,204,212,.88)';
        g.fillRect(w * 0.21 + 4, 0, 6, h);
        g.fillRect(w * 0.79 - 10, 0, 6, h);
      },
    }),
});

/** Concrete loading dock curb with weathered black-and-yellow hazard top stripe (C1 Loading Dock). */
registerTexture('wm_dockCurb', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#94989a', 0.08);
    blotch(g, R, w, h, 10, '#626668', 0.36, 3, 10);
    // Hazard stripe band along the top rim of the dock curb.
    g.fillStyle = '#c8aa38';
    g.fillRect(0, 0, w, 12);
    g.fillStyle = '#202220';
    for (let x = -12; x < w + 12; x += 12) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 6, 0);
      g.lineTo(x, 12);
      g.lineTo(x - 6, 12);
      g.closePath();
      g.fill();
    }
    dirtBottom(g, w, h, 0.38);
  },
  photos: ['concrete'],
  photo: (c) =>
    c.fromPhoto('concrete', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'saturate(.25) brightness(.95) contrast(1.1)',
      over: (g, w, h) => {
        const bh = 44;
        g.save();
        g.beginPath();
        g.rect(0, 0, w, bh);
        g.clip();
        g.fillStyle = 'rgba(202,172,56,.82)';
        g.fillRect(0, 0, w, bh);
        g.fillStyle = 'rgba(26,28,26,.85)';
        for (let x = -bh; x < w + bh; x += 48) {
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x + 22, 0);
          g.lineTo(x - 6, bh);
          g.lineTo(x - 28, bh);
          g.closePath();
          g.fill();
        }
        g.restore();
        drips(g, c, w, 12, 85, 0.22);
        dirtBottom(g, w, h, 0.42);
      },
    }),
});

/** Weathered vertical timber plank fence (Curved Rail Road divider beneath the yellow pipe). */
registerTexture('wm_woodFence', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#86745e', 0.08);
    g.fillStyle = 'rgba(34,26,18,.52)';
    for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h);
    g.fillStyle = 'rgba(60,48,36,.6)';
    g.fillRect(0, 14, w, 4);
    g.fillRect(0, h - 18, w, 4);
    dirtBottom(g, w, h, 0.35);
  },
  photos: ['weathered_plank_siding'],
  photo: (c) =>
    c.fromPhoto('weathered_plank_siding', {
      filter: 'saturate(.55) brightness(.88) contrast(1.08)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(226,232,238,.28)';
        g.fillRect(0, 0, w, 14);
        dirtBottom(g, w, h, 0.38);
      },
    }),
});

// ----- skies (dome textures; the horizon sits at the middle) -----

/** Cold bright overcast winter sky over Mount Yamantau (the BO1 WMD loading screen look). */
registerTexture('wm_skyOvercast', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [
      [0, '#627484'],
      [0.28, '#8fa0ae'],
      [0.45, '#ccd5dc'],
      [0.5, '#eaece6'],
      [0.56, '#c4ced6'],
      [1, '#8c9aa6'],
    ] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    // Pale sunlit winter break behind the northern peaks.
    const rg = g.createRadialGradient(128, 56, 4, 128, 56, 62);
    rg.addColorStop(0, 'rgba(255,250,236,.72)');
    rg.addColorStop(0.5, 'rgba(236,240,242,.3)');
    rg.addColorStop(1, 'rgba(236,240,242,0)');
    g.fillStyle = rg;
    g.fillRect(50, 0, 156, 100);
    // Low heavy snow-cloud strata across the sky.
    for (let i = 0; i < 55; i++) {
      const x = R.rr(0, 256);
      const y = R.rr(6, 64);
      for (const ox of [0, -256]) {
        g.fillStyle = `rgba(${R.rnd() > 0.45 ? '234,238,242' : '116,130,144'},${R.rr(0.16, 0.36)})`;
        g.fillRect(x + ox, y, R.rr(26, 86), R.rr(2, 7));
      }
    }
  },
  photo: 'sky',
});

/** Freezing Yamantau dusk: deep slate-blue zenith, cold amber-violet sunset band along the horizon. */
registerTexture('wm_skyDusk', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [
      [0, '#1e2838'],
      [0.3, '#3b495e'],
      [0.45, '#6f7386'],
      [0.5, '#9d8c92'],
      [0.55, '#6a7080'],
      [1, '#3c4452'],
    ] as const) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    const rg = g.createRadialGradient(184, 62, 2, 184, 62, 54);
    rg.addColorStop(0, 'rgba(232,164,126,.62)');
    rg.addColorStop(1, 'rgba(232,164,126,0)');
    g.fillStyle = rg;
    g.fillRect(110, 10, 140, 96);
    for (let i = 0; i < 48; i++) {
      const x = R.rr(0, 256);
      const y = R.rr(8, 62);
      for (const ox of [0, -256]) {
        g.fillStyle = `rgba(${R.rnd() > 0.5 ? '146,144,162' : '32,40,54'},${R.rr(0.18, 0.42)})`;
        g.fillRect(x + ox, y, R.rr(28, 88), R.rr(2, 6));
      }
    }
  },
  photo: 'sky',
});
