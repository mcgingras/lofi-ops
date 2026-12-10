/**
 * Texture recipes for Radiation (recreation of Black Ops 1's Vorkuta uranium processing plant,
 * src/shared/maps/radiation.ts): `rd_*` ids. Dusty quarry earth, riveted steel blast doors with
 * yellow/black hazard borders, weathered concrete hazard walls, rusty orange-brown reaction tank
 * plating, cast silo concrete, Soviet industrial brick, glowing green waste vats, ribbed conveyor
 * belting, Cyrillic radiation warning signs, the stenciled "4" on Building 4, factory wall clocks,
 * and Ural quarry skies (overcast day & industrial evening).
 * Photos: Poly Haven CC0 (assets/textures); no new photos were added for this map.
 */
import { blotch, dirtBottom, drips, grain, stencil, stencilText, streaks } from '../developer';
import { registerTexture } from '../textures';

/** Dusty Ural quarry earth: pale ochre-tan packed dirt with gravel and oil/tire streaks. */
registerTexture('rd_dirt', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#9e8f72', 0.09);
    blotch(g, R, w, h, 16, '#766952', 0.38, 3, 12);
    blotch(g, R, w, h, 10, '#beb092', 0.32, 2, 8);
  },
  photos: ['dry_ground_rocks'],
  photo: (c) =>
    c.fromPhoto('dry_ground_rocks', {
      filter: 'sepia(.42) saturate(.75) brightness(1.12) contrast(.95)',
      over: (g, w, h) => {
        g.filter = 'blur(16px)';
        for (let i = 0; i < 8; i++) {
          g.fillStyle = i % 2 ? `rgba(186,168,136,${c.rr(0.14, 0.28)})` : `rgba(58,52,42,${c.rr(0.12, 0.22)})`;
          g.beginPath();
          g.ellipse(c.rr(0, w), c.rr(0, h), c.rr(36, 96), c.rr(24, 70), c.rr(0, 3), 0, 7);
          g.fill();
        }
        g.filter = 'none';
      },
    }),
});

/**
 * Iconic central Blast Doors deck: heavy riveted steel double-leaf doors with center split seam,
 * cross ribs and a bold yellow-and-black hazard stripe border around the perimeter.
 */
registerTexture('rd_blastDoor', {
  w: 64,
  h: 64,
  wrap: false,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#5a5e62', 0.07);
    blotch(g, R, w, h, 10, '#3a3e42', 0.4, 3, 10);
    // Yellow/black hazard frame around all four outer edges.
    const bw = 6;
    g.fillStyle = '#d4a418';
    g.fillRect(0, 0, w, bw);
    g.fillRect(0, h - bw, w, bw);
    g.fillRect(0, 0, bw, h);
    g.fillRect(w - bw, 0, bw, h);
    g.fillStyle = '#1c1d1f';
    for (let i = -h; i < w + h; i += 8) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 4, 0);
      g.lineTo(i - bw + 4, bw);
      g.lineTo(i - bw, bw);
      g.fill();
      g.beginPath();
      g.moveTo(i, h - bw);
      g.lineTo(i + 4, h - bw);
      g.lineTo(i - bw + 4, h);
      g.lineTo(i - bw, h);
      g.fill();
    }
    for (let y = 0; y < h; y += 8) {
      g.fillRect(0, y, bw, 4);
      g.fillRect(w - bw, y + 4, bw, 4);
    }
    // Steel recessed border and double-door split line.
    g.strokeStyle = '#24272a';
    g.lineWidth = 2;
    g.strokeRect(bw + 1, bw + 1, w - 2 * bw - 2, h - 2 * bw - 2);
    g.fillStyle = '#181a1c';
    g.fillRect(w / 2 - 1, bw, 2, h - 2 * bw);
    // Cross ribs on each leaf.
    g.fillStyle = 'rgba(30,32,36,.55)';
    for (const y of [18, 32, 46]) g.fillRect(bw + 2, y, w - 2 * bw - 4, 2);
  },
  photos: ['blue_metal_plate'],
  photo: (c) =>
    c.fromPhoto('blue_metal_plate', {
      w: 512,
      h: 512,
      tile: 512,
      filter: 'grayscale(.85) brightness(.75) contrast(1.18)',
      over: (g, w, h) => {
        const bw = 42;
        // Hazard frame around perimeter.
        g.save();
        g.beginPath();
        g.rect(0, 0, w, h);
        g.rect(bw, bw, w - 2 * bw, h - 2 * bw);
        g.clip('evenodd');
        g.fillStyle = '#c89b1e';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#1c1d1f';
        for (let i = -h; i < w + h; i += 44) {
          g.beginPath();
          g.moveTo(i, 0);
          g.lineTo(i + 22, 0);
          g.lineTo(i - h + 22, h);
          g.lineTo(i - h, h);
          g.closePath();
          g.fill();
        }
        g.restore();
        // Heavy dark door frame & double-door center split.
        g.strokeStyle = 'rgba(20,22,24,.92)';
        g.lineWidth = 10;
        g.strokeRect(bw + 4, bw + 4, w - 2 * bw - 8, h - 2 * bw - 8);
        g.fillStyle = 'rgba(14,16,18,.92)';
        g.fillRect(w / 2 - 5, bw, 10, h - 2 * bw);
        // Structural steel cross-ribs and bolt rows.
        g.fillStyle = 'rgba(36,38,42,.55)';
        for (const f of [0.28, 0.5, 0.72]) g.fillRect(bw + 10, h * f - 6, w - 2 * bw - 20, 12);
        g.fillStyle = 'rgba(195,200,205,.32)';
        for (const f of [0.28, 0.5, 0.72]) g.fillRect(bw + 10, h * f - 8, w - 2 * bw - 20, 3);
        // Grime blotches.
        g.filter = 'blur(16px)';
        for (let i = 0; i < 6; i++) {
          g.fillStyle = `rgba(34,28,22,${c.rr(0.14, 0.28)})`;
          g.beginPath();
          g.ellipse(c.rr(bw, w - bw), c.rr(bw, h - bw), c.rr(24, 70), c.rr(20, 56), 0, 0, 7);
          g.fill();
        }
        g.filter = 'none';
      },
    }),
});

