/**
 * Gun accessories from feats (shared/defs/feats.ts), as a match hook that only reads the engine:
 *
 *   kill counter   a glowing pixel plate (counterPixels on a canvas texture) on the left side of
 *                  the receiver of my first-person gun, live from `progression.counters`; it sits
 *                  low on the receiver flank so it never covers the sights.
 *   charm          a 16x16 pixel trinket on a short link, hanging under the rear of the gun (pistols:
 *                  under the front of the frame), first person on my gun and third person on every
 *                  soldier's worn gun, swinging as a pendulum.
 *
 * Mounting: the viewmodel exposes the gun's frame (`ViewmodelSpec.mount`: the gun root, its own
 * meshes and grip / fore / muzzle / sight points), the worldmodels its worn kit build
 * (`wornGun`). `gunSurface` turns the gun's meshes into boxes in that frame and finds the left face
 * and the underside at a point, so the plate sits flush and the charm hangs from the stock / frame
 * whatever the model. Both rebuild when the model identity changes (weapon, attachments, camo).
 *
 * Swing: `Pendulum` is a point mass on a rod (Verlet, sub-stepped, damped, cone-limited) simulated
 * in the world: the pivot's world position comes from the gun frame (for the viewmodel, mapped
 * through the world camera, so turning, strafing, recoil and the walk bob all throw it), gravity
 * pulls it down, and the rod direction is turned back into a rotation in the gun's frame.
 */
import * as THREE from 'three';
import { WEAPON_BY_ID } from '../../../shared/defs/weapons';
import type { Match } from '../../game/match';
import type { GunMount } from '../../render/models/viewmodels';
import { registerMatchHook } from '../../registry';
import type { Soldier } from '../../render/models/soldier';
import { wornGun } from '../weapons/worldmodels';
import { charmPixels, COUNTER_H, COUNTER_W, counterPixels, drawPixelMap, type PixelMap } from './feats-art';
import { featsState } from './feats-state';

// ---------------------------------------------------------------------------------------------
// Pendulum
// ---------------------------------------------------------------------------------------------

const GRAVITY = new THREE.Vector3(0, -9.81, 0);
const DOWN = new THREE.Vector3(0, -1, 0);

/** A damped point mass on a rod hanging from a moving pivot (world space). */
export class Pendulum {
  readonly bob = new THREE.Vector3();
  private prev = new THREE.Vector3();
  private pivot = new THREE.Vector3();
  private ready = false;
  private v = new THREE.Vector3();
  private p = new THREE.Vector3();
  private d = new THREE.Vector3();
  private axis = new THREE.Vector3();

  constructor(
    readonly length: number,
    /** Velocity decay per second (higher settles faster). */
    readonly damping = 2.2,
    /** Largest angle from straight down (radians). */
    readonly maxAngle = 1.25,
  ) {}

  /** Snap to hanging straight down from `pivot`. */
  reset(pivot: THREE.Vector3): void {
    this.pivot.copy(pivot);
    this.bob.copy(pivot).addScaledVector(DOWN, this.length);
    this.prev.copy(this.bob);
    this.ready = true;
  }

  /** Advance `dt` seconds with the pivot now at `pivot`; returns the unit rod direction (world). */
  step(dt: number, pivot: THREE.Vector3, out = new THREE.Vector3()): THREE.Vector3 {
    // A teleport (respawn, killcam cut) or a long hitch: start hanging again.
    if (!this.ready || dt <= 0 || dt > 0.25 || pivot.distanceToSquared(this.pivot) > 4) this.reset(pivot);
    else {
      const n = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = dt / n;
      const keep = Math.exp(-this.damping * h);
      for (let i = 1; i <= n; i++) {
        this.p.lerpVectors(this.pivot, pivot, i / n);
        this.v.subVectors(this.bob, this.prev).multiplyScalar(keep);
        this.prev.copy(this.bob);
        this.bob.add(this.v).addScaledVector(GRAVITY, h * h);
        this.constrain(this.p);
      }
      this.pivot.copy(pivot);
    }
    return out.subVectors(this.bob, this.pivot).normalize();
  }

