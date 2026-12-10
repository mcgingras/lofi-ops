/**
 * The kill counter and the charm as the player sees them: each classable gun (rifles, SMGs, LMGs,
 * shotguns, snipers, pistols, machine pistols) in the real ViewmodelRig at the hip and aimed, with
 * the trinkets fitted the way the match hook fits them, projected through a camera like the
 * renderer's viewmodel camera at 800x600. Both must be on screen in the hip view, on the gun, clear
 * of the bottom HUD band, not hidden behind the hands, and clear of the centre when aiming; the
 * counter must be big enough to read.
 */
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, describe, expect, it, vi } from 'vitest';

vi.mock('../src/client/render/textures', async (orig) => {
  const T = await import('three');
  const real = await orig<typeof import('../src/client/render/textures')>();
  const tex = new T.Texture();
  return { ...real, getTexture: () => tex, hasTexture: () => true, registerTexture: () => {}, bindTexture: () => {}, unbindTexture: () => {} };
});

// Canvas textures in node: a canvas that draws nothing.
const ctx2d = { fillStyle: '', clearRect() {}, fillRect() {} };
(globalThis as { document?: unknown }).document ??= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx2d }) };

import { ViewmodelRig, type ViewmodelPose } from '../src/client/game/viewmodel';
import '../src/client/features/weapons/viewmodels';
import { fitTrinkets, unfit, viewmodelOccluders } from '../src/client/features/progression/trinkets';
import { LOADOUT_WEAPONS } from '../src/shared/defs/weapons';

const W = 800;
const H = 600;
/** The HUD's bottom strip (ammo, weapon name, killstreaks). */
const HUD_TOP = 540;
/** The middle of the screen when aiming: the sights and what they look at. */
const ADS_BOX = { x0: W / 2 - 90, x1: W / 2 + 90, y0: H / 2 - 90, y1: H / 2 + 24 };

const CLASSES = ['ar', 'smg', 'lmg', 'shotgun', 'sniper', 'pistol', 'machinepistol'];
const GUNS = LOADOUT_WEAPONS.filter((w) => CLASSES.includes(w.class));

const pose = (time: number, ads: number): ViewmodelPose => ({ dt: 1 / 60, time, ads, move: 0, sprint: false, yaw: 0, pitch: 0, reload: -1, raise: -1, light: [1, 1, 1], prone: 0, crawl: 0, mantle: -1 });

const report: string[] = [];
const cam = new THREE.PerspectiveCamera(58, W / H, 0.01, 10);
cam.updateMatrixWorld();
const project = (v: THREE.Vector3) => {
  const p = v.clone().project(cam);
  return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H };
};
/** Screen rectangle of a mesh's corners. */
function screenRect(mesh: THREE.Mesh) {
  const g = mesh.geometry;
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const xs: number[] = [];
  const ys: number[] = [];
  for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) {
    const s = project(new THREE.Vector3(x, y, z).applyMatrix4(mesh.matrixWorld));
    xs.push(s.x);
    ys.push(s.y);
  }
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2 };
}
const overlaps = (r: { x0: number; x1: number; y0: number; y1: number }, b: typeof ADS_BOX) => r.x0 < b.x1 && r.x1 > b.x0 && r.y0 < b.y1 && r.y1 > b.y0;

/** Visible along with every ancestor (the raycaster ignores visibility: the parked knife and grenade hands). */
const shownInTree = (o: THREE.Object3D | null): boolean => !o || (o.visible && shownInTree(o.parent));

/** Is the point hidden behind another mesh of the viewmodel (the hands, the gun)? */
function hidden(scene: THREE.Object3D, point: THREE.Vector3, own: THREE.Object3D[]): boolean {
  const ray = new THREE.Raycaster(new THREE.Vector3(), point.clone().normalize(), 0.01, point.length() - 0.004);
  const hits = ray.intersectObject(scene, true).filter((h) => !own.some((o) => o === h.object || o.getObjectById(h.object.id)));
  return hits.some((h) => shownInTree(h.object) && (h.object as THREE.Mesh).isMesh && !((h.object as THREE.Mesh).geometry instanceof THREE.PlaneGeometry));
}