/** Weathered concrete industrial wall with a low yellow-and-black hazard stripe band. */
registerTexture('rd_hazardWall', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#8c887e', 0.07);
    blotch(g, R, w, h, 10, '#625e56', 0.35, 3, 10);
    g.fillStyle = 'rgba(42,40,36,.35)';
    for (let y = 0; y < h; y += 12) g.fillRect(0, y, w, 1);
    const y0 = h - 12;
    g.fillStyle = '#c89b1e';
    g.fillRect(0, y0, w, 8);
    g.fillStyle = '#1c1d1f';
    for (let x = -8; x < w + 8; x += 8) {
      g.beginPath();
      g.moveTo(x, y0);
      g.lineTo(x + 4, y0);
      g.lineTo(x, y0 + 8);
      g.lineTo(x - 4, y0 + 8);
      g.fill();
    }
    streaks(g, R, w, 0, 10, 32, 0.3, '64,54,40');
  },
  photos: ['concrete_block_wall_02'],
  photo: (c) =>
    c.fromPhoto('concrete_block_wall_02', {
      filter: 'saturate(.35) sepia(.2) brightness(.96) contrast(1.06)',
      over: (g, w, h) => {
        const y0 = h * 0.78;
        const bh = h * 0.14;
        g.save();
        g.beginPath();
        g.rect(0, y0, w, bh);
        g.clip();
        g.fillStyle = 'rgba(202,154,28,.82)';
        g.fillRect(0, y0, w, bh);
        g.fillStyle = 'rgba(24,24,26,.85)';
        for (let x = -bh; x < w + bh; x += 48) {
          g.beginPath();
          g.moveTo(x, y0);
          g.lineTo(x + 24, y0);
          g.lineTo(x - bh + 24, y0 + bh);
          g.lineTo(x - bh, y0 + bh);
          g.closePath();
          g.fill();
        }
        g.restore();
        drips(g, c, w, 0, 24, h * 0.55, 0.35);
        dirtBottom(g, w, h, 0.74, 0.55);
      },
    }),
});

/** Heavy rusted orange-brown reactor/silo steel plating (the two giant reaction towers in D3). */
registerTexture('rd_rustPlate', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#8c5228', 0.09);
    blotch(g, R, w, h, 14, '#5a3016', 0.48, 3, 12);
    blotch(g, R, w, h, 8, '#b46e34', 0.35, 2, 8);
    g.fillStyle = 'rgba(32,18,10,.55)';
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h);
    streaks(g, R, w, 0, 14, 38, 0.4, '48,22,10');
  },
  photos: ['rusty_painted_metal'],
  photo: (c) =>
    c.fromPhoto('rusty_painted_metal', {
      filter: 'sepia(.72) saturate(2.1) hue-rotate(-14deg) brightness(.78) contrast(1.12)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(34,18,10,.55)';
        for (let y = 0; y < h; y += h / 4) g.fillRect(0, y, w, 4);
        for (let x = 0; x < w; x += w / 4) g.fillRect(x, 0, 4, h);
        drips(g, c, w, 0, 34, h * 0.65, 0.45);
        dirtBottom(g, w, h, 0.7, 0.55);
      },
    }),
});