  private constrain(pivot: THREE.Vector3): void {
    const d = this.d.subVectors(this.bob, pivot);
    const len = d.length() || 1e-6;
    d.multiplyScalar(1 / len);
    // Keep within the cone around straight down (it can't swing up through the gun).
    const angle = Math.acos(Math.max(-1, Math.min(1, d.dot(DOWN))));
    if (angle > this.maxAngle) {
      const axis = this.axis.crossVectors(DOWN, d);
      if (axis.lengthSq() < 1e-9) axis.set(1, 0, 0);
      d.copy(DOWN).applyAxisAngle(axis.normalize(), this.maxAngle);
      // Lose the outward speed at the limit.
      this.prev.lerp(this.bob, 0.5);
    }
    this.bob.copy(pivot).addScaledVector(d, this.length);
  }

  /** Angle from straight down (radians). */
  get angle(): number {
    const d = this.d.subVectors(this.bob, this.pivot).normalize();
    return Math.acos(Math.max(-1, Math.min(1, d.dot(DOWN))));
  }
}

// ---------------------------------------------------------------------------------------------
// Mount math
// ---------------------------------------------------------------------------------------------

interface Box {
  min: THREE.Vector3;
  max: THREE.Vector3;
}

/** The gun's meshes as boxes in `root` space. */
export function gunBoxes(root: THREE.Object3D, parts: readonly THREE.Object3D[]): Box[] {
  root.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const m = new THREE.Matrix4();
  const out: Box[] = [];
  for (const part of parts) {
    part.traverseVisible((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      g.boundingBox ?? g.computeBoundingBox();
      if (!g.boundingBox) return;
      const b = g.boundingBox.clone().applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld));
      out.push({ min: b.min, max: b.max });
    });
  }
  return out;
}

/** Surface lookups on the gun's boxes (root space; the barrel runs along -z, left is -x). */
export function gunSurface(boxes: readonly Box[]) {
  const all = new THREE.Box3();
  for (const b of boxes) all.union(new THREE.Box3(b.min, b.max));
  return {
    bounds: all,
    /** The left face (smallest x) of the parts covering (y, z), or null. */
    leftX(y: number, z: number): number | null {
      let x: number | null = null;
      for (const b of boxes) if (y >= b.min.y && y <= b.max.y && z >= b.min.z && z <= b.max.z) x = x === null ? b.min.x : Math.min(x, b.min.x);
      return x;
    },
    /** The underside (smallest y) of the parts covering (x, z), or null. */
    bottomY(x: number, z: number): number | null {
      let y: number | null = null;
      for (const b of boxes) if (x >= b.min.x - 0.004 && x <= b.max.x + 0.004 && z >= b.min.z && z <= b.max.z) y = y === null ? b.min.y : Math.min(y, b.min.y);
      return y;
    },
  };
}

export interface TrinketMounts {
  /** Counter plate: centre, size (metres) and rotation (its face turned to the eye). */
  counter: { pos: THREE.Vector3; w: number; h: number; rot: THREE.Quaternion };
  /** Where the charm's link hangs from. */
  charm: THREE.Vector3;
  /** Charm sprite size (metres), its link length, and its turn about the vertical (face to the eye). */
  charmSize: number;
  charmLink: number;
  charmYaw: number;
}

/** Third person and dropped guns: a viewer off to the gun's left (charms face sideways). */
const SIDE_EYE = new THREE.Vector3(-10, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);
/** tan(half the vertical FOV) of the viewmodel camera (renderer.ts `vmCam`, 58 degrees). */
const VM_TAN = Math.tan(THREE.MathUtils.degToRad(29));
/**
 * Where on the first-person screen the trinkets should sit, as normalised device y (-1 bottom,
 * +1 top): the lower middle, above the HUD's bottom strip (ndc -0.8 is y 540 of 600) and below the
 * sight picture.
 */