function fitted(model: string, ads: number) {
  const scene = new THREE.Scene();
  const rig = new ViewmodelRig(scene);
  rig.setWeapon(model, [], 'none');
  for (let i = 0; i < 90; i++) rig.update(pose(i / 60, ads));
  const vm = rig.model!;
  const mount = vm.spec.mount!;
  const f = fitTrinkets(mount.root, vm, mount, mount.parts, 'toy_car', true, vm.spec.hip.clone().negate(), viewmodelOccluders(vm.group), vm.spec.ads.clone().negate());
  for (let i = 0; i < 60; i++) {
    rig.update(pose(1.5 + i / 60, ads));
    scene.updateMatrixWorld(true);
    f.charm!.update(1 / 60, null);
  }
  scene.updateMatrixWorld(true);
  const plate = f.counter!.mesh;
  const sprite = f.charm!.pivot.children.find((c) => (c as THREE.Mesh).geometry instanceof THREE.PlaneGeometry) as THREE.Mesh;
  // The gun on screen: its own meshes' corners in front of the camera (the stock runs past it).
  const pts: { x: number; y: number }[] = [];
  const v = new THREE.Vector3();
  for (const part of mount.parts)
    part.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.computeBoundingBox();
      const bb = mesh.geometry.boundingBox!;
      for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) {
        v.set(x, y, z).applyMatrix4(mesh.matrixWorld);
        if (v.z < -0.05) pts.push(project(v));
      }
    });
  const clampX = (x: number) => Math.max(0, Math.min(W, x));
  const clampY = (y: number) => Math.max(0, Math.min(H, y));
  const gunRect = { x0: clampX(Math.min(...pts.map((c) => c.x))), x1: clampX(Math.max(...pts.map((c) => c.x))), y0: clampY(Math.min(...pts.map((c) => c.y))), y1: clampY(Math.max(...pts.map((c) => c.y))) };
  const res = {
    counter: screenRect(plate),
    charm: screenRect(sprite),
    gun: gunRect,
    counterHidden: hidden(scene, plate.getWorldPosition(new THREE.Vector3()), [plate]),
    charmHidden: hidden(scene, sprite.getWorldPosition(new THREE.Vector3()), [f.charm!.pivot]),
  };
  unfit(f);
  rig.dispose();
  return res;
}


describe('trinkets in the first-person view (800x600)', () => {
  for (const w of GUNS) {
    it(`${w.class} ${w.id}: counter and charm read in the hip view, clear of the sights when aiming`, () => {
      const hip = fitted(w.model, 0);
      const c = hip.counter;
      const k = hip.charm;
      report.push(`${w.class.padEnd(13)} ${w.id.padEnd(10)} counter (${c.cx.toFixed(0)}, ${c.cy.toFixed(0)}) ${(c.x1 - c.x0).toFixed(0)}x${(c.y1 - c.y0).toFixed(0)}px  charm (${k.cx.toFixed(0)}, ${k.cy.toFixed(0)}) ${(k.x1 - k.x0).toFixed(0)}x${(k.y1 - k.y0).toFixed(0)}px  gun x ${hip.gun.x0.toFixed(0)}..${hip.gun.x1.toFixed(0)} y ${hip.gun.y0.toFixed(0)}..${hip.gun.y1.toFixed(0)} hid ${hip.counterHidden ? 'C' : ''}${hip.charmHidden ? 'K' : ''}`);
      for (const [name, r] of [['counter', c], ['charm', k]] as const) {
        expect(r.x0, `${name} left`).toBeGreaterThan(0);
        expect(r.x1, `${name} right`).toBeLessThan(W);
        expect(r.y0, `${name} top`).toBeGreaterThan(0);
        expect(r.y1, `${name} above the HUD strip`).toBeLessThan(HUD_TOP);
      }
      // On the gun: the counter (standing off the left flank) and the charm (hanging beside it)
      // inside the gun's screen area, give or take their own half width.
      const half = (r: { x0: number; x1: number }) => (r.x1 - r.x0) / 2;
      expect(c.cx, 'counter on the gun (x)').toBeGreaterThan(hip.gun.x0 - half(c) - 2);
      expect(c.cx).toBeLessThan(hip.gun.x1);
      expect(c.cy, 'counter on the gun (y)').toBeGreaterThan(hip.gun.y0);
      expect(c.cy).toBeLessThan(hip.gun.y1);
      expect(k.cx, 'charm by the gun (x)').toBeGreaterThan(hip.gun.x0 - 2 * half(k));
      expect(k.cx).toBeLessThan(hip.gun.x1);
      expect(k.cy, 'charm by the gun (y)').toBeGreaterThan(hip.gun.y0);
      // Readable: the counter's digits need ~18 px across.
      expect(c.x1 - c.x0, 'counter width').toBeGreaterThanOrEqual(18);
      expect(k.x1 - k.x0, 'charm width').toBeGreaterThanOrEqual(12);
      expect(hip.counterHidden, 'counter behind the hands').toBe(false);
      expect(hip.charmHidden, 'charm behind the hands').toBe(false);
      // Not in the middle of the hip view either (the crosshair).
      expect(overlaps(c, ADS_BOX), 'counter in the centre (hip)').toBe(false);
      expect(overlaps(k, ADS_BOX), 'charm in the centre (hip)').toBe(false);
      const ads = fitted(w.model, 1);
      report.push(`   ads counter ${ads.counter.x0.toFixed(0)}..${ads.counter.x1.toFixed(0)} x ${ads.counter.y0.toFixed(0)}..${ads.counter.y1.toFixed(0)}  charm ${ads.charm.x0.toFixed(0)}..${ads.charm.x1.toFixed(0)} x ${ads.charm.y0.toFixed(0)}..${ads.charm.y1.toFixed(0)}`);
      expect(overlaps(ads.counter, ADS_BOX), `counter in the sights (ADS at ${ads.counter.cx.toFixed(0)},${ads.counter.cy.toFixed(0)})`).toBe(false);
      expect(overlaps(ads.charm, ADS_BOX), `charm in the sights (ADS at ${ads.charm.cx.toFixed(0)},${ads.charm.cy.toFixed(0)})`).toBe(false);
    });
  }
  afterAll(() => {
    if (process.env.TRINKET_REPORT) writeFileSync(process.env.TRINKET_REPORT, report.join('\n') + '\n');
  });
});