/** Weathered cast concrete silo/factory wall with pour rings and grime streaks. */
registerTexture('rd_siloWall', {
  w: 64,
  h: 64,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#a6a196', 0.06);
    blotch(g, R, w, h, 12, '#78736a', 0.35, 3, 12);
    g.fillStyle = 'rgba(54,50,44,.42)';
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);
    streaks(g, R, w, 0, 12, 36, 0.32, '68,60,48');
  },
  photos: ['concrete'],
  photo: (c) =>
    c.fromPhoto('concrete', {
      filter: 'saturate(.32) sepia(.18) brightness(1.02) contrast(1.05)',
      over: (g, w, h) => {
        g.fillStyle = 'rgba(46,44,40,.35)';
        for (let y = 0; y < h; y += h / 4) g.fillRect(0, y, w, 4);
        drips(g, c, w, 0, 28, h * 0.6, 0.38);
        dirtBottom(g, w, h, 0.72, 0.52);
      },
    }),
});

/** Weathered Soviet red-brown industrial brick (SE Warehouse D4 & accents). */
registerTexture('rd_brick', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#7d4436', 0.08);
    g.fillStyle = 'rgba(182,172,158,.45)';
    for (let y = 0; y < h; y += 4) {
      g.fillRect(0, y, w, 1);
      const off = (y / 4) % 2 ? 4 : 0;
      for (let x = off; x < w; x += 8) g.fillRect(x, y, 1, 4);
    }
    blotch(g, R, w, h, 6, '#482820', 0.38, 2, 6);
  },
  photos: ['concrete_block_wall_02'],
  photo: (c) =>
    c.fromPhoto('concrete_block_wall_02', {
      filter: 'sepia(.75) hue-rotate(-32deg) saturate(1.45) brightness(.72) contrast(1.1)',
      over: (g, w, h) => {
        drips(g, c, w, 0, 22, h * 0.55, 0.35);
        dirtBottom(g, w, h, 0.74, 0.55);
      },
    }),
});

/** Glowing green nuclear waste vat liquid (Main Factory vat bay). */
registerTexture('rd_waste', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#3a8c44', 0.08);
    blotch(g, R, w, h, 10, '#62c85c', 0.45, 2, 7);
    blotch(g, R, w, h, 6, '#1e4a26', 0.4, 2, 6);
  },
  photo: 'small',
});

/** Dark ribbed rubber ore conveyor belt with chevron cleats and yellow guide lines. */
registerTexture('rd_conveyor', {
  w: 32,
  h: 32,
  draw(g, w, h, R) {
    grain(g, R, 0, 0, w, h, '#282a2c', 0.08);
    g.fillStyle = '#c89b1e';
    g.fillRect(0, 0, 2, h);
    g.fillRect(w - 2, 0, 2, h);
    g.fillStyle = '#484c52';
    for (let y = 2; y < h; y += 6) g.fillRect(3, y, w - 6, 2);
  },
  photos: ['asphalt_02'],
  photo: (c) =>
    c.fromPhoto('asphalt_02', {
      w: 256,
      h: 256,
      tile: 256,
      filter: 'grayscale(1) brightness(.36) contrast(1.25)',
      over: (g, w, h) => {
        g.fillStyle = '#c89b1e';
        g.fillRect(0, 0, 14, h);
        g.fillRect(w - 14, 0, 14, h);
        g.fillStyle = 'rgba(92,96,104,.8)';
        for (let y = 10; y < h; y += 32) g.fillRect(20, y, w - 40, 8);
      },
    }),
});

/** Radiation trefoil warning sign ("РАДИАЦИЯ / ОПАСНО"). */
registerTexture('rd_radSign', {
  w: 64,
  h: 48,
  wrap: false,
  draw(g, w, h) {
    g.fillStyle = '#dfb024';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#181818';
    g.lineWidth = 3;
    g.strokeRect(2, 2, w - 4, h - 4);
    // Trefoil symbol centered in top half.
    const cx = w / 2;
    const cy = 19;
    g.fillStyle = '#181818';
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, 11, a - 0.45, a + 0.45);
      g.closePath();
      g.fill();
    }
    g.fillStyle = '#dfb024';
    g.beginPath();
    g.arc(cx, cy, 4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#181818';
    g.beginPath();
    g.arc(cx, cy, 2.2, 0, Math.PI * 2);
    g.fill();
    stencil(g, 'РАДИАЦИЯ', 6, 42, 9, '#181818');
  },
  photo: 'small',
});