const COUNTER_NDC = -0.5;
const CHARM_NDC = -0.55;
const NDC_FLOOR = -0.74;
const NDC_CEIL = -0.2;
/** How far below the screen centre (ndc) trinkets stay when aiming (0.1 = 30 px of 600). */
const ADS_CLEAR = 0.1;

/** How far a point sits to the side of the screen centre, as a fraction of the screen height (aspect-free). */
const sideOff = (eye: THREE.Vector3, p: THREE.Vector3) => ((p.x - eye.x) / (Math.max(1e-3, eye.z - p.z) * VM_TAN)) * 0.5;
/** Far enough to the side when aiming (0.17 of the height: ~100 px at 600). */
const ADS_SIDE = 0.17;

/** Screen height (ndc y) of a point seen from `eye` (gun space lined up with the camera at rest). */
const ndcY = (eye: THREE.Vector3, p: THREE.Vector3) => (p.y - eye.y) / (Math.max(1e-3, eye.z - p.z) * VM_TAN);

/** True when the straight line from the eye to `p` passes through any box (stopping `gap` short of `p`). */
function blocked(eye: THREE.Vector3, p: THREE.Vector3, occluders: readonly Box[], gap = 0.006): boolean {
  const d = new THREE.Vector3().subVectors(p, eye);
  const len = d.length() - gap;
  if (len <= 0) return false;
  const ray = new THREE.Ray(eye, d.normalize());
  const hit = new THREE.Vector3();
  const box = new THREE.Box3();
  for (const b of occluders) {
    // A few millimetres of slack: boxes of rotated parts, the hands' small idle motion.
    box.set(b.min, b.max).expandByScalar(0.004);
    if (box.containsPoint(eye)) continue;
    if (ray.intersectBox(box, hit) && hit.distanceTo(eye) < len) return true;
  }
  return false;
}

/**
 * Counter plate and charm pivot for a gun (points in its root space). `boxes` are the gun's own
 * parts (surfaces to mount on); `occluders` everything that can hide them (the hands too).
 *
 * First person (`eye` = the hip camera in the gun's frame, i.e. minus the hip offset; the viewmodel
 * camera is the scene origin): candidates run along the gun's left flank; the ones the eye can see
 * (nothing between, the hands included) and that land in the lower middle of the screen (above the
 * HUD strip, below the sights) win, nearest the target height. Both face the eye, so they read
 * as small angled plates instead of slivers edge-on along the flank.
 * - Counter: the top of the receiver's left face (the outermost span under the sights), from the
 *   grip forward: on rifles that lands ahead of the right hand, around the magazine well.
 * - Charm: hangs beside the lower left edge of the gun from the grip forward (handguard, or a
 *   pistol's frame and slide), never under it, where the gun would hide it from the eye above.
 * Third person (no `eye`): the counter isn't shown; the charm hangs beside the handguard.
 */
