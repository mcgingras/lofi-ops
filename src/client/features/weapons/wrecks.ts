/**
 * Exploding cars and barrels on the client (MapData.explosives): the fireball, shake and boom when
 * one goes up (`weapons.propboom`), then a charred shell over it with flames and a smoke column
 * that die down over a few seconds. `weapons.props` (on join, on a reset) says which are wrecks.
 */
import * as THREE from 'three';
import type { Explosive } from '../../../shared/maps/types';
import { sfx } from '../../game/audio';
import type { Match } from '../../game/match';
import { onFeature, registerMatchHook } from '../../registry';
import { getTexture } from '../../render/textures';
import { blastFeel } from './camfx';
import { blastJolt } from './equipment';

/** Seconds a wreck keeps burning, and smoking after that. */
const BURN_SEC = 9;
const SMOKE_SEC = 16;

interface Wreck {
  shell: THREE.Mesh;
  fire: THREE.Sprite[];
  /** Room time it went up (null: already a wreck when we arrived, no fire). */
  at: number | null;
  nextSmoke: number;
}

interface Particle {
  sprite: THREE.Sprite;
  vel: THREE.Vector3;
  life: number;
  max: number;
  grow: number;
  fade: number;
}

const wrecks = new Map<number, Wreck>();
const particles: Particle[] = [];
/** A wreck list that arrived before the map had built (applied once it has). */
let pending: number[] | null = null;

const explosivesOf = (m: Match): readonly Explosive[] => m.map?.map.explosives ?? [];

function sprite(m: Match, color: number, additive: boolean, opacity: number): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: getTexture('glow'), color, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.renderer.scene.add(s);
  return s;
}

function particle(m: Match, at: THREE.Vector3, o: { color: number; additive: boolean; size: number; vel: THREE.Vector3; life: number; grow: number; opacity: number }): void {
  const s = sprite(m, o.color, o.additive, o.opacity);
  s.position.copy(at);
  s.scale.setScalar(o.size);
  particles.push({ sprite: s, vel: o.vel, life: o.life, max: o.life, grow: o.grow, fade: o.opacity });
}

const rnd = (a: number) => (Math.random() * 2 - 1) * a;

/** The burnt shell (a dark box just over the prop) and its flames. */
function makeWreck(m: Match, e: Explosive, at: number | null): Wreck {
  const pad = 0.03;
  const size = new THREE.Vector3(e.max.x - e.min.x + pad * 2, e.max.y - e.min.y + pad, e.max.z - e.min.z + pad * 2);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), new THREE.MeshBasicMaterial({ color: 0x2a241e }));
  shell.position.set((e.min.x + e.max.x) / 2, e.min.y + size.y / 2, (e.min.z + e.max.z) / 2);
  m.renderer.scene.add(shell);
  const fire: THREE.Sprite[] = [];
  if (at !== null) {
    const n = e.kind === 'car' ? 6 : 2;
    for (let i = 0; i < n; i++) {
      const s = sprite(m, i % 2 ? 0xff6a10 : 0xffa030, true, 1);
      s.position.set(shell.position.x + rnd(size.x * 0.3), e.max.y + 0.35, shell.position.z + rnd(size.z * 0.3));
      fire.push(s);
    }
  }
  return { shell, fire, at, nextSmoke: 0 };
}

function dropWreck(w: Wreck): void {
  w.shell.removeFromParent();
  w.shell.geometry.dispose();
  (w.shell.material as THREE.Material).dispose();
  for (const f of w.fire) {
    f.removeFromParent();
    f.material.dispose();
  }
}

function clearAll(): void {
  for (const w of wrecks.values()) dropWreck(w);
  wrecks.clear();
  for (const p of particles.splice(0)) {
    p.sprite.removeFromParent();
    p.sprite.material.dispose();
  }
}

