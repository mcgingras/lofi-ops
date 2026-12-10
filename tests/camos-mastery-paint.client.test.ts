/**
 * The Mastery camo painters (src/client/features/economy/paint.ts) against a recording 2D context,
 * and the look shader's camo animation values (render/shader.ts `fxValues`): texel-stepped scroll,
 * stepped glow pulse and hue turn.
 */
import { describe, expect, it } from 'vitest';
import { css, paintCamo } from '../src/client/features/economy/paint';
import { makeRand } from '../src/client/render/developer';
import { fxValues } from '../src/client/render/shader';
import { MASTERY_CAMOS, type CamoRecipe } from '../src/shared/defs/camos';

interface Op {
  op: string;
  style: string;
  args: number[];
}

function recorder() {
  const ops: Op[] = [];
  const g = {
    fillStyle: '' as unknown,
    strokeStyle: '' as unknown,
    lineWidth: 1,
    globalAlpha: 1,
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    moveTo(...a: number[]) { ops.push({ op: 'moveTo', style: String(g.fillStyle), args: a }); },
    lineTo(...a: number[]) { ops.push({ op: 'lineTo', style: String(g.fillStyle), args: a }); },
    arc(...a: number[]) { ops.push({ op: 'arc', style: String(g.fillStyle), args: a }); },
    fill() { ops.push({ op: 'fill', style: String(g.fillStyle), args: [] }); },
    stroke() { ops.push({ op: 'stroke', style: String(g.strokeStyle), args: [] }); },
    fillRect(...a: number[]) { ops.push({ op: 'fillRect', style: String(g.fillStyle), args: a }); },
    createLinearGradient: () => ({ addColorStop() {} }),
  };
  return { g: g as unknown as CanvasRenderingContext2D, ops };
}

const paint = (recipe: CamoRecipe, seed = 1, size = 64) => {
  const r = recorder();
  paintCamo(r.g, size, size, recipe, makeRand(seed));
  return r.ops;
};

describe('Mastery camo painters', () => {
  for (const def of MASTERY_CAMOS) {
    it(`${def.id}: paints its ${def.recipe!.pattern} pattern with its whole palette, on the tile`, () => {
      const recipe = def.recipe!;
      const ops = paint(recipe);
      expect(ops[0]).toEqual({ op: 'fillRect', style: css(recipe.colors![0]!), args: [0, 0, 64, 64] });
      const used = new Set(ops.filter((o) => o.op === 'fill' || o.op === 'fillRect').map((o) => o.style));
      for (const c of recipe.colors!) expect(used, `${def.id} uses ${c.toString(16)}`).toContain(css(c));
      expect(ops.filter((o) => o.op === 'fillRect').length).toBeGreaterThan(100);
      expect(JSON.stringify(ops)).not.toBe(JSON.stringify(paint({ ...recipe, pattern: 'blotch' })));
      expect(paint(recipe, 7)).toEqual(paint(recipe, 7));
      // Cells stay on the 64-cell grid inside the tile (they wrap, never spill past the edge).
      for (const o of ops.slice(1)) {
        if (o.op !== 'fillRect') continue;
        const [x, y, w, h] = o.args as [number, number, number, number];
        expect([w, h]).toEqual([1, 1]);
        expect(x >= 0 && x < 64 && y >= 0 && y < 64).toBe(true);
      }
      // The 256 px developed tile paints 4x4 cells.
      const big = paint(recipe, 1, 256).filter((o) => o.op === 'fillRect').slice(1);
      expect(big.every((o) => o.args[2] === 4 && o.args[3] === 4)).toBe(true);
    });
  }
});

describe('camo animation values', () => {
  const fx = (id: string) => MASTERY_CAMOS.find((c) => c.id === id)!.recipe!.fx!;

  it('scroll moves in whole texels of the 64 px tile and wraps', () => {
    for (let t = 0; t < 120; t += 7.3) {
      const v = fxValues(fx('mastery_aurora'), t);
      expect(v.off[0] * 64).toBe(Math.round(v.off[0] * 64));
      expect(v.off[0]).toBeGreaterThanOrEqual(0);
      expect(v.off[0]).toBeLessThan(1);
      expect(v.off[1]).toBe(0);
    }
    expect(fxValues(fx('mastery_aurora'), 0).off).toEqual([0, 0]);
    expect(fxValues(fx('mastery_aurora'), 1 / 0.08 / 64).off[0]).toBeCloseTo(1 / 64);
    // Long sessions stay exact (wrapped in double precision before stepping).
    const late = fxValues(fx('mastery_nightglass'), 1e6 + 3);
    expect(late.off[0] * 64).toBe(Math.round(late.off[0] * 64));
  });

  it('Ember glow pulses slowly between a few levels; Prism turns its hue', () => {
    const e = fx('mastery_ember');
    const glows = new Set<number>();
    for (let t = 0; t < 1 / e.pulseHz!; t += 0.01) glows.add(+fxValues(e, t).glow.toFixed(4));
    expect(glows.size).toBeGreaterThan(3);
    expect(glows.size).toBeLessThanOrEqual(7);
    expect(Math.min(...glows)).toBeCloseTo(e.glow!);
    expect(Math.max(...glows)).toBeCloseTo(e.glow! + e.pulse!);
    expect(fxValues(e, 5).hue).toBe(0);
    const p = fx('mastery_prism');
    const hues = new Set<number>();
    for (let t = 0; t < 1 / p.hueHz!; t += 0.05) hues.add(fxValues(p, t).hue);
    expect(hues.size).toBe(24);
  });
});