export function trinketMounts(
  m: Pick<GunMount, 'grip' | 'fore' | 'muzzle' | 'sightY' | 'pistol'>,
  boxes: readonly Box[],
  eye: THREE.Vector3 = SIDE_EYE,
  occluders: readonly Box[] = boxes,
  /** The camera when aiming, in the gun's frame (minus the ADS offset): nothing may reach the sight picture. */
  adsEye: THREE.Vector3 | null = null,
): TrinketMounts {
  const s = gunSurface(boxes);
  const b = s.bounds;
  const has = Number.isFinite(b.min.x);
  const firstPerson = eye !== SIDE_EYE;
  const w = m.pistol ? 0.03 : 0.04;
  const h = (w * COUNTER_H) / COUNTER_W;
  const front = has ? b.min.z + 0.02 : m.muzzle.z;
  const back = m.grip.z - 0.01;

  /** Clear of the sight picture when aiming: the point sits at least ADS_CLEAR below the screen centre. */
  const clearOfSights = (p: THREE.Vector3) => !adsEye || ndcY(adsEye, p) < -ADS_CLEAR || Math.abs(sideOff(adsEye, p)) > ADS_SIDE;

  /** The receiver's left face at z: its outermost x and the top of that span (under the sights). */
  const face = (z: number): { x: number; top: number } | null => {
    const lo = m.grip.y + 0.005;
    const hi = m.sightY - 0.01;
    let best: number | null = null;
    for (let y = lo; y <= hi; y += 0.002) {
      const x = s.leftX(y, z);
      if (x !== null && (best === null || x < best - 1e-4)) best = x;
    }
    if (best === null) return null;
    let top = -Infinity;
    for (let y = lo; y <= hi; y += 0.002) if ((s.leftX(y, z) ?? Infinity) <= best + 0.004) top = Math.max(top, y);
    return { x: best, top };
  };

  /** The plate at z, `down` below the top of the receiver face (pistols may need it lower, off the sights). */
  const plate = (z: number, down = 0) => {
    const f = face(z);
    if (!f) return null;
    const y = Math.min(f.top - h / 2, m.sightY - 0.03) - down;
    const x = s.leftX(y, z);
    if (x === null || x > f.x + 0.006) return null;
    const pos = new THREE.Vector3(x, y, z);
    const rot = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eye, pos, UP));
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(rot);
    if (n.x > -0.05) {
      // A viewer on the right or dead ahead: lie flat on the left flank.
      rot.setFromAxisAngle(UP, -Math.PI / 2);
      n.set(-1, 0, 0);
    }
    // Out from the flank so the angled plate's back edge clears it.
    pos.x -= (w / 2) * Math.sqrt(Math.max(0, 1 - n.x * n.x)) + 0.003;
    return { pos, w, h, rot };
  };

  const size = m.pistol ? 0.024 : 0.034;
  const link = size * 0.35;
  /** A charm hanging beside the gun's left face at z, its pivot `up` above the underside there. */
  const hang = (z: number, up = 0) => {
    const bottom = s.bottomY(0, z) ?? (has ? b.min.y : m.grip.y - 0.05);
    const py = bottom + up;
    let edge: number | null = null;
    for (let y = py; y <= py + 0.03; y += 0.002) {
      const x = s.leftX(y, z);
      if (x !== null) edge = edge === null ? x : Math.min(edge, x);
    }
    const pivot = new THREE.Vector3((edge ?? (has ? b.min.x : 0)) - size * 0.55, py + 0.006, z);
    return { pivot, centre: pivot.clone().add(new THREE.Vector3(0, -link - size * 0.44, 0)), bottom: pivot.clone().add(new THREE.Vector3(0, -link - size, 0)) };
  };

  const charmYawAt = (p: THREE.Vector3) => Math.atan2(eye.x - p.x, eye.z - p.z);

  // Candidates along the gun (rear to front).
  const zs: number[] = [];
  for (let z = back; z >= front; z -= 0.01) zs.push(z);

  let counter = plate(THREE.MathUtils.lerp(m.grip.z, m.fore.z, 0.5)) ?? { pos: new THREE.Vector3(has ? b.min.x - 0.01 : -0.03, m.muzzle.y - 0.02, m.grip.z - 0.05), w, h, rot: new THREE.Quaternion().setFromAxisAngle(UP, -Math.PI / 2) };
  let hung = hang(m.pistol ? THREE.MathUtils.lerp(m.grip.z, m.muzzle.z, 0.8) : Math.max(front, m.fore.z - 0.1));
  if (firstPerson) {
    let bestC = Infinity;
    /** The plate's corners (a little inside), for the occlusion test. */
    const corners = (c: { pos: THREE.Vector3; rot: THREE.Quaternion }) =>
      [[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]].map(([u, v]) => new THREE.Vector3(u! * w, v! * h, 0).applyQuaternion(c.rot).add(c.pos));
    for (const z of zs) for (const down of [0, 0.006, 0.012, 0.018, 0.024, 0.03]) {
      const c = plate(z, down);
      if (!c) continue;
      const y = ndcY(eye, c.pos);
      const lowEdge = ndcY(eye, c.pos.clone().setY(c.pos.y - h));
      const top = c.pos.clone().setY(c.pos.y + h / 2);
      if (y > NDC_CEIL || lowEdge < NDC_FLOOR || blocked(eye, c.pos, occluders) || corners(c).some((p) => blocked(eye, p, occluders))) continue;
      // Near the target height, high on the face; a little preference for the rear (the magazine
      // well, not the barrel); in the sight picture only when nothing else is visible.
      const score = Math.abs(y - COUNTER_NDC) + Math.abs(z - m.grip.z) * 0.3 + down * 3 + (clearOfSights(top) ? 0 : 5);
      if (score < bestC) {
        bestC = score;
        counter = c;
      }
    }
    let bestK = Infinity;
    // From the underside up the flank (pistols sit low in the view: a charm under the frame would
    // drop into the HUD strip, so it hangs from higher on the frame or slide instead).
    const ups: number[] = [];
    for (let up = 0; up <= Math.max(0, m.sightY - 0.02 - (has ? b.min.y : 0)); up += 0.01) ups.push(up);
    for (const z of zs) for (const up of ups) {
      const k = hang(z, up);
      const y = ndcY(eye, k.centre);
      if (y > NDC_CEIL || ndcY(eye, k.bottom) < NDC_FLOOR) continue;
      const sides = [-0.45, 0.45].map((u) => k.centre.clone().add(new THREE.Vector3(Math.sin(charmYawAt(k.centre) + Math.PI / 2) * u * size, 0, Math.cos(charmYawAt(k.centre) + Math.PI / 2) * u * size)));
      if (blocked(eye, k.centre, occluders) || blocked(eye, k.bottom, occluders) || blocked(eye, k.pivot, occluders, 0.012) || sides.some((p) => blocked(eye, p, occluders))) continue;
      // Keep clear of the counter so they don't overlap.
      const apart = Math.abs(z - counter.pos.z) < w * 0.8 ? 1 : 0;
      const score = Math.abs(y - CHARM_NDC) + apart + up * 2 + (clearOfSights(k.pivot.clone().setY(k.pivot.y - link)) ? 0 : 5);
      if (score < bestK) {
        bestK = score;
        hung = k;
      }
    }
  }
  const charm = hung.pivot;
  const charmYaw = charmYawAt(charm);
  return { counter, charm, charmSize: size, charmLink: link, charmYaw };
}