/** Prop `i` blows up now: fireball, debris sparks, smoke, sound and shake; it becomes a wreck. */
function propBoom(m: Match, i: number, x: number, y: number, z: number): void {
  const e = explosivesOf(m)[i];
  if (!e) return;
  const car = e.kind === 'car';
  const at = new THREE.Vector3(x, y, z);
  const big = car ? 1 : 0.6;
  // Fireball: a few big hot glows that swell and fade, then black smoke rolling up.
  for (let k = 0; k < (car ? 7 : 4); k++)
    particle(m, at.clone().add(new THREE.Vector3(rnd(1.2 * big), rnd(0.4) + 0.3, rnd(1.2 * big))), { color: k % 3 ? 0xff9a30 : 0xffe080, additive: true, size: (3 + Math.random() * 2) * big, vel: new THREE.Vector3(rnd(1.5), 2 + Math.random() * 2, rnd(1.5)), life: 0.5 + Math.random() * 0.3, grow: 4 * big, opacity: 1 });
  for (let k = 0; k < (car ? 8 : 4); k++)
    particle(m, at.clone().add(new THREE.Vector3(rnd(1), 0.5, rnd(1))), { color: 0x2a2622, additive: false, size: 1.6 * big, vel: new THREE.Vector3(rnd(1), 2.5 + Math.random() * 2, rnd(1)), life: 2 + Math.random(), grow: 1.6, opacity: 0.75 });
  m.effects.puff('spark', { x, y, z }, { x: 0, y: 1, z: 0 }, car ? 30 : 14);
  m.effects.puff('dust', { x, y: e.min.y + 0.1, z }, { x: 0, y: 1, z: 0 }, car ? 24 : 10);
  sfx.play(car ? 'weapons.rocketboom.big' : 'weapons.rocketboom', { at: { x, y, z }, volume: 1.8, range: 'far' });
  const cam = m.renderer.cam.position;
  const [shake, ring] = blastFeel('frag', Math.hypot(cam.x - x, cam.y - y, cam.z - z) / (car ? 1.4 : 1.1));
  blastJolt(m, shake, ring);
  const old = wrecks.get(i);
  if (old) dropWreck(old);
  wrecks.set(i, makeWreck(m, e, m.time));
}

/** Match the wrecks to the server's list (no fire for ones that went up before we got here). */
function syncWrecks(m: Match, gone: number[]): void {
  const keep = new Set(gone);
  for (const [i, w] of wrecks) {
    if (keep.has(i)) continue;
    dropWreck(w);
    wrecks.delete(i);
  }
  const defs = explosivesOf(m);
  for (const i of gone) if (!wrecks.has(i) && defs[i]) wrecks.set(i, makeWreck(m, defs[i]!, null));
}

registerMatchHook('weapons.wrecks', {
  start(m) {
    clearAll();
    pending = null;
    const offs = [
      onFeature('weapons.propboom', (d) => propBoom(m, d.i, d.x, d.y, d.z)),
      onFeature('weapons.props', (d) => {
        // It can land before the map has built: hold it until then.
        if (m.map) syncWrecks(m, d.gone);
        else pending = d.gone;
      }),
    ];
    return () => {
      offs.forEach((f) => f());
      clearAll();
      pending = null;
    };
  },
  frame(m, dt) {
    if (pending && m.map) {
      syncWrecks(m, pending);
      pending = null;
    }
    for (let k = particles.length - 1; k >= 0; k--) {
      const p = particles[k]!;
      p.life -= dt;
      if (p.life <= 0) {
        p.sprite.removeFromParent();
        p.sprite.material.dispose();
        particles.splice(k, 1);
        continue;
      }
      p.sprite.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(Math.max(0, 1 - 1.5 * dt));
      p.sprite.scale.multiplyScalar(1 + (p.grow / Math.max(1, p.sprite.scale.x)) * dt);
      p.sprite.material.opacity = p.fade * Math.min(1, (p.life / p.max) * 1.5);
    }
    for (const w of wrecks.values()) {
      if (w.at === null) continue;
      const age = m.time - w.at;
      // Flames flicker and die down; smoke keeps rising a while longer.
      const burn = Math.max(0, 1 - age / BURN_SEC);
      for (const f of w.fire) {
        f.visible = burn > 0;
        f.scale.setScalar((1.4 + Math.random() * 0.6) * (0.5 + burn));
        f.material.opacity = Math.min(1, burn * 1.6) * (0.75 + Math.random() * 0.25);
      }
      if (age < SMOKE_SEC && m.time >= w.nextSmoke) {
        w.nextSmoke = m.time + 0.25;
        const top = new THREE.Vector3(w.shell.position.x + rnd(0.4), w.shell.position.y + 0.6, w.shell.position.z + rnd(0.4));
        const thick = 1 - age / SMOKE_SEC;
        particle(m, top, { color: 0x302c28, additive: false, size: 0.8, vel: new THREE.Vector3(rnd(0.3) + 0.3, 1.6, rnd(0.3)), life: 3, grow: 1.2, opacity: 0.55 * thick });
      }
    }
  },
});
