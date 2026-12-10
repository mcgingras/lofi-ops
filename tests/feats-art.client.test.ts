/**
 * Feats on the client: the pixel art (feats-art.ts, career emblems in emblems.ts), the calling
 * card badge against a recording 2D context, the pushed state (feats-state.ts), and the 3D side of
 * trinkets.ts: the charm pendulum and where the counter plate and the charm mount on real guns.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { drawCallingCard } from '../src/client/features/progression/badges';
import { emblemPixelsFor, featEmblemPixels } from '../src/client/features/progression/emblems';
import { CARD_ART_IDS, CARD_H, CARD_W, cardPixels, CHARM_ART_IDS, charmPixels, COUNTER_H, COUNTER_W, counterPixels, drawPixelMap, mysteryPixels } from '../src/client/features/progression/feats-art';
import { featsState } from '../src/client/features/progression/feats-state';
import { gunBoxes, gunSurface, Pendulum, trinketMounts } from '../src/client/features/progression/trinkets';
import { FURNITURE, GUNS, Kit } from '../src/client/features/weapons/gunkit';
import { dispatchFeature, nameBadges } from '../src/client/registry';
import { CARDS, CHARMS, FEAT_EMBLEMS } from '../src/shared/defs/feats';

function recorder() {
  const ops: { style: string; args: number[] }[] = [];
  const g = {
    fillStyle: '' as unknown,
    clearRect() {},
    fillRect(...a: number[]) {
      ops.push({ style: String(g.fillStyle), args: a });
    },
  };
  return { g: g as unknown as CanvasRenderingContext2D, ops };
}
const filled = (px: (string | null)[]) => px.filter(Boolean).length;
const colours = (px: (string | null)[]) => new Set(px.filter(Boolean));

describe('feat art', () => {
  it('every charm, card and career emblem has its own art', () => {
    expect(CHARM_ART_IDS.sort()).toEqual(CHARMS.map((c) => c.id).sort());
    expect(CARD_ART_IDS.sort()).toEqual(CARDS.map((c) => c.id).sort());
    const seen = new Set<string>();
    for (const c of CHARMS) {
      const m = charmPixels(c.id);
      expect([m.w, m.h, m.px.length]).toEqual([16, 16, 256]);
      expect(filled(m.px), c.id).toBeGreaterThan(40);
      expect(colours(m.px).size, c.id).toBeGreaterThanOrEqual(3);
      // The ring it hangs from is on the top rows, centred.
      expect(m.px.slice(0, 48).filter(Boolean).length, c.id).toBeGreaterThan(0);
      seen.add(JSON.stringify(m.px));
    }
    for (const c of CARDS) {
      const m = cardPixels(c.id);
      expect([m.w, m.h]).toEqual([CARD_W, CARD_H]);
      expect(filled(m.px), c.id).toBe(CARD_W * CARD_H); // opaque banner
      expect(m.px[0], `${c.id} frame`).toBe('#0a0a0a');
      seen.add(JSON.stringify(m.px));
    }
    for (const e of FEAT_EMBLEMS) {
      const px = featEmblemPixels(e.id);
      expect(px.length).toBe(576);
      expect(filled(px), e.id).toBeGreaterThan(60);
      expect(emblemPixelsFor(e.id)).toBe(px);
      seen.add(JSON.stringify(px));
    }
    expect(seen.size).toBe(CHARMS.length + CARDS.length + FEAT_EMBLEMS.length);
    expect(emblemPixelsFor('prestige_3')).toHaveLength(576);
    expect(emblemPixelsFor('nope')).toBeNull();
    expect(cardPixels('nope')).toBe(cardPixels(null));
    expect(charmPixels('nope')).toBe(mysteryPixels());
  });

  it('the counter plate shows the count in lit digits with dim leading zeros', () => {
    const lit = (n: number) => counterPixels(n).px.filter((c) => c === '#ffd84a').length;
    const dim = (n: number) => counterPixels(n).px.filter((c) => c === '#5a4a1a').length;
    const m = counterPixels(500);
    expect([m.w, m.h]).toEqual([COUNTER_W, COUNTER_H]);
    expect(lit(500)).toBeGreaterThan(20);
    expect(dim(500)).toBeGreaterThan(10); // "00" in front
    expect(dim(12345)).toBe(0);
    expect(counterPixels(501)).not.toEqual(counterPixels(500));
    expect(counterPixels(999999)).toEqual(counterPixels(99999));
  });

  it('drawPixelMap paints each filled pixel once at the scale', () => {
    const r = recorder();
    const m = charmPixels('lucky_coin');
    drawPixelMap(r.g, m, 10, 20, 2);
    expect(r.ops).toHaveLength(filled(m.px));
    for (const o of r.ops) {
      expect(o.args[0]! >= 10 && o.args[0]! < 10 + 32).toBe(true);
      expect(o.args[2]).toBe(2);
    }
  });
});

describe('calling cards on the HUD', () => {
  it('pushes fill the state; the scoreboard badge draws only for players with a card and room', () => {
    dispatchFeature('progression.cards', { cards: { a: 'clutch', b: null } });
    dispatchFeature('progression.gear', { p: 'a', charms: { ak47: 'lucky_coin' } });
    dispatchFeature('progression.counters', { counters: { ak47: 512 }, reset: true });
    expect(featsState.cardOf('a')).toBe('clutch');
    expect(featsState.cardOf('b')).toBeNull();
    expect(featsState.charmOf('a', 'ak47')).toBe('lucky_coin');
    expect(featsState.counterOf('ak47')).toBe(512);
    dispatchFeature('progression.counters', { counters: { m1911: 3 }, reset: true });
    expect(featsState.counterOf('ak47')).toBeNull();

    const badge = nameBadges.get('progression.card')!;
    const r = recorder();
    expect(badge(r.g, 'b', 0, 0, 12, 500)).toBe(0);
    expect(badge(r.g, 'a', 0, 0, 12, 10)).toBe(0); // no room
    expect(r.ops).toHaveLength(0);
    expect(drawCallingCard(r.g, 'a', 5, 5, 12)).toBe(CARD_W);
    expect(r.ops).toHaveLength(CARD_W * CARD_H);
  });
});

describe('charm pendulum', () => {
  const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  it('hangs straight down at rest', () => {
    const p = new Pendulum(0.03);
    const d = p.step(1 / 60, at(0, 1, 0));
    expect(d.y).toBeCloseTo(-1);
    for (let i = 0; i < 60; i++) p.step(1 / 60, at(0, 1, 0));
    expect(p.angle).toBeLessThan(1e-3);
  });

  it('swings back when the pivot jerks sideways, then settles; never past its cone', () => {
    const p = new Pendulum(0.03);
    p.step(1 / 60, at(0, 1, 0));
    let max = 0;
    let x = 0;
    // A fast sweep to +x for a quarter second (a quick turn), then hold.
    for (let i = 0; i < 15; i++) {
      x += 0.04;
      const d = p.step(1 / 60, at(x, 1, 0));
      if (i > 2) expect(d.x).toBeLessThan(0); // trails behind the motion
      max = Math.max(max, p.angle);
    }
    expect(max).toBeGreaterThan(0.3);
    expect(max).toBeLessThanOrEqual(p.maxAngle + 1e-6);
    for (let i = 0; i < 600; i++) p.step(1 / 60, at(x, 1, 0));
    expect(p.angle).toBeLessThan(0.02);
  });

  it('snaps back to hanging after a teleport or a long hitch', () => {
    const p = new Pendulum(0.03);
    for (let i = 0; i < 10; i++) p.step(1 / 60, at(i * 0.05, 1, 0));
    expect(p.angle).toBeGreaterThan(0.05);
    const d = p.step(1 / 60, at(50, 1, 0));
    expect(d.y).toBeCloseTo(-1);
    p.step(1 / 60, at(50.2, 1, 0));
    expect(p.step(1, at(50.2, 1, 0)).y).toBeCloseTo(-1);
  });
});

describe('trinket mounts (side view: third person; the first-person view is feats-trinkets-view.client.test.ts)', () => {
  const mat = () => new THREE.MeshBasicMaterial();
  const build = (model: string) => {
    const root = new THREE.Group();
    const b = GUNS[model]!(new Kit(root, mat, null, FURNITURE[model] ?? 'poly'), []);
    return { root, b, at: trinketMounts(b, gunBoxes(root, root.children.slice())) };
  };

  for (const model of ['ak47', 'm16', 'mp5k', 'spas12', 'l96a1', 'm1911', 'python']) {
    it(`${model}: counter flat on the left of the receiver below the sights, charm beside the gun's lower left edge`, () => {
      const { root, b, at } = build(model);
      const bounds = new THREE.Box3().setFromObject(root);
      const c = at.counter.pos;
      const s = gunSurface(gunBoxes(root, root.children.slice()));
      // Seen from the side: flat on the flank (facing -x), 3 mm proud of the face at that point.
      expect(new THREE.Vector3(0, 0, 1).applyQuaternion(at.counter.rot).x).toBeCloseTo(-1);
      expect(s.leftX(c.y, c.z)! - c.x).toBeCloseTo(0.003, 3);
      expect(c.z).toBeGreaterThan(bounds.min.z);
      expect(c.z).toBeLessThan(bounds.max.z);
      expect(c.y + at.counter.h / 2).toBeLessThan(b.sightY);
      // The charm hangs beside the gun (left of it), under the sight line, within its length.
      expect(at.charm.x).toBeLessThan(bounds.min.x + 0.01);
      expect(at.charm.y).toBeLessThan(b.sightY);
      expect(at.charm.z).toBeGreaterThan(bounds.min.z);
      expect(at.charm.z).toBeLessThan(bounds.max.z);
    });
  }
});