// ---------------------------------------------------------------------------------------------
// Meshes
// ---------------------------------------------------------------------------------------------

function pixelTexture(m: PixelMap, canvas?: HTMLCanvasElement): THREE.CanvasTexture {
  const c = canvas ?? document.createElement('canvas');
  c.width = m.w;
  c.height = m.h;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, m.w, m.h);
  drawPixelMap(g, m, 0, 0, 1);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A charm hanging from its pivot: `pivot` rotates (swing), the sprite and link hang below it. */
class Charm {
  readonly pivot = new THREE.Group();
  readonly pendulum: Pendulum;
  private tex: THREE.CanvasTexture;
  private mats: THREE.Material[] = [];
  private geos: THREE.BufferGeometry[] = [];

  constructor(
    readonly id: string,
    size: number,
    /** Turn of the sprite about the vertical (radians; 0 faces +z). */
    yaw = -Math.PI / 2,
    link = size * 0.35,
  ) {
    this.pendulum = new Pendulum(link + size * 0.5);
    this.tex = pixelTexture(charmPixels(id));
    const spriteMat = new THREE.MeshBasicMaterial({ map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide, fog: false, color: 0xdddddd });
    const linkMat = new THREE.MeshBasicMaterial({ color: 0x8a8e96, fog: false });
    const quad = new THREE.PlaneGeometry(size, size);
    const rod = new THREE.BoxGeometry(size * 0.06, link, size * 0.06);
    this.mats.push(spriteMat, linkMat);
    this.geos.push(quad, rod);
    const sprite = new THREE.Mesh(quad, spriteMat);
    // Face the viewer (the hip camera, or the gun's left side in third person); the art's ring is at the top.
    sprite.rotation.y = yaw;
    sprite.position.y = -link - size * 0.5 + size * 0.06;
    const linkMesh = new THREE.Mesh(rod, linkMat);
    linkMesh.position.y = -link / 2;
    this.pivot.add(linkMesh, sprite);
  }