/** Stenciled dark industrial "4" painted on Building 4 (visible in the BO1 loading screen). */
registerTexture('rd_num4', {
  w: 32,
  h: 32,
  wrap: false,
  posterize: false,
  draw(g, w, h) {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(26,24,22,.85)';
    g.font = 'bold 26px "Courier New",monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('4', w / 2, h / 2 + 1);
  },
  photo: 'none',
});

/** Soviet industrial wall clock (SE two-storey building beside the truck). */
registerTexture('rd_clock', {
  w: 32,
  h: 32,
  wrap: false,
  posterize: false,
  draw(g, w, h) {
    g.clearRect(0, 0, w, h);
    const c = w / 2;
    g.fillStyle = '#242628';
    g.beginPath();
    g.arc(c, c, 14, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e6e0d0';
    g.beginPath();
    g.arc(c, c, 12, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#1a1c1e';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(c, c);
    g.lineTo(c, c - 8);
    g.moveTo(c, c);
    g.lineTo(c + 6, c + 2);
    g.stroke();
  },
  photo: 'none',
});

/** Cyrillic industrial blast-door control sign ("ШЛЮЗ / УПРАВЛЕНИЕ"). */
registerTexture('rd_ctrlSign', {
  w: 64,
  h: 32,
  wrap: false,
  draw(g, w, h) {
    g.fillStyle = '#24282c';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d4a418';
    g.lineWidth = 2;
    g.strokeRect(2, 2, w - 4, h - 4);
    stencilText(g, ['ШЛЮЗ-Б', 'ПУЛЬТ'], 8, 13, [10, 9], '#e8e2cc');
  },
  photo: 'small',
});

// ----- skies (dome textures; the horizon sits at the middle) -----

/** Cold bright overcast Ural quarry day (matching the BO1 loading screen sky). */
registerTexture('rd_skyOvercast', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [
      [0, '#5a7ea0'],
      [0.28, '#8eaac4'],
      [0.45, '#cfd8de'],
      [0.5, '#e8ecea'],
      [0.55, '#c8c4b8'],
      [1, '#8c8678'],
    ] as const)
      lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    // Sunbreak glare behind the overcast cloud deck.
    const rg = g.createRadialGradient(148, 42, 0, 148, 42, 54);
    rg.addColorStop(0, 'rgba(255,252,240,.85)');
    rg.addColorStop(0.5, 'rgba(232,238,242,.35)');
    rg.addColorStop(1, 'rgba(232,238,242,0)');
    g.fillStyle = rg;
    g.fillRect(80, 0, 140, 100);
    // Broken stratocumulus bands.
    for (let i = 0; i < 54; i++) {
      const x = R.rr(0, 256);
      const y = R.rr(10, 64);
      for (const ox of [0, -256]) {
        g.fillStyle = `rgba(${R.rnd() > 0.4 ? '242,244,246' : '150,162,174'},${R.rr(0.18, 0.42)})`;
        g.fillRect(x + ox, y, R.rr(24, 84), R.rr(2, 6));
      }
    }
  },
  photo: 'sky',
});

/** Industrial evening shift: slate clouds overhead, warm amber-rust horizon glow. */
registerTexture('rd_skyEvening', {
  w: 256,
  h: 128,
  draw(g, _w, _h, R) {
    const lg = g.createLinearGradient(0, 0, 0, 128);
    for (const [o, c] of [
      [0, '#242a38'],
      [0.28, '#464e60'],
      [0.44, '#886858'],
      [0.5, '#c88252'],
      [0.55, '#7c5646'],
      [1, '#3e322c'],
    ] as const)
      lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(0, 0, 256, 128);
    const rg = g.createRadialGradient(84, 62, 0, 84, 62, 56);
    rg.addColorStop(0, 'rgba(255,186,110,.78)');
    rg.addColorStop(0.5, 'rgba(220,124,68,.32)');
    rg.addColorStop(1, 'rgba(220,124,68,0)');
    g.fillStyle = rg;
    g.fillRect(16, 14, 150, 96);
    for (let i = 0; i < 48; i++) {
      const x = R.rr(0, 256);
      const y = R.rr(8, 60);
      for (const ox of [0, -256]) {
        g.fillStyle = `rgba(${R.rnd() > 0.5 ? '186,126,96' : '38,42,54'},${R.rr(0.2, 0.45)})`;
        g.fillRect(x + ox, y, R.rr(26, 86), R.rr(2, 6));
      }
    }
  },
  photo: 'sky',
});