  private dir = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private w = new THREE.Vector3();

  /**
   * Swing for this frame. `toWorld` maps the pivot's scene into the game world (identity in the
   * world scene; the camera transform for the viewmodel scene).
   */
  update(dt: number, toWorld: THREE.Matrix4 | null): void {
    const parent = this.pivot.parent;
    if (!parent) return;
    parent.updateWorldMatrix(true, false);
    this.w.copy(this.pivot.position).applyMatrix4(parent.matrixWorld);
    if (toWorld) this.w.applyMatrix4(toWorld);
    this.pendulum.step(dt, this.w, this.dir);
    // Back into the parent's frame: undo toWorld's and the parent's rotations.
    parent.getWorldQuaternion(this.q);
    if (toWorld) this.q.premultiply(new THREE.Quaternion().setFromRotationMatrix(toWorld));
    this.dir.applyQuaternion(this.q.invert()).normalize();
    this.pivot.quaternion.setFromUnitVectors(DOWN, this.dir);
  }

  dispose(): void {
    this.pivot.removeFromParent();
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
    this.tex.dispose();
  }
}

/** The counter plate: an unlit glowing quad redrawn when the count changes. */
class CounterPlate {
  readonly mesh: THREE.Mesh;
  private canvas = document.createElement('canvas');
  private tex: THREE.CanvasTexture;
  private shown = -1;

  constructor(w: number, h: number) {
    this.tex = pixelTexture(counterPixels(0), this.canvas);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.tex, fog: false, toneMapped: false }));
  }

  set(value: number): void {
    if (value === this.shown) return;
    this.shown = value;
    const g = this.canvas.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    drawPixelMap(g, counterPixels(value), 0, 0, 1);
    this.tex.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.tex.dispose();
  }
}

// ---------------------------------------------------------------------------------------------
// The match hook
// ---------------------------------------------------------------------------------------------

/** What's on one gun: rebuilt when the gun object or the wanted charm / counter changes. */
export interface Fitted {
  gun: object;
  key: string;
  charm: Charm | null;
  counter: CounterPlate | null;
}

/** Put a charm and / or the counter plate on a gun (`eye`: the viewer in `root` space). */
export function fitTrinkets(
  root: THREE.Object3D,
  gun: object,
  mount: Pick<GunMount, 'grip' | 'fore' | 'muzzle' | 'sightY' | 'pistol'>,
  parts: readonly THREE.Object3D[],
  charmId: string | null,
  counter: boolean,
  eye?: THREE.Vector3,
  /** What can hide them from `eye` (the whole viewmodel: gun, hands, arms); default the gun's parts. */
  occluders?: readonly THREE.Object3D[],
  /** The aimed camera in `root` space (minus the ADS offset). */
  adsEye?: THREE.Vector3,
): Fitted {
  const at = trinketMounts(mount, gunBoxes(root, parts), eye, occluders ? gunBoxes(root, occluders) : undefined, adsEye ?? null);
  let c: Charm | null = null;
  if (charmId) {
    c = new Charm(charmId, at.charmSize, at.charmYaw, at.charmLink);
    c.pivot.position.copy(at.charm);
    root.add(c.pivot);
  }
  let plate: CounterPlate | null = null;
  if (counter) {
    plate = new CounterPlate(at.counter.w, at.counter.h);
    plate.mesh.position.copy(at.counter.pos);
    plate.mesh.quaternion.copy(at.counter.rot);
    root.add(plate.mesh);
  }
  return { gun, key: `${charmId ?? ''}|${counter ? 1 : 0}`, charm: c, counter: plate };
}

export function unfit(f: Fitted | null | undefined): void {
  f?.charm?.dispose();
  f?.counter?.dispose();
}

/** Everything in the viewmodel that can hide a trinket (not flat quads: the muzzle flash). */
export function viewmodelOccluders(group: THREE.Object3D): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  // Only what's shown: the knife and grenade hands wait hidden in the rig.
  group.traverseVisible((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && !(mesh.geometry instanceof THREE.PlaneGeometry)) out.push(mesh);
  });
  return out;
}

let mine: Fitted | null = null;
const remote = new Map<Soldier, Fitted>();
const toWorld = new THREE.Matrix4();

function frameViewmodel(m: Match, dt: number): void {
  const vm = m.viewmodel.model;
  const mount = vm?.spec.mount;
  const me = m.me;
  const weapon = me?.alive ? me.weapons[m.slot]?.id : undefined;
  if (!vm || !mount || !weapon || !WEAPON_BY_ID.has(weapon)) {
    unfit(mine);
    mine = null;
    return;
  }
  const charmId = featsState.charmOf(m.myId, weapon);
  const kills = featsState.counterOf(weapon);
  const key = `${charmId ?? ''}|${kills !== null ? 1 : 0}`;
  if (!mine || mine.gun !== vm || mine.key !== key) {
    unfit(mine);
    // The hip camera in the gun's frame: the viewmodel camera is the scene origin, the gun root sits at the hip offset.
    mine = fitTrinkets(mount.root, vm, mount, mount.parts, charmId, kills !== null, vm.spec.hip.clone().negate(), viewmodelOccluders(vm.group), vm.spec.ads.clone().negate());
  }
  if (kills !== null) mine.counter?.set(kills);
  if (mine.charm) {
    // Viewmodel scene -> game world: through the world camera (the viewmodel camera sits at the origin).
    const r = m.renderer;
    r.vmCam.updateMatrixWorld();
    toWorld.multiplyMatrices(r.cam.matrixWorld, r.vmCam.matrixWorldInverse);
    mine.charm.update(dt, toWorld);
  }
}

function frameRemotes(m: Match, dt: number): void {
  const seen = new Set<Soldier>();
  for (const v of m.remotes.views.values()) {
    const s = v.soldier;
    const worn = wornGun(s);
    const charmId = worn ? featsState.charmOf(v.id, v.weapon) : null;
    let f = remote.get(s);
    if (!worn || !charmId) {
      if (f) {
        unfit(f);
        remote.delete(s);
      }
      continue;
    }
    seen.add(s);
    if (!f || f.gun !== worn.obj || f.key !== `${charmId}|0`) {
      unfit(f);
      f = fitTrinkets(worn.obj, worn.obj, { ...worn.build }, worn.obj.children.slice(), charmId, false);
      remote.set(s, f);
    }
    f.charm?.update(dt, null);
  }
  for (const [s, f] of remote) {
    if (seen.has(s)) continue;
    unfit(f);
    remote.delete(s);
  }
}

registerMatchHook('progression.trinkets', {
  start() {
    return () => {
      unfit(mine);
      mine = null;
      for (const f of remote.values()) unfit(f);
      remote.clear();
    };
  },
  frame(m, dt) {
    frameViewmodel(m, dt);
    frameRemotes(m, dt);
  },
});
