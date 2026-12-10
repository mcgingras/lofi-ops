/**
 * Procedural low-poly guns (in the prototype viewmodel's style: boxes and 6-sided cylinders with
 * world-scaled photo textures). One builder per model id draws the gun along -z with the receiver
 * centred on the origin, in viewmodel units (the AK prototype's scale); the third-person models
 * reuse the same builders scaled down, so first- and third-person guns match.
 *
 * A build returns where the muzzle is, the iron-sight / optic line height, hand positions and the
 * moving parts (bolt, pump, magazine, slide, barrels, cylinder) for animation.
 */
import * as THREE from 'three';
import { worldUV, type ViewmodelAnimState } from '../../render/models/viewmodels';

export type MatFn = (texture: string, o?: { rep?: number; tint?: number; emissive?: number }) => THREE.Material;

export interface GunParts {
  bolt?: THREE.Object3D;
  pump?: THREE.Object3D;
  mag?: THREE.Object3D;
  slide?: THREE.Object3D;
  barrels?: THREE.Object3D;
  cylinder?: THREE.Object3D;
  /** A second pistol (dual wield). */
  offhand?: THREE.Object3D;
}

export interface GunBuild {
  muzzle: THREE.Vector3;
  /** Height of the sight line (iron sights or optic centre). */
  sightY: number;
  /** ADS distance in front of the eye (negative z). */
  adsZ: number;
  /** Right hand (pistol grip) and left hand (fore-end) positions. */
  grip: THREE.Vector3;
  fore: THREE.Vector3;
  parts: GunParts;
  /** One-handed weapons (pistols). */
  pistol: boolean;
  /** The magazine sits on top (P90): the reload lifts it up instead of dropping it out. */
  magUp?: boolean;
  /** No ADS pose (dual wield, akimbo). */
  noAds?: boolean;
  /** No left hand on the gun (Akimbo: the left hand holds the mirrored second gun). */
  oneHand?: boolean;
  /**
   * The model's own per-frame animation in the first-person viewmodel, after the rig's (the Wave
   * Gun snapping its two pistols together as it aims). Third person and dropped guns never call it.
   */
  animate?(s: ViewmodelAnimState): void;
}

/** Adds meshes to a parent. */
export class Kit {
  readonly M: Record<'metal' | 'wood' | 'poly' | 'olive' | 'tan' | 'steel' | 'lens' | 'red' | 'brass' | 'shell' | 'dot' | 'bead' | 'body' | 'furn', THREE.Material>;
  constructor(
    readonly root: THREE.Object3D,
    /** The material maker (builders with their own textures use it: the wonder weapons). */
    readonly mat: MatFn,
    camo: string | null,
    furniture: 'wood' | 'poly' | 'olive' | 'tan' = 'poly',
  ) {
    const metal = mat('gunmetal', { rep: 0.25 });
    const wood = mat('gunwood', { rep: 0.3 });
    const poly = mat('weapons.poly', { rep: 0.3 });
    const olive = mat('weapons.olive', { rep: 0.3 });
    const tan = mat('weapons.tan', { rep: 0.3 });
    const camoM = camo ? mat(camo, { rep: 0.3 }) : null;
    const furn = camoM ?? { wood, poly, olive, tan }[furniture];
    this.M = {
      metal,
      wood,
      poly,
      olive,
      tan,
      steel: mat('weapons.steel', { rep: 0.2 }),
      lens: mat('weapons.lens', { rep: 0.05 }),
      red: mat('weapons.red', { emissive: 1 }),
      brass: mat('weapons.brass', { rep: 0.1 }),
      shell: mat('weapons.shell', { rep: 0.05 }),
      dot: mat('weapons.dot', { emissive: 0.85 }),
      bead: mat('weapons.bead', { emissive: 0.7 }),
      body: camoM ?? metal,
      furn,
    };
  }

  box(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, parent: THREE.Object3D = this.root): THREE.Mesh {
    const m = new THREE.Mesh(worldUV(new THREE.BoxGeometry(w, h, d), w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }

  /** Cylinder along z (default) centred at x,y,z. */
  cyl(r: number, len: number, mat: THREE.Material, x: number, y: number, z: number, sides = 6, parent: THREE.Object3D = this.root, axis: 'x' | 'y' | 'z' = 'z', r2 = r): THREE.Mesh {
    const g = new THREE.CylinderGeometry(r2, r, len, sides);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    else if (axis === 'x') g.rotateZ(Math.PI / 2);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  /** Open tube along z (a ring of thin slats) so sight pictures can be seen through it. */
  tube(r: number, len: number, mat: THREE.Material, x: number, y: number, z: number, sides = 8, wall = 0.005): void {
    const w = 2 * r * Math.tan(Math.PI / sides) + 0.001;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const m = this.box(w, wall, len, mat, x + Math.sin(a) * r, y + Math.cos(a) * r, z);
      m.rotation.z = -a;
    }
  }

  group(x: number, y: number, z: number, parent: THREE.Object3D = this.root): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }

  // ------------------------------------------------------------------------- common parts

  /** Barrel from z0 forward by len; returns the tip z. */
  barrel(z0: number, len: number, r: number, y: number, mat = this.M.metal, parent?: THREE.Object3D): number {
    this.cyl(r, len, mat, 0, y, z0 - len / 2, 6, parent);
    return z0 - len;
  }

  // ------------------------------------------------------------------------- iron sights
  // One sight picture per weapon family, so a glance down the sights says what is in your hands:
  //   rifles: a round rear aperture close to the eye ringing a winged front post (`ringRear`, `wingedFront`)
  //   SMGs: a wide open U rear around a round hooded front post (`openRear`, `hoodedFront`)
  //   LMGs: a deep, wide V rear over a tall, thick front post (`forkRear`, `tallFront`)
  //   shotguns: no rear sight, a flat rib running out to a fat bright bead with a mid bead under it (`beadRib`)
  //   pistols: a square notch with two ivory dots and a front post with a third (`notchRear`, `dotFront`)
  //   machine pistols: a plain black notch and a red fibre front (`notchRear`, `dotFront`)
  // Every helper puts its aim feature on x = 0 at the sight line `sy`, which the ADS pose places on
  // the screen centre: the front post's top (the bead's centre on shotguns) is the aim point. A
  // `parent` other than the root is a group offset from it without rotation (a pistol slide).

  /** Aim feature of the front sight and centre of the rear one, in root space (tests read them). */
  readonly irons: { front?: THREE.Vector3; rear?: THREE.Vector3 } = {};

  private mark(which: 'front' | 'rear', y: number, z: number, parent: THREE.Object3D) {
    if (this.irons[which]) return; // a second gun (dual wield) repeats the first's sights
    const v = new THREE.Vector3(0, y, z);
    if (parent !== this.root) v.add(parent.position);
    this.irons[which] = v;
  }

  /**
   * Rifle rear aperture at z: a round ring centred on the sight line (open middle `hole`) on a stem
   * down to `base`. Folded flat on the receiver when an optic is fitted.
   */
  ringRear(z: number, sy: number, base: number, folded = false, hole = 0.0105, wall = 0.006, parent: THREE.Object3D = this.root): void {
    const M = this.M;
    this.box(0.03, 0.01, 0.03, M.metal, 0, base + 0.005, z, 0, 0, 0, parent);
    if (folded) {
      this.box(0.024, 0.008, 0.034, M.metal, 0, base + 0.014, z, 0, 0, 0, parent);
      return;
    }
    const r = hole + wall / 2;
    const ring = this.group(0, sy, z, parent);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this.box(2 * r * Math.tan(Math.PI / 12) + 0.001, wall, 0.008, M.metal, Math.sin(a) * r, Math.cos(a) * r, 0, 0, 0, -a, ring);
    }
    const stemTop = sy - hole - wall * 0.5;
    if (stemTop > base) this.box(0.012, stemTop - base, 0.01, M.metal, 0, (stemTop + base) / 2, z, 0, 0, 0, parent);
    // Protective ears either side of the ring.
    for (const s of [-1, 1]) this.box(0.006, sy + 0.004 - base, 0.014, M.metal, s * (hole + wall + 0.006), (sy + 0.004 + base) / 2, z, 0, 0, 0, parent);
    this.mark('rear', sy, z, parent);
  }

  /** Rifle front sight: a slim post (top on the sight line) between two taller protective ears. */
  wingedFront(z: number, sy: number, base: number, parent: THREE.Object3D = this.root): void {
    const M = this.M;
    this.box(0.044, 0.012, 0.02, M.metal, 0, base + 0.006, z, 0, 0, 0, parent);
    this.box(0.008, sy - base, 0.01, M.metal, 0, (sy + base) / 2, z, 0, 0, 0, parent);
    for (const s of [-1, 1]) this.box(0.006, sy + 0.006 - base, 0.012, M.metal, s * 0.02, (sy + 0.006 + base) / 2, z, 0, 0, 0, parent);
    this.mark('front', sy, z, parent);
  }

  /** SMG rear: a wide open U (low floor, two square ears) the hooded front sits inside; folded flat under an optic. */
  openRear(z: number, sy: number, base: number, folded = false, parent: THREE.Object3D = this.root): void {
    const M = this.M;
    if (folded) {
      this.box(0.04, 0.01, 0.02, M.metal, 0, base + 0.005, z, 0, 0, 0, parent);
      return;
    }
    const floor = sy - 0.012;
    this.box(0.05, floor - base, 0.012, M.metal, 0, (floor + base) / 2, z, 0, 0, 0, parent);
    for (const s of [-1, 1]) this.box(0.006, sy - 0.002 - base, 0.012, M.metal, s * 0.022, (sy - 0.002 + base) / 2, z, 0, 0, 0, parent);
    this.mark('rear', sy, z, parent);
  }

  /** SMG front: a post standing in a closed round hood (a ring around the aim point). */
  hoodedFront(z: number, sy: number, base: number, hole = 0.017, parent: THREE.Object3D = this.root): void {
    const M = this.M;
    const wall = 0.005;
    const r = hole + wall / 2;
    const hood = this.group(0, sy, z, parent);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this.box(2 * r * Math.tan(Math.PI / 12) + 0.001, wall, 0.02, M.metal, Math.sin(a) * r, Math.cos(a) * r, 0, 0, 0, -a, hood);
    }
    const low = sy - hole;
    this.box(0.007, sy - low + 0.002, 0.008, M.metal, 0, (sy + low) / 2 - 0.001, z, 0, 0, 0, parent);
    if (low - wall > base) this.box(0.02, low - wall - base, 0.02, M.metal, 0, (low - wall + base) / 2, z, 0, 0, 0, parent);
    this.mark('front', sy, z, parent);
  }

  /** LMG rear: a deep, wide V (two slanted leaves over a block) the tall front post stands in; folded flat under an optic. */
  forkRear(z: number, sy: number, base: number, folded = false, depth = 0.028, parent: THREE.Object3D = this.root): void {
    const M = this.M;
    if (folded) {
      this.box(0.04, 0.01, 0.024, M.metal, 0, base + 0.005, z, 0, 0, 0, parent);
      return;
    }
    const apex = sy - Math.min(depth, sy - base - 0.006); // a receiver close under the line makes it shallower
    const th = 0.62; // leaf angle above horizontal
    const L = 0.036;
    const t = 0.01;
    for (const s of [-1, 1]) {
      // The leaf's inner (upper) edge runs from the apex up and out.
      const dx = s * Math.cos(th);
      const dy = Math.sin(th);
      const nx = -s * Math.sin(th);
      const ny = Math.cos(th);
      this.box(L, t, 0.012, M.metal, dx * (L / 2) - nx * (t / 2), apex + dy * (L / 2) - ny * (t / 2), z, 0, 0, s * th, parent);
    }
    this.box(0.03, apex - 0.004 - base, 0.012, M.metal, 0, (apex - 0.004 + base) / 2, z, 0, 0, 0, parent);
    this.mark('rear', sy, z, parent);
  }

  /** LMG front: a tall, thick, slightly tapered post with a square top on the sight line. */
  tallFront(z: number, sy: number, base: number, parent: THREE.Object3D = this.root): void {
    const M = this.M;
    const h = sy - base;
    this.box(0.04, 0.014, 0.03, M.metal, 0, base + 0.007, z, 0, 0, 0, parent);
    this.box(0.02, h * 0.55, 0.014, M.metal, 0, base + h * 0.275, z, 0, 0, 0, parent);
    this.box(0.015, h * 0.45, 0.012, M.metal, 0, sy - h * 0.225, z, 0, 0, 0, parent);
    this.mark('front', sy, z, parent);
  }

  /**
   * Shotgun bead: a flat rib from `zRib` out to `zFront`, a fat bright bead centred on the sight line
   * at the front, and a small mid bead stacked just under it (the two read as a figure 8 when the
   * gun is straight). `eye` is the eye's z in this frame (-adsZ), to stack the beads.
   */
  beadRib(zFront: number, zRib: number, sy: number, eye: number, parent: THREE.Object3D = this.root, rf = 0.0105): void {
    const M = this.M;
    const ribY = sy - rf - 0.003;
    const len = zRib - zFront;
    this.box(0.014, 0.004, len, M.metal, 0, ribY, (zFront + zRib) / 2, 0, 0, 0, parent);
    this.box(0.004, 0.0045, len, M.poly, 0, ribY + 0.0003, (zFront + zRib) / 2, 0, 0, 0, parent); // groove
    for (let z = zRib - 0.05; z > zFront + 0.03; z -= 0.06) this.box(0.008, 0.008, 0.012, M.metal, 0, ribY - 0.006, z, 0, 0, 0, parent); // vent posts
    this.cyl(rf, 0.01, M.bead, 0, sy, zFront, 8, parent);
    this.cyl(0.003, rf - 0.001, M.metal, 0, sy - rf * 0.5, zFront, 6, parent, 'y'); // stalk
    const zMid = (zFront + zRib) / 2;
    const rm = 0.0045;
    const df = eye - zFront;
    const dm = eye - zMid;
    this.cyl(rm, 0.006, M.bead, 0, sy - (rf * dm) / df - rm, zMid, 6, parent);
    this.mark('front', sy, zFront, parent);
  }

  /**
   * Pistol / machine pistol rear: a blade with a square notch whose floor sits `depth` under the
   * sight line (the top of the blade is level with the front post's top). `dots` adds two ivory dots
   * either side of the notch.
   */
  notchRear(z: number, sy: number, base: number, dots: boolean, parent: THREE.Object3D = this.root, notch = 0.011, depth = 0.008): void {
    const M = this.M;
    const w = 0.036;
    const floor = sy - depth;
    this.box(w, floor - base, 0.01, M.metal, 0, (floor + base) / 2, z, 0, 0, 0, parent);
    const side = (w - notch) / 2;
    for (const s of [-1, 1]) {
      const x = s * (notch / 2 + side / 2);
      this.box(side, depth, 0.01, M.metal, x, sy - depth / 2, z, 0, 0, 0, parent);
      if (dots) this.box(0.0045, 0.0045, 0.002, M.dot, s * (notch / 2 + 0.0045), sy - depth * 0.5, z + 0.0055, 0, 0, 0, parent);
    }
    this.mark('rear', sy, z, parent);
  }

  /** Plain front post and rear block (the China Lake's sights). */
  frontPost(z: number, y: number, h = 0.05): void {
    this.box(0.012, h, 0.012, this.M.metal, 0, y - h / 2, z);
    this.box(0.03, 0.012, 0.03, this.M.metal, 0, y - h, z);
  }

  rearSight(z: number, y: number): void {
    this.box(0.035, 0.022, 0.02, this.M.metal, 0, y - 0.011, z);
  }

  /** Pistol front post (top on the sight line) with a dot on its rear face: ivory, red fibre, or none. */
  dotFront(z: number, sy: number, base: number, dot: 'ivory' | 'fibre' | null, parent: THREE.Object3D = this.root): void {
    const M = this.M;
    this.box(0.006, sy - base, 0.01, M.metal, 0, (sy + base) / 2, z, 0, 0, 0, parent);
    if (dot === 'ivory') this.box(0.0042, 0.0042, 0.002, M.dot, 0, sy - 0.0034, z + 0.0055, 0, 0, 0, parent);
    if (dot === 'fibre') this.box(0.0042, 0.006, 0.012, M.red, 0, sy - 0.0034, z, 0, 0, 0, parent);
    this.mark('front', sy, z, parent);
  }

  /** Pistol grip under the receiver (z = its top centre). */
  pistolGrip(z: number, y: number, mat = this.M.furn, tilt = -0.32): void {
    this.box(0.045, 0.13, 0.06, mat, 0, y - 0.065, z + 0.02, tilt);
    this.box(0.012, 0.02, 0.07, this.M.metal, 0, y - 0.01, z - 0.06); // trigger guard
  }

  /** A curved (AK-style) magazine hanging from (z, y); `len` total. */
  curvedMag(parent: THREE.Object3D, len: number, w = 0.045, d = 0.075, mat = this.M.metal): void {
    const a = len * 0.5;
    this.box(w, a, d, mat, 0, -a / 2, 0, 0.18, 0, 0, parent);
    this.box(w, a, d, mat, 0, -a * 1.35, -a * 0.22, 0.48, 0, 0, parent);
  }

  straightMag(parent: THREE.Object3D, len: number, w = 0.04, d = 0.07, mat = this.M.metal, tilt = 0.08): void {
    this.box(w, len, d, mat, 0, -len / 2, 0, tilt, 0, 0, parent);
    this.box(w + 0.006, 0.014, d + 0.008, this.M.poly, 0, -len, len * tilt * 0.5, tilt, 0, 0, parent);
  }

  /** Magazine group at the mag well, built by `fill`; handles extended / dual mag attachments. */
  magazine(z: number, y: number, atts: readonly string[], fill: (g: THREE.Object3D, lenMul: number) => void): THREE.Group {
    const g = this.group(0, y, z);
    const lenMul = atts.includes('extmag') ? 1.45 : 1;
    fill(g, lenMul);
    if (atts.includes('dualmag')) {
      const g2 = this.group(0.05, 0, 0.01, g);
      fill(g2, 1);
      this.box(0.1, 0.03, 0.085, this.M.tan, 0.025, -0.07, 0.02, 0.15, 0, 0, g); // tape
    }
    return g;
  }

  /** Fixed stock from z0 rearward. */
  stock(z0: number, len: number, y: number, h = 0.1, mat = this.M.furn, drop = 0.02): void {
    this.box(0.055, h * 0.7, len * 0.5, mat, 0, y - drop * 0.4, z0 + len * 0.25);
    this.box(0.06, h, len * 0.5, mat, 0, y - drop - h * 0.1, z0 + len * 0.75);
    this.box(0.064, h * 1.05, 0.02, this.M.poly, 0, y - drop - h * 0.1, z0 + len);
  }

  /** Skeleton / folding frame stock (two rods and a butt plate). */
  skeletonStock(z0: number, len: number, y: number, mat = this.M.metal): void {
    this.box(0.012, 0.012, len, mat, 0, y + 0.01, z0 + len / 2);
    this.box(0.012, 0.012, len, mat, 0, y - 0.06, z0 + len / 2, -0.12);
    this.box(0.05, 0.11, 0.02, mat, 0, y - 0.03, z0 + len);
  }

  /** Carry handle with the rear aperture on top (M16/FAMAS). Returns the sight line height. */
  carryHandle(z0: number, z1: number, y: number, h = 0.055, mat = this.M.poly): number {
    this.box(0.018, h, 0.025, mat, 0, y + h / 2, z0);
    this.box(0.018, h, 0.025, mat, 0, y + h / 2, z1);
    this.box(0.022, 0.016, Math.abs(z1 - z0) + 0.03, mat, 0, y + h, (z0 + z1) / 2);
    // The rifle rear aperture on top of the handle's back end.
    const sy = y + h + 0.026;
    this.ringRear(Math.max(z0, z1) - 0.01, sy, y + h + 0.008);
    return sy;
  }

  /** A rail strip on top. */
  rail(z0: number, z1: number, y: number): void {
    this.box(0.03, 0.012, Math.abs(z1 - z0), this.M.metal, 0, y + 0.006, (z0 + z1) / 2);
    for (let z = Math.min(z0, z1) + 0.01; z < Math.max(z0, z1); z += 0.025) this.box(0.034, 0.006, 0.008, this.M.poly, 0, y + 0.013, z);
  }

  /** Built-in or attached rifle scope; returns the scope's axis height. */
  scope(zc: number, y: number, len = 0.3, r = 0.03, big = false): number {
    const cy = y + r + 0.03;
    this.cyl(r, len, this.M.poly, 0, cy, zc, 8);
    this.cyl(r * 1.35, 0.08, this.M.poly, 0, cy, zc - len / 2 - 0.02, 8, this.root, 'z', r * 1.5);
    this.cyl(r * 1.2, 0.06, this.M.poly, 0, cy, zc + len / 2 + 0.01, 8);
    this.cyl(r * 1.2, 0.005, this.M.lens, 0, cy, zc - len / 2 - 0.062, 8);
    this.cyl(0.012, 0.04, this.M.poly, 0, cy + r + 0.012, zc, 6, this.root, 'y'); // turret
    if (big) this.cyl(0.012, 0.05, this.M.poly, r + 0.02, cy, zc, 6, this.root, 'x');
    this.box(0.02, 0.03, 0.03, this.M.metal, 0, y + 0.015, zc - len * 0.3);
    this.box(0.02, 0.03, 0.03, this.M.metal, 0, y + 0.015, zc + len * 0.3);
    return cy;
  }

  /**
   * Optic attachments on a mount at height `y` around `z`. Returns the new sight line and ADS
   * distance, or null when no optic is fitted.
   */
  optic(atts: readonly string[], z: number, y: number): { sightY: number; adsZ: number } | null {
    const M = this.M;
    if (atts.includes('reddot')) {
      this.box(0.03, 0.02, 0.06, M.metal, 0, y + 0.01, z);
      const cy = y + 0.045;
      this.box(0.02, 0.025, 0.04, M.metal, 0, y + 0.02, z);
      this.tube(0.024, 0.085, M.poly, 0, cy, z - 0.01, 8, 0.006);
      this.box(0.007, 0.007, 0.002, M.red, 0, cy, z - 0.05);
      return { sightY: cy, adsZ: -0.44 };
    }
    if (atts.includes('reflex')) {
      this.box(0.04, 0.012, 0.06, M.metal, 0, y + 0.006, z);
      const cy = y + 0.04;
      // Thin square frame with a ring reticle on the glass.
      this.box(0.05, 0.006, 0.008, M.poly, 0, cy + 0.025, z - 0.02);
      this.box(0.006, 0.05, 0.008, M.poly, -0.025, cy, z - 0.02);
      this.box(0.006, 0.05, 0.008, M.poly, 0.025, cy, z - 0.02);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.008, 0.011, 10), M.red);
      ring.position.set(0, cy, z - 0.024);
      ring.rotation.y = Math.PI;
      this.root.add(ring);
      this.box(0.004, 0.004, 0.002, M.red, 0, cy, z - 0.024);
      return { sightY: cy, adsZ: -0.42 };
    }
    if (atts.includes('acog')) {
      this.box(0.03, 0.02, 0.08, M.metal, 0, y + 0.01, z);
      const cy = y + 0.05;
      this.box(0.04, 0.02, 0.1, M.tan, 0, y + 0.025, z);
      this.tube(0.026, 0.16, M.tan, 0, cy, z, 8, 0.008);
      this.tube(0.031, 0.03, M.tan, 0, cy, z - 0.09, 8, 0.008);
      this.box(0.012, 0.014, 0.03, M.tan, 0, cy + 0.032, z);
      // Chevron reticle with a post below it.
      this.box(0.006, 0.0018, 0.002, M.red, -0.0022, cy - 0.0016, z - 0.07, 0, 0, 0.7);
      this.box(0.006, 0.0018, 0.002, M.red, 0.0022, cy - 0.0016, z - 0.07, 0, 0, -0.7);
      this.box(0.0012, 0.014, 0.002, M.poly, 0, cy - 0.011, z - 0.07);
      return { sightY: cy, adsZ: -0.36 };
    }
    return null;
  }

  /** Suppressor on the muzzle; returns the new tip z. */
  suppressor(tip: number, y: number, r = 0.024, len = 0.22): number {
    this.cyl(r, len, this.M.poly, 0, y, tip - len / 2 + 0.02, 8);
    this.cyl(r * 0.6, 0.006, this.M.metal, 0, y, tip - len + 0.018, 8);
    return tip - len + 0.02;
  }

  /** Vertical foregrip under the handguard. */
  foregrip(z: number, y: number): void {
    this.box(0.035, 0.11, 0.04, this.M.poly, 0, y - 0.055, z, 0.12);
  }

  /** M203-style launcher under the handguard (z = its rear). */
  launcher(z: number, y: number): void {
    this.cyl(0.03, 0.28, this.M.metal, 0, y - 0.03, z - 0.14, 8);
    this.cyl(0.022, 0.004, this.M.poly, 0, y - 0.03, z - 0.282, 8);
    this.box(0.03, 0.03, 0.06, this.M.metal, 0, y - 0.065, z - 0.02);
    this.box(0.012, 0.03, 0.05, this.M.metal, 0, y - 0.075, z + 0.04); // trigger
    this.box(0.004, 0.04, 0.03, this.M.metal, 0.028, y + 0.03, z - 0.06); // ladder sight
  }
}

// -------------------------------------------------------------------------------------------
// Gun builders. Each draws into kit.root and returns the build info.
// -------------------------------------------------------------------------------------------

export type GunBuilder = (k: Kit, atts: readonly string[]) => GunBuild;
export const FURNITURE: Record<string, 'wood' | 'poly' | 'olive' | 'tan'> = {
  ak47: 'wood',
  ak74u: 'wood',
  rpk: 'wood',
  dragunov: 'wood',
  olympia: 'wood',
  stakeout: 'wood',
  python: 'wood',
  skorpion: 'wood',
  m1911: 'wood',
  l96a1: 'olive',
  aug: 'olive',
  acr: 'tan',
  // Early-CoD LMGs and pistols (the rest are black polymer: 'poly').
  rpd: 'wood',
  makarov: 'wood',
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A sight-line optic is fitted (the iron rear sight folds down under it). */
const hasOptic = (atts: readonly string[]) => atts.includes('reddot') || atts.includes('reflex') || atts.includes('acog');

/** Rifle tail: optics + muzzle + underbarrel attachments shared by long guns. */
function longGunAttachments(k: Kit, atts: readonly string[], o: { mountZ: number; mountY: number; tip: number; boreY: number; guardZ: number; guardY: number; sightY: number; adsZ: number }): { sightY: number; adsZ: number; tip: number } {
  let { sightY, adsZ, tip } = o;
  const opt = k.optic(atts, o.mountZ, o.mountY);
  if (opt) ({ sightY, adsZ } = opt);
  if (atts.includes('suppressor')) tip = k.suppressor(tip, o.boreY);
  if (atts.includes('grip')) k.foregrip(o.guardZ, o.guardY);
  if (atts.includes('gl')) k.launcher(o.guardZ + 0.12, o.guardY);
  return { sightY, adsZ, tip };
}

export const GUNS: Record<string, GunBuilder> = {
  // The prototype AK (wood furniture), with attachments and a moving magazine.
  ak47(k, atts) {
    const { M } = k;
    k.box(0.07, 0.09, 0.38, M.body, 0, 0, 0);
    k.box(0.06, 0.02, 0.3, M.metal, 0, 0.055, -0.02);
    k.box(0.078, 0.078, 0.28, M.furn, 0, -0.005, -0.32);
    k.box(0.05, 0.03, 0.2, M.metal, 0, 0.045, -0.32); // gas tube
    const tip = k.barrel(-0.43, 0.34, 0.013, 0.012);
    k.cyl(0.018, 0.04, M.metal, 0, 0.012, tip + 0.02);
    k.wingedFront(-0.66, 0.088, 0.03);
    k.ringRear(0.12, 0.088, 0.065, hasOptic(atts));
    const mag = k.magazine(-0.08, -0.045, atts, (g, l) => k.curvedMag(g, 0.2 * l, 0.05, 0.085));
    k.pistolGrip(0.11, -0.045);
    k.stock(0.19, 0.27, -0.02, 0.11, M.furn, 0.03);
    const r = longGunAttachments(k, atts, { mountZ: -0.06, mountY: 0.065, tip: tip, boreY: 0.012, guardZ: -0.36, guardY: -0.045, sightY: 0.088, adsZ: -0.46 });
    return { muzzle: V(0, 0.012, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.1, 0.11), fore: V(-0.012, -0.05, -0.32), parts: { mag }, pistol: false };
  },

  m16(k, atts) {
    const { M } = k;
    k.box(0.065, 0.085, 0.34, M.body, 0, 0, 0);
    k.box(0.06, 0.035, 0.1, M.body, 0, -0.06, -0.08); // mag well
    // Round, ribbed handguard.
    k.cyl(0.04, 0.3, M.furn, 0, 0.0, -0.32, 6);
    k.cyl(0.044, 0.02, M.metal, 0, 0.0, -0.18, 6);
    const tip = k.barrel(-0.47, 0.3, 0.012, 0.0);
    k.cyl(0.016, 0.05, M.metal, 0, 0, tip + 0.02); // flash hider
    // Triangle front sight tower.
    k.box(0.012, 0.09, 0.02, M.metal, 0, 0.045, -0.56, 0.2);
    const sightY = k.carryHandle(-0.12, 0.12, 0.042);
    k.wingedFront(-0.565, sightY, 0.08);
    const mag = k.magazine(-0.08, -0.075, atts, (g, l) => k.straightMag(g, 0.17 * l, 0.042, 0.07, M.metal, 0.12));
    k.pistolGrip(0.12, -0.04, M.poly);
    k.stock(0.17, 0.3, -0.005, 0.1, M.furn, 0.035);
    const r = longGunAttachments(k, atts, { mountZ: 0, mountY: sightY - 0.01, tip, boreY: 0, guardZ: -0.34, guardY: -0.04, sightY, adsZ: -0.46 });
    return { muzzle: V(0, 0, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.1, 0.13), fore: V(-0.012, -0.045, -0.3), parts: { mag }, pistol: false };
  },

  commando(k, atts) {
    const { M } = k;
    k.box(0.065, 0.085, 0.34, M.body, 0, 0, 0);
    k.box(0.06, 0.035, 0.1, M.body, 0, -0.06, -0.08);
    k.cyl(0.04, 0.18, M.furn, 0, 0, -0.26, 6);
    const tip0 = k.barrel(-0.35, 0.1, 0.012, 0);
    k.cyl(0.022, 0.12, M.metal, 0, 0, tip0 - 0.05, 6); // moderator
    const tip = tip0 - 0.11;
    k.box(0.012, 0.09, 0.02, M.metal, 0, 0.045, -0.37, 0.2);
    const sightY = k.carryHandle(-0.12, 0.12, 0.042);
    k.wingedFront(-0.375, sightY, 0.08);
    const mag = k.magazine(-0.08, -0.075, atts, (g, l) => k.straightMag(g, 0.17 * l, 0.042, 0.07, M.metal, 0.12));
    k.pistolGrip(0.12, -0.04, M.poly);
    // Collapsible stock: buffer tube + short butt.
    k.cyl(0.02, 0.2, M.metal, 0, 0.0, 0.27, 6);
    k.box(0.05, 0.1, 0.09, M.poly, 0, -0.025, 0.34);
    const r = longGunAttachments(k, atts, { mountZ: 0, mountY: sightY - 0.01, tip, boreY: 0, guardZ: -0.26, guardY: -0.04, sightY, adsZ: -0.44 });
    return { muzzle: V(0, 0, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.1, 0.13), fore: V(-0.012, -0.045, -0.24), parts: { mag }, pistol: false };
  },

  famas(k, atts) {
    const { M } = k;
    // Bullpup: long receiver, grip forward, magazine behind the grip, full-length carry handle.
    k.box(0.07, 0.1, 0.62, M.body, 0, -0.005, 0.06);
    k.box(0.074, 0.06, 0.2, M.furn, 0, -0.03, -0.32);
    k.box(0.06, 0.11, 0.06, M.poly, 0, -0.02, 0.4); // butt
    const tip = k.barrel(-0.42, 0.2, 0.012, 0.0);
    k.cyl(0.016, 0.05, M.metal, 0, 0, tip + 0.02);
    // Handle from front post to rear.
    k.box(0.02, 0.07, 0.025, M.poly, 0, 0.08, -0.36);
    k.box(0.02, 0.07, 0.025, M.poly, 0, 0.08, 0.1);
    k.box(0.024, 0.02, 0.5, M.poly, 0, 0.12, -0.12);
    k.ringRear(0.08, 0.152, 0.13);
    k.wingedFront(-0.36, 0.152, 0.13);
    const mag = k.magazine(0.18, -0.055, atts, (g, l) => k.straightMag(g, 0.16 * l, 0.04, 0.07, M.metal, 0.15));
    k.pistolGrip(-0.06, -0.055, M.poly);
    // Folded bipod legs under the handguard.
    k.box(0.008, 0.008, 0.22, M.metal, 0.02, -0.065, -0.3);
    k.box(0.008, 0.008, 0.22, M.metal, -0.02, -0.065, -0.3);
    const r = longGunAttachments(k, atts, { mountZ: -0.1, mountY: 0.13, tip, boreY: 0, guardZ: -0.3, guardY: -0.06, sightY: 0.152, adsZ: -0.48 });
    return { muzzle: V(0, 0, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.12, -0.05), fore: V(-0.012, -0.07, -0.33), parts: { mag }, pistol: false };
  },

  galil(k, atts) {
    const { M } = k;
    k.box(0.07, 0.09, 0.4, M.body, 0, 0, 0);
    k.box(0.06, 0.02, 0.3, M.metal, 0, 0.055, -0.02);
    k.box(0.08, 0.075, 0.22, M.furn, 0, -0.005, -0.31);
    const tip = k.barrel(-0.42, 0.3, 0.013, 0.012);
    k.cyl(0.018, 0.06, M.metal, 0, 0.012, tip + 0.03, 6);
    k.wingedFront(-0.62, 0.095, 0.025);
    k.ringRear(0.12, 0.095, 0.065, hasOptic(atts));
    const mag = k.magazine(-0.08, -0.045, atts, (g, l) => k.curvedMag(g, 0.22 * l, 0.05, 0.085, M.metal));
    k.pistolGrip(0.11, -0.045, M.poly);
    k.skeletonStock(0.2, 0.3, -0.01, M.metal);
    // Carry handle on the left (Galil).
    k.box(0.01, 0.015, 0.08, M.metal, -0.04, 0.04, -0.2);
    const r = longGunAttachments(k, atts, { mountZ: -0.04, mountY: 0.066, tip, boreY: 0.012, guardZ: -0.33, guardY: -0.045, sightY: 0.095, adsZ: -0.46 });
    return { muzzle: V(0, 0.012, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.1, 0.11), fore: V(-0.012, -0.05, -0.31), parts: { mag }, pistol: false };
  },

  aug(k, atts) {
    const { M } = k;
    // Bullpup with green furniture, swept body, forward folding grip, rail on top.
    k.box(0.08, 0.11, 0.5, M.furn, 0, -0.01, 0.1);
    k.box(0.06, 0.07, 0.16, M.furn, 0, 0.0, -0.22);
    k.box(0.07, 0.06, 0.14, M.furn, 0, -0.04, 0.0, 0.35); // trigger guard sweep
    const tip = k.barrel(-0.3, 0.3, 0.013, 0.01);
    k.cyl(0.017, 0.06, M.metal, 0, 0.01, tip + 0.03);
    k.rail(-0.2, 0.1, 0.045);
    k.ringRear(0.08, 0.09, 0.058, hasOptic(atts));
    k.wingedFront(-0.22, 0.09, 0.058);
    const mag = k.magazine(0.18, -0.065, atts, (g, l) => k.straightMag(g, 0.15 * l, 0.04, 0.07, M.poly, 0.15));
    k.box(0.04, 0.11, 0.05, M.furn, 0, -0.11, -0.03, -0.25); // pistol grip
    if (!atts.includes('gl') && !atts.includes('grip')) k.box(0.035, 0.1, 0.035, M.furn, 0, -0.09, -0.23, 0.1); // folding foregrip
    const r = longGunAttachments(k, atts, { mountZ: -0.05, mountY: 0.058, tip, boreY: 0.01, guardZ: -0.23, guardY: -0.04, sightY: 0.09, adsZ: -0.48 });
    return { muzzle: V(0, 0.01, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.13, -0.02), fore: V(-0.012, -0.12, -0.23), parts: { mag }, pistol: false };
  },

  // MW2's M16A4: flat-top upper with a full-length rail and a flip-up rear sight (no carry handle),
  // square quad-rail handguard, A2 front sight tower, long fixed A2 stock.
  m16a4(k, atts) {
    const { M } = k;
    k.box(0.064, 0.05, 0.34, M.body, 0, 0.0175, 0); // upper
    k.box(0.058, 0.045, 0.28, M.body, 0, -0.03, 0.02); // lower
    k.box(0.06, 0.035, 0.1, M.body, 0, -0.06, -0.08); // mag well
    k.cyl(0.01, 0.03, M.metal, 0.034, 0.025, 0.1, 6); // forward assist
    k.box(0.004, 0.022, 0.07, M.metal, 0.033, 0.012, 0.0); // ejection port cover
    k.rail(-0.17, 0.16, 0.0425);
    // Quad rail: square handguard with rails top, bottom and sides.
    k.box(0.07, 0.07, 0.3, M.furn, 0, 0.0, -0.32);
    k.rail(-0.47, -0.17, 0.035);
    for (const s of [-1, 1]) {
      k.box(0.008, 0.026, 0.29, M.metal, s * 0.038, 0.0, -0.32);
      for (let z = -0.46; z < -0.18; z += 0.03) k.box(0.01, 0.03, 0.008, M.poly, s * 0.04, 0.0, z);
    }
    k.box(0.026, 0.008, 0.29, M.metal, 0, -0.038, -0.32);
    const tip = k.barrel(-0.47, 0.32, 0.012, 0.0);
    k.cyl(0.016, 0.05, M.metal, 0, 0, tip + 0.02); // A2 flash hider
    // A2 front sight tower over the gas block.
    k.box(0.03, 0.03, 0.03, M.metal, 0, 0.0, -0.56);
    k.box(0.012, 0.075, 0.02, M.metal, 0, 0.045, -0.56, 0.2);
    k.wingedFront(-0.565, 0.093, 0.072);
    const opt = k.optic(atts, -0.02, 0.058);
    // Flip-up rear aperture on the back of the rail: up for irons, folded under an optic.
    let sightY = 0.093;
    let adsZ = -0.46;
    if (opt) ({ sightY, adsZ } = opt);
    k.ringRear(0.12, 0.093, 0.056, !!opt);
    const mag = k.magazine(-0.08, -0.075, atts, (g, l) => k.straightMag(g, 0.17 * l, 0.042, 0.07, M.metal, 0.12));
    k.pistolGrip(0.12, -0.05, M.poly);
    k.stock(0.17, 0.34, -0.005, 0.1, M.furn, 0.035);
    k.box(0.05, 0.03, 0.04, M.metal, 0, -0.06, 0.5); // sling swivel / trapdoor plate
    let t = tip;
    if (atts.includes('suppressor')) t = k.suppressor(tip, 0);
    if (atts.includes('gl')) k.launcher(-0.22, -0.04);
    return { muzzle: V(0, 0, t), sightY, adsZ, grip: V(0.005, -0.11, 0.13), fore: V(-0.012, -0.05, -0.3), parts: { mag }, pistol: false };
  },

  // MW2's ACR (Masada): angular two-piece receiver, full-length top rail, faceted polymer handguard
  // with a forward charging handle, flip-up sights, angular folding stock, polymer magazine.
  acr(k, atts) {
    const { M } = k;
    k.box(0.066, 0.06, 0.36, M.body, 0, 0.015, -0.02); // upper
    // Upper's chamfered top edges.
    for (const s of [-1, 1]) k.box(0.02, 0.02, 0.36, M.body, s * 0.03, 0.04, -0.02, 0, 0, s * 0.785);
    k.box(0.06, 0.045, 0.24, M.furn, 0, -0.035, 0.03); // polymer lower
    k.box(0.068, 0.06, 0.1, M.furn, 0, -0.065, -0.08, -0.12); // flared mag well
    k.rail(-0.47, 0.16, 0.045);
    // Faceted handguard: a box with its lower corners cut by two angled slabs, vent slots on the side.
    k.box(0.074, 0.06, 0.28, M.furn, 0, 0.015, -0.34);
    for (const s of [-1, 1]) {
      k.box(0.035, 0.035, 0.28, M.furn, s * 0.022, -0.014, -0.34, 0, 0, s * 0.785);
      for (let i = 0; i < 3; i++) k.box(0.004, 0.012, 0.04, M.poly, s * 0.038, 0.012, -0.26 - i * 0.07);
    }
    k.box(0.03, 0.012, 0.03, M.metal, -0.048, 0.03, -0.17); // forward charging handle
    const tip0 = k.barrel(-0.48, 0.2, 0.012, 0.01);
    k.cyl(0.017, 0.055, M.metal, 0, 0.01, tip0 - 0.0275, 6); // birdcage
    const tip = tip0 - 0.055;
    const opt = k.optic(atts, -0.03, 0.061);
    let sightY = 0.093;
    let adsZ = -0.45;
    // Flip-up front sight on the end of the rail and a rear aperture (folded under an optic).
    if (opt) {
      ({ sightY, adsZ } = opt);
      k.box(0.03, 0.012, 0.03, M.metal, 0, 0.064, -0.45); // front folded
    } else k.wingedFront(-0.45, 0.093, 0.058);
    k.ringRear(0.125, 0.093, 0.058, !!opt);
    const mag = k.magazine(-0.08, -0.09, atts, (g, l) => k.straightMag(g, 0.16 * l, 0.044, 0.072, M.poly, 0.13));
    k.box(0.044, 0.12, 0.055, M.poly, 0, -0.105, 0.11, -0.3); // grip
    k.box(0.012, 0.02, 0.07, M.metal, 0, -0.06, 0.04); // trigger guard
    // Angular folding stock: hinge block, slanted comb and a tall butt.
    k.box(0.05, 0.06, 0.06, M.furn, 0, 0.0, 0.19);
    k.box(0.05, 0.035, 0.2, M.furn, 0, 0.015, 0.3, -0.06);
    k.box(0.05, 0.03, 0.22, M.furn, 0, -0.06, 0.3, 0.22);
    k.box(0.058, 0.14, 0.05, M.furn, 0, -0.03, 0.42);
    k.box(0.062, 0.145, 0.016, M.poly, 0, -0.03, 0.452);
    let t = tip;
    if (atts.includes('suppressor')) t = k.suppressor(tip, 0.01);
    if (atts.includes('gl')) k.launcher(-0.24, -0.02);
    return { muzzle: V(0, 0.01, t), sightY, adsZ, grip: V(0.005, -0.12, 0.12), fore: V(-0.012, -0.05, -0.33), parts: { mag }, pistol: false };
  },

  mp5k(k, atts) {
    const { M } = k;
    k.box(0.06, 0.08, 0.3, M.body, 0, 0, 0);
    k.box(0.064, 0.05, 0.12, M.poly, 0, -0.02, -0.18);
    const tip = k.barrel(-0.24, 0.06, 0.012, 0.0);
    k.hoodedFront(-0.2, 0.08, 0.04);
    k.openRear(0.12, 0.08, 0.04, hasOptic(atts));
    if (!atts.includes('grip')) k.box(0.035, 0.11, 0.04, M.poly, 0, -0.1, -0.18, 0.15); // vertical grip
    const mag = k.magazine(-0.06, -0.04, atts, (g, l) => k.curvedMag(g, 0.16 * l, 0.036, 0.06, M.metal));
    k.pistolGrip(0.08, -0.04, M.poly);
    k.box(0.05, 0.06, 0.03, M.poly, 0, -0.0, 0.16); // end cap
    const r = longGunAttachments(k, atts, { mountZ: 0, mountY: 0.05, tip, boreY: 0, guardZ: -0.18, guardY: -0.045, sightY: 0.08, adsZ: -0.4 });
    return { muzzle: V(0, 0, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.1, 0.09), fore: V(-0.012, -0.12, -0.18), parts: { mag }, pistol: false };
  },

  ak74u(k, atts) {
    const { M } = k;
    k.box(0.068, 0.088, 0.34, M.body, 0, 0, 0);
    k.box(0.06, 0.03, 0.26, M.metal, 0, 0.055, -0.01); // hinged top cover
    k.box(0.076, 0.074, 0.14, M.furn, 0, -0.005, -0.24);
    const tip0 = k.barrel(-0.31, 0.06, 0.013, 0.012);
    k.cyl(0.025, 0.08, M.metal, 0, 0.012, tip0 - 0.04, 6); // booster
    const tip = tip0 - 0.08;
    k.hoodedFront(-0.3, 0.088, 0.025);
    k.openRear(0.12, 0.088, 0.065, hasOptic(atts));
    const mag = k.magazine(-0.07, -0.044, atts, (g, l) => k.curvedMag(g, 0.18 * l, 0.048, 0.08, M.wood));
    k.pistolGrip(0.1, -0.044, M.furn);
    k.skeletonStock(0.17, 0.26, -0.01, M.metal);
    const r = longGunAttachments(k, atts, { mountZ: -0.04, mountY: 0.07, tip, boreY: 0.012, guardZ: -0.24, guardY: -0.045, sightY: 0.088, adsZ: -0.42 });
    return { muzzle: V(0, 0.012, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.1, 0.1), fore: V(-0.012, -0.05, -0.24), parts: { mag }, pistol: false };
  },

  mpl(k, atts) {
    const { M } = k;
    k.box(0.06, 0.07, 0.34, M.body, 0, 0, 0);
    k.cyl(0.03, 0.12, M.metal, 0, 0.0, -0.22, 8); // barrel shroud
    for (let i = 0; i < 4; i++) k.box(0.062, 0.006, 0.01, M.poly, 0, 0.0, -0.18 - i * 0.025);
    const tip = k.barrel(-0.28, 0.06, 0.011, 0.0);
    k.hoodedFront(-0.15, 0.078, 0.035);
    k.openRear(0.14, 0.078, 0.035, hasOptic(atts));
    const mag = k.magazine(-0.07, -0.035, atts, (g, l) => k.straightMag(g, 0.18 * l, 0.034, 0.05, M.metal, 0.02));
    k.pistolGrip(0.1, -0.035, M.poly);
    // Wire stock.
    k.box(0.01, 0.01, 0.28, M.metal, 0.025, 0.0, 0.31);
    k.box(0.01, 0.01, 0.28, M.metal, -0.025, -0.02, 0.31);
    k.box(0.06, 0.09, 0.012, M.metal, 0, -0.02, 0.45);
    const r = longGunAttachments(k, atts, { mountZ: 0, mountY: 0.04, tip, boreY: 0, guardZ: -0.2, guardY: -0.04, sightY: 0.078, adsZ: -0.42 });
    return { muzzle: V(0, 0, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.09, 0.11), fore: V(-0.012, -0.075, -0.07), parts: { mag }, pistol: false };
  },

  // ---- Iconic SMGs. Each reads at a glance from its signature part: the MP5's cocking tube and
  // slim tapered handguard with a fixed stock, the UMP45's boxy polymer slab and straight mag, the
  // Vector's slanted lower with the mag well far forward, the P90's bullpup blob with the magazine
  // lying on top, the Spectre's perforated jacket and fat four-row casket mag, the Uzi's magazine
  // up through the pistol grip.

  // CoD4 MP5: stamped receiver, HK cocking tube over the barrel with its handle on the left, slim
  // tapered handguard, hooded front post and drum rear sight, curved 30-round mag, A2 fixed stock.
  mp5(k, atts) {
    const { M } = k;
    k.box(0.06, 0.08, 0.34, M.body, 0, 0, 0);
    k.box(0.064, 0.01, 0.3, M.metal, 0, -0.028, 0.0); // stamped seam
    k.cyl(0.013, 0.26, M.metal, 0, 0.05, -0.24, 6); // cocking tube
    k.box(0.01, 0.025, 0.035, M.metal, -0.026, 0.05, -0.3); // cocking handle
    k.box(0.062, 0.055, 0.16, M.furn, 0, -0.012, -0.25); // handguard
    k.box(0.052, 0.04, 0.05, M.furn, 0, -0.008, -0.34); // tapered nose
    for (let i = 0; i < 3; i++) k.box(0.066, 0.006, 0.012, M.poly, 0, -0.012, -0.2 - i * 0.04);
    const tip0 = k.barrel(-0.36, 0.06, 0.012, 0.005);
    k.cyl(0.016, 0.025, M.metal, 0, 0.005, tip0 + 0.012); // tri-lug
    // Hooded front sight at the end of the tube, drum under the rear sight.
    k.hoodedFront(-0.37, 0.088, 0.05);
    k.cyl(0.018, 0.026, M.metal, 0, 0.06, 0.13, 8, k.root, 'x');
    k.openRear(0.13, 0.088, 0.065, hasOptic(atts));
    const mag = k.magazine(-0.07, -0.04, atts, (g, l) => k.curvedMag(g, 0.17 * l, 0.034, 0.055, M.metal));
    k.pistolGrip(0.09, -0.04, M.poly);
    k.stock(0.17, 0.26, -0.005, 0.1, M.furn, 0.02);
    const r = longGunAttachments(k, atts, { mountZ: 0.0, mountY: 0.065, tip: tip0, boreY: 0.005, guardZ: -0.25, guardY: -0.04, sightY: 0.088, adsZ: -0.42 });
    return { muzzle: V(0, 0.005, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.1, 0.1), fore: V(-0.012, -0.055, -0.25), parts: { mag }, pistol: false };
  },

  // MW2 UMP45: a boxy polymer slab with a flat top rail, a short square handguard, a straight 25
  // round box mag, a charging handle up front on the left and a skeletal side-folding stock.
  ump45(k, atts) {
    const { M } = k;
    k.box(0.066, 0.09, 0.36, M.furn, 0, -0.005, 0.0);
    k.box(0.06, 0.03, 0.34, M.body, 0, 0.05, -0.01); // upper
    k.rail(-0.2, 0.15, 0.065);
    k.box(0.07, 0.07, 0.14, M.furn, 0, -0.01, -0.25); // handguard
    for (const s of [-1, 1]) k.box(0.004, 0.025, 0.08, M.poly, s * 0.036, -0.01, -0.25);
    k.box(0.012, 0.022, 0.03, M.metal, -0.04, 0.03, -0.17); // charging handle
    const tip0 = k.barrel(-0.32, 0.07, 0.013, 0.005);
    k.cyl(0.017, 0.03, M.metal, 0, 0.005, tip0 + 0.015, 6);
    k.hoodedFront(-0.19, 0.1, 0.075);
    k.openRear(0.13, 0.1, 0.075, hasOptic(atts));
    const mag = k.magazine(-0.08, -0.05, atts, (g, l) => k.straightMag(g, 0.17 * l, 0.04, 0.07, M.poly, 0.1));
    k.box(0.044, 0.12, 0.05, M.furn, 0, -0.105, 0.1, -0.22); // integral grip
    k.box(0.012, 0.02, 0.07, M.furn, 0, -0.06, 0.03); // trigger guard
    // Skeletal stock: two struts and a butt pad.
    k.box(0.014, 0.014, 0.24, M.poly, 0, 0.02, 0.3);
    k.box(0.014, 0.014, 0.26, M.poly, 0, -0.06, 0.3, -0.14);
    k.box(0.05, 0.12, 0.025, M.poly, 0, -0.03, 0.43);
    const r = longGunAttachments(k, atts, { mountZ: -0.02, mountY: 0.077, tip: tip0, boreY: 0.005, guardZ: -0.25, guardY: -0.045, sightY: 0.1, adsZ: -0.42 });
    return { muzzle: V(0, 0.005, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.11, 0.1), fore: V(-0.012, -0.06, -0.25), parts: { mag }, pistol: false };
  },

  // MW2 Vector: the slanted Super V lower (the mag well far ahead of a raked grip), a tall flat
  // upper with a full rail and flip-up sights, a slim barrel shroud and a folding stock.
  vector(k, atts) {
    const { M } = k;
    k.box(0.06, 0.07, 0.38, M.body, 0, 0.01, -0.02); // upper
    k.rail(-0.24, 0.16, 0.045);
    // The slanted lower: a deep block raked forward down to the mag well.
    k.box(0.058, 0.11, 0.08, M.furn, 0, -0.06, -0.09, 0.42);
    k.box(0.06, 0.045, 0.1, M.furn, 0, -0.035, 0.04);
    k.box(0.058, 0.04, 0.14, M.furn, 0, -0.01, -0.26); // shroud
    k.box(0.05, 0.03, 0.04, M.poly, 0, -0.03, -0.31); // finger stop
    const tip0 = k.barrel(-0.33, 0.06, 0.012, 0.0);
    k.cyl(0.016, 0.03, M.metal, 0, 0.0, tip0 + 0.015, 6);
    // Flip-up sights on the rail.
    k.hoodedFront(-0.23, 0.085, 0.056);
    k.openRear(0.14, 0.085, 0.056, hasOptic(atts));
    const mag = k.magazine(-0.15, -0.09, atts, (g, l) => k.straightMag(g, 0.15 * l, 0.034, 0.055, M.poly, 0.05));
    k.box(0.04, 0.12, 0.05, M.furn, 0, -0.1, 0.09, -0.35); // raked grip
    k.box(0.012, 0.02, 0.06, M.furn, 0, -0.06, 0.02); // trigger guard
    // Folding stock: hinge, slim arm and a squared butt.
    k.box(0.04, 0.05, 0.04, M.poly, 0, 0.0, 0.2);
    k.box(0.03, 0.035, 0.22, M.furn, 0, 0.0, 0.32);
    k.box(0.05, 0.12, 0.03, M.furn, 0, -0.03, 0.44);
    const r = longGunAttachments(k, atts, { mountZ: -0.02, mountY: 0.057, tip: tip0, boreY: 0.0, guardZ: -0.24, guardY: -0.03, sightY: 0.085, adsZ: -0.42 });
    return { muzzle: V(0, 0.0, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.11, 0.09), fore: V(-0.012, -0.11, -0.12), parts: { mag }, pistol: false };
  },

  // P90 (CoD4 / MW2): a rounded bullpup with the 50-round magazine lying along the top, the ring
  // reflex sight perched on it, the thumbhole grip under the front and a short stubby muzzle.
  p90(k, atts) {
    const { M } = k;
    k.box(0.07, 0.11, 0.42, M.furn, 0, -0.01, 0.06); // body
    k.box(0.064, 0.05, 0.42, M.furn, 0, -0.075, 0.06, 0); // lower shell
    k.box(0.066, 0.06, 0.06, M.furn, 0, -0.03, -0.17, 0.3); // rounded nose
    k.box(0.07, 0.12, 0.04, M.poly, 0, -0.03, 0.29); // butt pad
    // Thumbhole: a loop forward of the grip.
    k.box(0.04, 0.012, 0.1, M.furn, 0, -0.16, -0.08);
    k.box(0.04, 0.07, 0.014, M.furn, 0, -0.125, -0.13);
    k.box(0.044, 0.11, 0.05, M.furn, 0, -0.14, 0.02, -0.1); // grip
    const tip0 = k.barrel(-0.19, 0.08, 0.011, 0.0);
    k.cyl(0.016, 0.035, M.metal, 0, 0.0, tip0 + 0.017, 6); // flash hider
    // The magazine along the top (it lifts off on a reload), the ring sight on its rails.
    const mag = k.magazine(0.06, 0.045, atts, (g, l) => {
      const len = 0.34 * (l > 1 ? 1.25 : 1);
      k.box(0.06, 0.03, len, M.poly, 0, 0.015, 0.02 - (len - 0.34) / 2, 0, 0, 0, g);
      k.box(0.05, 0.006, len - 0.02, M.brass, 0, 0.031, 0.02 - (len - 0.34) / 2, 0, 0, 0, g); // rounds seen through the shell
    });
    k.box(0.03, 0.03, 0.05, M.poly, 0.0, 0.09, -0.06); // sight base on the magazine rails
    const opt = k.optic(atts, -0.02, 0.105);
    let sightY = 0.13;
    let adsZ = -0.4;
    if (opt) ({ sightY, adsZ } = opt);
    else {
      // Built-in ring sight.
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.018, 10), M.red);
      ring.position.set(0, sightY, -0.06);
      ring.rotation.y = Math.PI;
      k.root.add(ring);
      k.box(0.046, 0.006, 0.03, M.poly, 0, sightY - 0.022, -0.06);
      k.box(0.046, 0.006, 0.03, M.poly, 0, sightY + 0.022, -0.06);
      for (const s of [-1, 1]) k.box(0.006, 0.05, 0.03, M.poly, s * 0.023, sightY, -0.06);
    }
    let tip = tip0;
    if (atts.includes('suppressor')) tip = k.suppressor(tip0, 0);
    return { muzzle: V(0, 0, tip), sightY, adsZ, grip: V(0.005, -0.15, 0.02), fore: V(-0.012, -0.14, -0.1), parts: { mag }, pistol: false, magUp: true };
  },

  // BO1 Spectre M4: a long receiver with the perforated cooling jacket over the barrel, a fat
  // four-row casket mag, a pistol grip and the top-folding stock lying along the receiver.
  spectre(k, atts) {
    const { M } = k;
    k.box(0.06, 0.075, 0.32, M.body, 0, 0, 0);
    k.cyl(0.028, 0.16, M.metal, 0, 0.0, -0.24, 8); // jacket
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box(0.004, 0.012, 0.018, M.poly, s * 0.029, 0.0, -0.18 - i * 0.03);
    const tip0 = k.barrel(-0.32, 0.04, 0.011, 0.0);
    k.box(0.04, 0.02, 0.03, M.metal, 0, -0.04, -0.29); // front grip lug
    k.hoodedFront(-0.3, 0.075, 0.03);
    k.openRear(0.13, 0.075, 0.035, hasOptic(atts));
    // Casket mag: wide and deep.
    const mag = k.magazine(-0.08, -0.035, atts, (g, l) => k.straightMag(g, 0.16 * l, 0.05, 0.075, M.metal, 0.03));
    k.pistolGrip(0.09, -0.035, M.poly);
    // Top-folding stock along the top of the receiver, butt hanging over the rear.
    k.box(0.012, 0.012, 0.26, M.metal, 0.024, 0.05, -0.02);
    k.box(0.012, 0.012, 0.26, M.metal, -0.024, 0.05, -0.02);
    k.box(0.06, 0.07, 0.016, M.metal, 0, 0.02, 0.17);
    const r = longGunAttachments(k, atts, { mountZ: -0.02, mountY: 0.06, tip: tip0, boreY: 0, guardZ: -0.22, guardY: -0.03, sightY: 0.075, adsZ: -0.42 });
    return { muzzle: V(0, 0, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.09, 0.1), fore: V(-0.012, -0.07, -0.08), parts: { mag }, pistol: false };
  },

  // Uzi: a short square receiver with a ribbed top cover, the magazine up through the pistol grip,
  // a stubby barrel and nut, a grip safety and a folding metal stock.
  uzi(k, atts) {
    const { M } = k;
    k.box(0.062, 0.085, 0.3, M.body, 0, 0, -0.02);
    k.box(0.058, 0.02, 0.24, M.metal, 0, 0.05, -0.03); // top cover
    for (let i = 0; i < 5; i++) k.box(0.06, 0.005, 0.008, M.poly, 0, 0.061, -0.12 + i * 0.035);
    k.box(0.066, 0.05, 0.1, M.furn, 0, -0.025, -0.13); // fore grip panel
    const tip0 = k.barrel(-0.17, 0.07, 0.012, 0.005);
    k.cyl(0.02, 0.025, M.metal, 0, 0.005, -0.18, 6); // barrel nut
    k.hoodedFront(-0.15, 0.085, 0.05);
    k.openRear(0.1, 0.085, 0.06, hasOptic(atts));
    // The grip with the magazine running up through it (mag well = the grip).
    k.box(0.05, 0.13, 0.065, M.furn, 0, -0.105, 0.03, -0.12);
    k.box(0.02, 0.05, 0.02, M.metal, 0, -0.09, 0.07, -0.12); // grip safety
    k.box(0.012, 0.02, 0.07, M.metal, 0, -0.055, -0.03); // trigger guard
    const mag = k.magazine(0.03, -0.12, atts, (g, l) => k.straightMag(g, 0.13 * l, 0.03, 0.05, M.metal, -0.12));
    // Folding stock: two struts and a butt plate.
    k.box(0.04, 0.03, 0.03, M.metal, 0, -0.01, 0.15);
    k.box(0.01, 0.01, 0.24, M.metal, 0.02, -0.01, 0.27);
    k.box(0.01, 0.01, 0.24, M.metal, -0.02, -0.03, 0.27, -0.06);
    k.box(0.06, 0.08, 0.012, M.metal, 0, -0.03, 0.39);
    const r = longGunAttachments(k, atts, { mountZ: -0.02, mountY: 0.065, tip: tip0, boreY: 0.005, guardZ: -0.13, guardY: -0.05, sightY: 0.085, adsZ: -0.4 });
    return { muzzle: V(0, 0.005, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.11, 0.04), fore: V(-0.012, -0.055, -0.13), parts: { mag }, pistol: false };
  },

  rpk(k, atts) {
    const { M } = k;
    k.box(0.072, 0.095, 0.42, M.body, 0, 0, 0);
    k.box(0.06, 0.022, 0.32, M.metal, 0, 0.058, -0.02);
    k.box(0.08, 0.08, 0.28, M.furn, 0, -0.005, -0.35);
    const tip = k.barrel(-0.49, 0.42, 0.016, 0.012);
    k.tallFront(-0.86, 0.09, 0.026);
    k.forkRear(0.1, 0.09, 0.069, hasOptic(atts));
    // Bipod legs folded along the barrel.
    k.box(0.01, 0.01, 0.26, M.metal, 0.018, -0.01, -0.72);
    k.box(0.01, 0.01, 0.26, M.metal, -0.018, -0.01, -0.72);
    const mag = k.magazine(-0.09, -0.048, atts, (g, l) => k.curvedMag(g, 0.3 * l, 0.054, 0.09, M.metal));
    k.pistolGrip(0.12, -0.048);
    // Club-foot stock.
    k.box(0.055, 0.08, 0.16, M.furn, 0, -0.03, 0.3);
    k.box(0.06, 0.14, 0.14, M.furn, 0, -0.05, 0.43);
    const r = longGunAttachments(k, atts, { mountZ: -0.06, mountY: 0.07, tip, boreY: 0.012, guardZ: -0.38, guardY: -0.045, sightY: 0.09, adsZ: -0.48 });
    return { muzzle: V(0, 0.012, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.1, 0.12), fore: V(-0.012, -0.05, -0.35), parts: { mag }, pistol: false };
  },

  // ---- Early-CoD LMGs. Each reads at a glance from its signature part: the M60's barrel carry
  // handle and long ribbed fore-end, the Stoner63's perforated round shroud, the HK21's cocking tube
  // over the barrel and hooded front sight, the RPD's wood and round drum, the SAW's olive ammo
  // pouch and railed feed cover, the MG4's polymer box and side-vented handguard.

  // BO1 M60: long receiver with a feed-tray cover, fat ribbed fore-end, long barrel with a gas
  // cylinder, a carry handle on the barrel and a folded bipod; olive ammo can with a brass belt.
  m60(k, atts) {
    const { M } = k;
    k.box(0.075, 0.09, 0.4, M.body, 0, 0, 0);
    k.box(0.07, 0.025, 0.22, M.metal, 0, 0.057, -0.02); // feed tray cover
    k.box(0.02, 0.015, 0.05, M.metal, 0.03, 0.072, 0.07); // cover latch
    k.box(0.08, 0.075, 0.26, M.furn, 0, -0.012, -0.34); // fore-end
    for (let i = 0; i < 5; i++) k.box(0.084, 0.006, 0.012, M.poly, 0, -0.012, -0.24 - i * 0.045);
    const tip0 = k.barrel(-0.47, 0.5, 0.016, 0.015);
    k.cyl(0.021, 0.06, M.metal, 0, 0.015, tip0 + 0.03); // flash hider
    const tip = tip0;
    k.cyl(0.012, 0.3, M.metal, 0, -0.014, -0.62, 6); // gas cylinder
    // Carry handle on the barrel, off to the right of the sight line.
    k.box(0.012, 0.05, 0.012, M.metal, 0.032, 0.04, -0.55);
    k.box(0.012, 0.05, 0.012, M.metal, 0.032, 0.04, -0.68);
    k.box(0.014, 0.012, 0.15, M.poly, 0.032, 0.066, -0.615);
    // Bipod folded along the barrel.
    k.box(0.03, 0.02, 0.03, M.metal, 0, -0.02, -0.88);
    for (const s of [-1, 1]) k.box(0.01, 0.01, 0.24, M.metal, s * 0.02, -0.025, -0.76);
    k.tallFront(-0.93, 0.095, 0.028);
    k.forkRear(0.08, 0.095, 0.069, hasOptic(atts));
    // Ammo can on the left with the belt running up into the feed tray.
    const mag = k.magazine(-0.06, -0.045, atts, (g, l) => {
      k.box(0.1, 0.12 * l, 0.12, M.olive, -0.02, -0.06 * l, 0, 0, 0, 0, g);
      k.box(0.104, 0.015, 0.124, M.olive, -0.02, 0.003, 0, 0, 0, 0, g);
      k.box(0.05, 0.01, 0.012, M.metal, -0.02, -0.12 * l - 0.006, 0, 0, 0, 0, g); // handle
      for (let i = 0; i < 3; i++) k.box(0.012, 0.025, 0.03, M.brass, -0.042, 0.03 + i * 0.018, 0.0, 0, 0, 0.35, g);
    });
    k.pistolGrip(0.12, -0.045);
    k.stock(0.2, 0.3, -0.012, 0.11, M.furn, 0.03);
    const r = longGunAttachments(k, atts, { mountZ: 0.0, mountY: 0.07, tip, boreY: 0.015, guardZ: -0.34, guardY: -0.05, sightY: 0.095, adsZ: -0.5 });
    return { muzzle: V(0, 0.015, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.1, 0.12), fore: V(-0.012, -0.055, -0.34), parts: { mag }, pistol: false };
  },

  // BO1 Stoner63: slim black receiver, round perforated barrel shroud as the handguard, left-side
  // charging handle, a small belt box and a slim fixed stock.
  stoner63(k, atts) {
    const { M } = k;
    k.box(0.062, 0.08, 0.34, M.body, 0, 0, 0);
    k.box(0.058, 0.02, 0.2, M.metal, 0, 0.05, -0.02); // feed cover
    k.box(0.03, 0.015, 0.03, M.metal, -0.04, 0.02, -0.12); // charging handle
    k.cyl(0.034, 0.32, M.metal, 0, 0.01, -0.33, 8); // perforated shroud
    for (let i = 0; i < 6; i++) k.cyl(0.036, 0.012, M.poly, 0, 0.01, -0.2 - i * 0.05, 8);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box(0.004, 0.012, 0.02, M.poly, s * 0.035, 0.01, -0.225 - i * 0.05);
    const tip0 = k.barrel(-0.49, 0.2, 0.012, 0.01);
    k.cyl(0.016, 0.05, M.metal, 0, 0.01, tip0 + 0.025);
    k.tallFront(-0.47, 0.085, 0.042);
    k.forkRear(0.08, 0.085, 0.06, hasOptic(atts));
    const mag = k.magazine(-0.05, -0.04, atts, (g, l) => {
      k.box(0.085, 0.1 * l, 0.1, M.poly, -0.012, -0.05 * l, 0, 0, 0, 0, g);
      k.box(0.088, 0.012, 0.104, M.metal, -0.012, -0.1 * l, 0, 0, 0, 0, g);
      for (let i = 0; i < 2; i++) k.box(0.01, 0.022, 0.026, M.brass, -0.036, 0.02 + i * 0.016, 0, 0, 0, 0.35, g);
    });
    k.pistolGrip(0.11, -0.04, M.poly);
    k.stock(0.17, 0.29, -0.005, 0.095, M.furn, 0.02);
    const r = longGunAttachments(k, atts, { mountZ: -0.02, mountY: 0.06, tip: tip0, boreY: 0.01, guardZ: -0.3, guardY: -0.03, sightY: 0.085, adsZ: -0.46 });
    return { muzzle: V(0, 0.01, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.095, 0.11), fore: V(-0.012, -0.04, -0.3), parts: { mag }, pistol: false };
  },

  // BO1 HK21: G3-pattern stamped receiver, the HK cocking tube over the barrel with its handle on
  // the left, wide ribbed handguard, hooded front post, drum rear sight, slotted flash hider,
  // folded bipod and a chunky 125-round box.
  hk21(k, atts) {
    const { M } = k;
    k.box(0.066, 0.085, 0.4, M.body, 0, 0, 0);
    k.box(0.07, 0.012, 0.34, M.metal, 0, -0.03, 0.0); // stamped seam
    k.cyl(0.016, 0.42, M.metal, 0, 0.055, -0.3, 6); // cocking tube
    k.box(0.012, 0.03, 0.04, M.metal, -0.03, 0.055, -0.4); // cocking handle
    k.box(0.085, 0.07, 0.28, M.furn, 0, -0.008, -0.36); // handguard
    for (let i = 0; i < 6; i++) k.box(0.088, 0.008, 0.014, M.poly, 0, -0.008, -0.25 - i * 0.045);
    const tip0 = k.barrel(-0.5, 0.36, 0.015, 0.01);
    k.cyl(0.02, 0.07, M.metal, 0, 0.01, tip0 + 0.035, 6); // flash hider
    for (const s of [-1, 1]) k.box(0.004, 0.02, 0.05, M.poly, s * 0.02, 0.01, tip0 + 0.035);
    // Tall front post past the end of the cocking tube; drum under the rear sight.
    k.tallFront(-0.58, 0.105, 0.024);
    k.cyl(0.02, 0.03, M.metal, 0, 0.068, 0.12, 8, k.root, 'x');
    k.forkRear(0.12, 0.105, 0.075, hasOptic(atts));
    // Bipod folded under the handguard.
    k.box(0.04, 0.02, 0.03, M.metal, 0, -0.05, -0.5);
    for (const s of [-1, 1]) k.box(0.01, 0.01, 0.22, M.metal, s * 0.022, -0.055, -0.38);
    const mag = k.magazine(-0.07, -0.043, atts, (g, l) => {
      k.box(0.07, 0.16 * l, 0.12, M.metal, 0, -0.08 * l, 0.01, 0.06, 0, 0, g);
      k.box(0.074, 0.016, 0.124, M.poly, 0, -0.16 * l, 0.018, 0.06, 0, 0, g);
      for (let i = 0; i < 3; i++) k.box(0.072, 0.004, 0.11, M.poly, 0, -0.03 - i * 0.035 * l, 0.012, 0.06, 0, 0, g);
    });
    k.pistolGrip(0.12, -0.043, M.poly);
    k.stock(0.2, 0.3, -0.01, 0.12, M.furn, 0.02);
    const r = longGunAttachments(k, atts, { mountZ: 0.0, mountY: 0.07, tip: tip0, boreY: 0.01, guardZ: -0.36, guardY: -0.045, sightY: 0.105, adsZ: -0.48 });
    return { muzzle: V(0, 0.01, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.1, 0.12), fore: V(-0.012, -0.05, -0.36), parts: { mag }, pistol: false };
  },

  // CoD4 RPD: wood handguard and stock, a long thin barrel with the gas tube under it, a folded
  // bipod near the muzzle and the round drum hanging under the receiver.
  rpd(k, atts) {
    const { M } = k;
    k.box(0.07, 0.085, 0.34, M.body, 0, 0, 0);
    k.box(0.064, 0.022, 0.2, M.metal, 0, 0.053, -0.02); // feed cover
    k.box(0.075, 0.07, 0.2, M.furn, 0, -0.01, -0.28); // wood handguard
    k.cyl(0.012, 0.32, M.metal, 0, -0.026, -0.52, 6); // gas tube
    const tip0 = k.barrel(-0.38, 0.54, 0.014, 0.01);
    k.cyl(0.018, 0.04, M.metal, 0, 0.01, tip0 + 0.02);
    k.tallFront(-0.86, 0.088, 0.022);
    k.forkRear(0.07, 0.088, 0.064, hasOptic(atts));
    // Bipod: hinge near the muzzle, legs folded back.
    k.box(0.04, 0.02, 0.03, M.metal, 0, -0.01, -0.82);
    for (const s of [-1, 1]) k.box(0.01, 0.01, 0.22, M.metal, s * 0.02, -0.03, -0.71, -0.05);
    const mag = k.magazine(-0.04, -0.045, atts, (g, l) => {
      const r0 = 0.075 * (l > 1 ? 1.15 : 1);
      k.cyl(r0, 0.06, M.metal, 0, -r0, 0, 8, g, 'x');
      k.cyl(r0 * 0.6, 0.066, M.poly, 0, -r0, 0, 8, g, 'x');
      k.box(0.02, 0.02, 0.05, M.metal, 0, -0.005, 0, 0, 0, 0, g); // drum neck
    });
    k.box(0.03, 0.014, 0.03, M.metal, 0.042, 0.0, -0.1); // charging handle (right)
    k.box(0.014, 0.02, 0.02, M.metal, 0, -0.05, -0.36); // sling swivel
    k.pistolGrip(0.1, -0.045);
    k.stock(0.17, 0.3, -0.015, 0.11, M.furn, 0.035);
    k.box(0.012, 0.02, 0.02, M.metal, 0, -0.1, 0.38); // stock swivel
    const r = longGunAttachments(k, atts, { mountZ: -0.04, mountY: 0.065, tip: tip0, boreY: 0.01, guardZ: -0.3, guardY: -0.045, sightY: 0.088, adsZ: -0.47 });
    return { muzzle: V(0, 0.01, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.1, 0.1), fore: V(-0.012, -0.05, -0.28), parts: { mag }, pistol: false };
  },

  // CoD4 M249 SAW: railed feed cover, ribbed heat-shield handguard over the barrel, the gas tube
  // under it, a tall front sight, a carry handle on the barrel, olive soft ammo pouch, ribbed stock.
  m249(k, atts) {
    const { M } = k;
    k.box(0.07, 0.09, 0.34, M.body, 0, 0, 0);
    k.box(0.068, 0.03, 0.22, M.metal, 0, 0.06, -0.01); // feed cover
    k.rail(-0.1, 0.14, 0.075);
    k.box(0.07, 0.05, 0.22, M.furn, 0, 0.018, -0.29); // heat-shield handguard
    for (let i = 0; i < 5; i++) k.box(0.074, 0.006, 0.012, M.poly, 0, 0.044, -0.2 - i * 0.045);
    const tip0 = k.barrel(-0.4, 0.42, 0.015, 0.0);
    k.cyl(0.02, 0.06, M.metal, 0, 0, tip0 + 0.03, 6);
    k.cyl(0.012, 0.3, M.metal, 0, -0.03, -0.5, 6); // gas tube
    // Carry handle on the barrel (right side, clear of the sight line).
    k.box(0.012, 0.045, 0.012, M.metal, 0.03, 0.025, -0.46);
    k.box(0.012, 0.045, 0.012, M.metal, 0.03, 0.025, -0.58);
    k.box(0.014, 0.012, 0.14, M.poly, 0.03, 0.05, -0.52);
    k.tallFront(-0.76, 0.1, 0.012);
    k.forkRear(0.12, 0.1, 0.086, hasOptic(atts));
    k.box(0.04, 0.02, 0.03, M.metal, 0, -0.04, -0.66); // bipod hinge
    for (const s of [-1, 1]) k.box(0.01, 0.01, 0.2, M.metal, s * 0.02, -0.045, -0.56);
    const mag = k.magazine(-0.06, -0.045, atts, (g, l) => {
      k.box(0.11, 0.12 * l, 0.13, M.olive, -0.012, -0.06 * l, 0, 0, 0, 0, g);
      k.box(0.116, 0.025, 0.136, M.olive, -0.012, -0.004, 0, 0, 0, 0, g); // flap
      k.box(0.03, 0.01, 0.01, M.poly, -0.012, -0.004, 0.07, 0, 0, 0, g); // strap
    });
    k.pistolGrip(0.12, -0.045, M.poly);
    k.stock(0.17, 0.32, -0.01, 0.12, M.furn, 0.03);
    for (let i = 0; i < 3; i++) k.box(0.062, 0.006, 0.012, M.poly, 0, -0.03, 0.27 + i * 0.05);
    const r = longGunAttachments(k, atts, { mountZ: 0.02, mountY: 0.088, tip: tip0, boreY: 0, guardZ: -0.3, guardY: -0.01, sightY: 0.1, adsZ: -0.48 });
    return { muzzle: V(0, 0, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.1, 0.12), fore: V(-0.012, -0.02, -0.3), parts: { mag }, pistol: false };
  },

  // MW2 MG4: polymer feed cover with a top rail, side-vented polymer handguard, integrated bipod,
  // prong flash hider, polymer box with a round-count window and a folding stock.
  mg4(k, atts) {
    const { M } = k;
    k.box(0.068, 0.085, 0.36, M.body, 0, 0, 0);
    k.box(0.07, 0.03, 0.24, M.furn, 0, 0.055, -0.02); // feed cover
    k.rail(-0.14, 0.15, 0.07);
    k.box(0.074, 0.065, 0.24, M.furn, 0, -0.005, -0.3);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(0.004, 0.02, 0.035, M.poly, s * 0.038, 0.0, -0.21 - i * 0.055);
    const tip0 = k.barrel(-0.42, 0.4, 0.014, 0.008);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      k.box(0.006, 0.006, 0.05, M.metal, Math.sin(a) * 0.014, 0.008 + Math.cos(a) * 0.014, tip0 + 0.02); // prongs
    }
    k.tallFront(-0.62, 0.095, 0.02);
    k.forkRear(0.12, 0.095, 0.083, hasOptic(atts));
    k.box(0.045, 0.02, 0.035, M.metal, 0, -0.045, -0.43); // bipod hinge
    for (const s of [-1, 1]) k.box(0.01, 0.01, 0.2, M.metal, s * 0.024, -0.05, -0.32);
    const mag = k.magazine(-0.06, -0.043, atts, (g, l) => {
      k.box(0.1, 0.11 * l, 0.12, M.furn, -0.015, -0.055 * l, 0, 0, 0, 0, g);
      k.box(0.104, 0.012, 0.124, M.poly, -0.015, -0.11 * l, 0, 0, 0, 0, g);
      k.box(0.002, 0.07 * l, 0.012, M.brass, 0.036, -0.055 * l, 0.03, 0, 0, 0, g); // window
    });
    k.pistolGrip(0.12, -0.043, M.poly);
    k.stock(0.18, 0.3, -0.01, 0.11, M.furn, 0.02);
    k.box(0.064, 0.05, 0.1, M.poly, 0, -0.02, 0.34); // stock cut-out
    const r = longGunAttachments(k, atts, { mountZ: 0.0, mountY: 0.083, tip: tip0, boreY: 0.008, guardZ: -0.3, guardY: -0.04, sightY: 0.095, adsZ: -0.47 });
    return { muzzle: V(0, 0.008, r.tip), sightY: r.sightY, adsZ: r.adsZ, grip: V(0.005, -0.1, 0.12), fore: V(-0.012, -0.045, -0.3), parts: { mag }, pistol: false };
  },

  l96a1(k, atts) {
    const { M } = k;
    // Green thumbhole chassis, heavy barrel, bolt on the right, built-in scope.
    k.box(0.07, 0.08, 0.36, M.body, 0, 0.0, 0);
    k.box(0.085, 0.08, 0.42, M.furn, 0, -0.035, -0.32);
    k.box(0.08, 0.07, 0.3, M.furn, 0, -0.04, 0.28);
    k.box(0.08, 0.16, 0.08, M.furn, 0, -0.07, 0.45); // butt
    k.box(0.07, 0.04, 0.16, M.furn, 0, 0.04, 0.33); // cheek rest
    k.box(0.05, 0.12, 0.06, M.furn, 0, -0.1, 0.12, -0.3); // thumbhole grip
    k.box(0.08, 0.02, 0.18, M.furn, 0, -0.14, 0.22); // lower bar of the thumbhole
    const tip = k.barrel(-0.53, 0.46, 0.017, 0.01);
    k.cyl(0.022, 0.05, M.metal, 0, 0.01, tip + 0.02);
    const mag = k.magazine(-0.04, -0.07, atts, (g, l) => k.straightMag(g, 0.07 * l, 0.04, 0.07, M.metal, 0));
    const bolt = k.group(0.04, 0.02, 0.08);
    k.box(0.06, 0.012, 0.012, M.metal, 0.03, 0, 0, 0, 0, 0, bolt);
    k.box(0.022, 0.022, 0.022, M.metal, 0.06, 0, 0, 0, 0, 0, bolt);
    let sightY = 0.12;
    let adsZ = -0.4;
    const opt = k.optic(atts, -0.05, 0.04);
    if (opt) ({ sightY, adsZ } = opt);
    else sightY = k.scope(-0.06, 0.04, 0.34, 0.032, atts.includes('varzoom'));
    let t = tip;
    if (atts.includes('suppressor')) t = k.suppressor(tip, 0.01, 0.028, 0.24);
    return { muzzle: V(0, 0.01, t), sightY, adsZ, grip: V(0.005, -0.11, 0.13), fore: V(-0.012, -0.08, -0.32), parts: { mag, bolt }, pistol: false };
  },

  dragunov(k, atts) {
    const { M } = k;
    k.box(0.066, 0.085, 0.36, M.body, 0, 0, 0);
    k.box(0.078, 0.07, 0.26, M.furn, 0, -0.005, -0.31);
    for (let i = 0; i < 4; i++) k.box(0.08, 0.008, 0.02, M.poly, 0, -0.005, -0.22 - i * 0.05);
    const tip = k.barrel(-0.44, 0.5, 0.012, 0.012);
    k.cyl(0.017, 0.07, M.metal, 0, 0.012, tip + 0.035, 6);
    // Skeleton (thumbhole) wood stock.
    k.box(0.05, 0.03, 0.34, M.furn, 0, 0.0, 0.33);
    k.box(0.05, 0.03, 0.26, M.furn, 0, -0.12, 0.36, 0.25);
    k.box(0.06, 0.16, 0.04, M.furn, 0, -0.06, 0.5);
    k.box(0.045, 0.12, 0.05, M.furn, 0, -0.08, 0.17, -0.3);
    const mag = k.magazine(-0.08, -0.044, atts, (g, l) => k.straightMag(g, 0.11 * l, 0.045, 0.08, M.metal, 0.12));
    let sightY = 0.12;
    let adsZ = -0.4;
    const opt = k.optic(atts, -0.04, 0.05);
    if (opt) ({ sightY, adsZ } = opt);
    else sightY = k.scope(-0.04, 0.05, 0.3, 0.028, atts.includes('varzoom'));
    let t = tip;
    if (atts.includes('suppressor')) t = k.suppressor(tip, 0.012, 0.026, 0.22);
    return { muzzle: V(0, 0.012, t), sightY, adsZ, grip: V(0.005, -0.12, 0.17), fore: V(-0.012, -0.05, -0.31), parts: { mag }, pistol: false };
  },

  // MW2's Intervention (CheyTac M200): long fluted barrel with a big muzzle brake, round free-float
  // handguard with a folded bipod, oversized scope on a long rail, adjustable skeleton stock with a
  // cheek riser and monopod, bolt on the right.
  intervention(k, atts) {
    const { M } = k;
    k.box(0.07, 0.075, 0.32, M.body, 0, 0.0, 0.02);
    k.rail(-0.6, 0.16, 0.0375);
    k.cyl(0.042, 0.46, M.furn, 0, 0.0, -0.37, 8); // free-float handguard
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(0.006, 0.014, 0.05, M.poly, s * 0.04, 0.0, -0.22 - i * 0.1);
    // Fluted barrel: a dark rib in each flute so it reads at low resolution.
    const len = 0.42;
    const tip0 = k.barrel(-0.6, len, 0.018, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      k.box(0.005, 0.005, len * 0.85, M.poly, Math.sin(a) * 0.017, Math.cos(a) * 0.017, -0.6 - len * 0.45, 0, 0, -a);
    }
    let t = tip0;
    if (atts.includes('suppressor')) t = k.suppressor(tip0, 0, 0.032, 0.26);
    else {
      k.cyl(0.03, 0.09, M.metal, 0, 0, tip0 - 0.035, 8); // muzzle brake
      for (const s of [-1, 1]) for (let i = 0; i < 2; i++) k.box(0.006, 0.026, 0.016, M.poly, s * 0.03, 0, tip0 - 0.015 - i * 0.032);
      t = tip0 - 0.08;
    }
    // Bipod folded under the handguard (hinge at the front, legs pointing back).
    k.box(0.05, 0.024, 0.04, M.metal, 0, -0.05, -0.57);
    for (const s of [-1, 1]) {
      k.box(0.012, 0.012, 0.28, M.metal, s * 0.022, -0.058, -0.43, -0.06);
      k.box(0.02, 0.012, 0.02, M.poly, s * 0.022, -0.068, -0.29);
    }
    const mag = k.magazine(-0.06, -0.037, atts, (g, l) => k.straightMag(g, 0.08 * l, 0.046, 0.085, M.metal, 0));
    const bolt = k.group(0.04, 0.02, 0.1);
    k.box(0.07, 0.012, 0.012, M.metal, 0.035, 0, 0, 0, 0, 0, bolt);
    k.cyl(0.016, 0.03, M.metal, 0.07, 0, 0, 6, bolt, 'x');
    k.pistolGrip(0.15, -0.035, M.poly, -0.2);
    // Skeleton stock: tube, cheek riser on posts, tall butt and a monopod.
    k.box(0.04, 0.04, 0.3, M.furn, 0, -0.01, 0.33);
    k.box(0.05, 0.03, 0.17, M.furn, 0, 0.05, 0.35);
    k.box(0.012, 0.03, 0.012, M.metal, 0, 0.025, 0.29);
    k.box(0.012, 0.03, 0.012, M.metal, 0, 0.025, 0.41);
    k.box(0.06, 0.17, 0.035, M.furn, 0, -0.035, 0.49);
    k.box(0.064, 0.175, 0.012, M.poly, 0, -0.035, 0.512);
    k.box(0.016, 0.09, 0.016, M.metal, 0, -0.07, 0.4);
    let sightY = 0.13;
    let adsZ = -0.4;
    const opt = k.optic(atts, -0.04, 0.05);
    if (opt) ({ sightY, adsZ } = opt);
    else sightY = k.scope(-0.1, 0.05, 0.4, 0.036, atts.includes('varzoom'));
    return { muzzle: V(0, 0, t), sightY, adsZ, grip: V(0.005, -0.1, 0.16), fore: V(-0.012, -0.07, -0.34), parts: { mag, bolt }, pistol: false };
  },

  olympia(k) {
    const { M } = k;
    k.box(0.07, 0.07, 0.16, M.metal, 0, -0.01, 0.0); // action
    // Barrels + fore-end hinge at the front of the action (break action on reload).
    const barrels = k.group(0, -0.02, -0.08);
    k.cyl(0.017, 0.6, M.metal, 0.018, 0.02, -0.3, 6, barrels);
    k.cyl(0.017, 0.6, M.metal, -0.018, 0.02, -0.3, 6, barrels);
    // Rib and bead ride on the barrels (they swing down with them). The eye is at z 0.44 + 0.08 here.
    k.beadRib(-0.59, -0.02, 0.06, 0.52, barrels);
    k.box(0.06, 0.04, 0.2, M.furn, 0, -0.015, -0.14, 0, 0, 0, barrels); // fore-end
    // Shells visible when the action is open.
    k.cyl(0.014, 0.05, M.shell, 0.018, 0.02, 0.02, 6, barrels);
    k.cyl(0.014, 0.05, M.shell, -0.018, 0.02, 0.02, 6, barrels);
    // Wood stock with a straight wrist.
    k.box(0.05, 0.06, 0.16, M.furn, 0, -0.06, 0.15, 0.25);
    k.box(0.06, 0.12, 0.24, M.furn, 0, -0.13, 0.33, 0.12);
    k.box(0.012, 0.02, 0.06, M.metal, 0, -0.055, 0.04);
    return { muzzle: V(0, 0.0, -0.69), sightY: 0.04, adsZ: -0.44, grip: V(0.005, -0.08, 0.14), fore: V(-0.012, -0.06, -0.22), parts: { barrels }, pistol: false };
  },

  stakeout(k, atts) {
    const { M } = k;
    k.box(0.068, 0.085, 0.26, M.body, 0, 0, 0);
    const tip = k.barrel(-0.13, 0.42, 0.017, 0.02);
    k.cyl(0.014, 0.34, M.metal, 0, -0.022, -0.3, 6); // magazine tube
    k.beadRib(tip + 0.012, 0.12, 0.054, 0.42);
    const pump = k.group(0, -0.022, -0.3);
    k.cyl(0.028, 0.16, M.furn, 0, 0, 0, 8, pump);
    for (let i = 0; i < 4; i++) k.cyl(0.03, 0.008, M.poly, 0, 0, -0.06 + i * 0.04, 8, pump);
    // Pistol grip only (no stock).
    k.box(0.05, 0.14, 0.06, M.furn, 0, -0.1, 0.13, -0.4);
    k.box(0.012, 0.02, 0.07, M.metal, 0, -0.05, 0.05);
    if (atts.includes('grip')) k.foregrip(-0.3, -0.05);
    return { muzzle: V(0, 0.02, tip), sightY: 0.054, adsZ: -0.42, grip: V(0.005, -0.11, 0.12), fore: V(-0.012, -0.045, -0.3), parts: { pump }, pistol: false };
  },

  spas12(k, atts) {
    const { M } = k;
    k.box(0.07, 0.095, 0.3, M.body, 0, 0, 0);
    const tip = k.barrel(-0.15, 0.42, 0.017, 0.022);
    // Ventilated barrel jacket.
    k.cyl(0.024, 0.2, M.poly, 0, 0.022, -0.26, 6);
    k.cyl(0.016, 0.38, M.metal, 0, -0.024, -0.33, 6);
    const pump = k.group(0, -0.024, -0.26);
    k.box(0.07, 0.05, 0.18, M.poly, 0, -0.005, 0, 0, 0, 0, pump);
    for (let i = 0; i < 5; i++) k.box(0.072, 0.006, 0.01, M.metal, 0, 0.0, -0.07 + i * 0.035, 0, 0, 0, pump);
    k.beadRib(tip + 0.012, 0.14, 0.058, 0.44);
    k.pistolGrip(0.12, -0.047, M.poly);
    // Folding metal stock with the hook.
    k.box(0.012, 0.012, 0.3, M.metal, 0.03, 0.0, 0.3);
    k.box(0.012, 0.012, 0.3, M.metal, -0.03, 0.0, 0.3);
    k.box(0.07, 0.012, 0.012, M.metal, 0, 0.0, 0.45);
    k.box(0.012, 0.06, 0.012, M.metal, 0, 0.03, 0.45);
    let t = tip;
    if (atts.includes('suppressor')) t = k.suppressor(tip, 0.022, 0.03, 0.2);
    return { muzzle: V(0, 0.022, t), sightY: 0.058, adsZ: -0.44, grip: V(0.005, -0.1, 0.13), fore: V(-0.012, -0.05, -0.26), parts: { pump }, pistol: false };
  },

  m1911(k, atts) {
    return pistolGun(k, atts, { slideLen: 0.22, slideH: 0.045, gripH: 0.11, barrelExtra: 0, rev: false });
  },
  asp(k, atts) {
    return pistolGun(k, atts, { slideLen: 0.16, slideH: 0.04, gripH: 0.085, barrelExtra: 0, rev: false });
  },
  python(k, atts) {
    return pistolGun(k, atts, { slideLen: 0.28, slideH: 0.04, gripH: 0.11, barrelExtra: 0.08, rev: true });
  },

  // ---- Early-CoD pistols.
  // Desert Eagle: long, tall slide with the barrel's top rib and a squared muzzle face.
  deagle(k, atts) {
    return pistolGun(k, atts, {
      slideLen: 0.26, slideH: 0.054, gripH: 0.12, barrelExtra: 0, rev: false, top: 0.035,
      extra: (slide, len) => {
        k.box(0.014, 0.008, len * 0.95, k.M.metal, 0, 0.031, 0, 0, 0, 0, slide); // top rib
        k.box(0.03, 0.034, 0.012, k.M.metal, 0, -0.002, -len / 2 - 0.004, 0, 0, 0, slide); // muzzle face
      },
    });
  },
  // Makarov: small rounded slide with an exposed hammer.
  makarov(k, atts) {
    return pistolGun(k, atts, {
      slideLen: 0.15, slideH: 0.038, gripH: 0.09, barrelExtra: 0, rev: false, top: 0.027,
      extra: (slide, len) => {
        k.cyl(0.019, len * 0.9, k.M.body, 0, 0.008, 0, 6, slide); // rounded top
        k.box(0.012, 0.02, 0.014, k.M.metal, 0, 0.01, len / 2 + 0.008, -0.4, 0, 0, slide); // hammer
      },
    });
  },
  // USP .45: squared polymer-frame slide with the accessory rail under the dust cover.
  usp(k, atts) {
    return pistolGun(k, atts, {
      slideLen: 0.21, slideH: 0.048, gripH: 0.115, barrelExtra: 0, rev: false, top: 0.032,
      extra: (slide, len) => {
        k.box(0.03, 0.012, len * 0.4, k.M.poly, 0, -0.032, -0.05 - len * 0.22, 0, 0, 0, slide.parent ?? slide); // rail
        k.box(0.044, 0.01, len * 0.5, k.M.metal, 0, 0.027, -len * 0.15, 0, 0, 0, slide); // slide flat
      },
    });
  },

  // Machine pistols: one-handed bodies (`machinePistolGun` adds mag, optic, suppressor, akimbo).
  g18(k, atts) {
    const { M } = k;
    // Glock: squared polymer frame, slab slide, the fire selector on the back of the slide.
    const slide = k.group(0, 0.02, -0.05);
    k.box(0.036, 0.04, 0.19, M.body, 0, 0, 0, 0, 0, 0, slide);
    for (let i = 0; i < 3; i++) k.box(0.038, 0.028, 0.004, M.poly, 0, 0, 0.07 - i * 0.012, 0, 0, 0, slide);
    k.box(0.012, 0.012, 0.012, M.metal, 0.02, 0.006, 0.085, 0, 0, 0, slide); // selector
    k.box(0.034, 0.03, 0.15, M.poly, 0, -0.012, -0.04); // frame with rail
    k.box(0.03, 0.01, 0.05, M.poly, 0, -0.032, -0.1);
    return machinePistolGun(k, atts, { slide, front: -0.145, gripZ: 0.03, gripH: 0.1, magLen: 0.12, sightY: 0.052, mount: { z: -0.04, y: 0.04 }, irons: { rear: 0.033, front: -0.135, base: 0.039, onSlide: true } });
  },
  cz75auto(k, atts) {
    const { M } = k;
    // CZ75 with the Full Auto kit: slide in the frame rails, a compensator and a spare magazine
    // clipped under the dust cover as a foregrip.
    const slide = k.group(0, 0.02, -0.05);
    k.box(0.034, 0.036, 0.2, M.body, 0, 0, 0, 0, 0, 0, slide);
    for (let i = 0; i < 4; i++) k.box(0.036, 0.024, 0.004, M.poly, 0, 0, 0.08 - i * 0.011, 0, 0, 0, slide);
    k.box(0.036, 0.032, 0.17, M.metal, 0, -0.014, -0.04);
    k.box(0.04, 0.04, 0.05, M.metal, 0, 0.016, -0.17); // compensator
    k.box(0.028, 0.1, 0.04, M.metal, 0, -0.08, -0.1, -0.05); // spare mag (foregrip)
    return machinePistolGun(k, atts, { slide, front: -0.195, gripZ: 0.035, gripH: 0.1, magLen: 0.11, sightY: 0.05, fore: V(-0.02, -0.1, -0.1), mount: { z: -0.04, y: 0.04 }, irons: { rear: 0.038, front: -0.14, base: 0.037, onSlide: true } });
  },
  tmp(k, atts) {
    const { M } = k;
    // TMP: a boxy polymer receiver, the bolt inside, a front grip moulded on.
    k.box(0.05, 0.07, 0.26, M.poly, 0, 0.005, -0.03);
    const bolt = k.group(0, 0.045, 0.04);
    k.box(0.02, 0.012, 0.04, M.metal, 0, 0, 0, 0, 0, 0, bolt); // charging handle
    k.cyl(0.012, 0.05, M.metal, 0, 0.012, -0.185, 6);
    k.box(0.034, 0.09, 0.035, M.poly, 0, -0.08, -0.12, 0.12); // front grip
    return machinePistolGun(k, atts, { slide: bolt, front: -0.21, gripZ: 0.04, gripH: 0.1, magLen: 0.13, sightY: 0.056, fore: V(-0.015, -0.11, -0.12), mount: { z: -0.03, y: 0.04 }, irons: { rear: 0.08, front: -0.14, base: 0.039 } });
  },
  mp9(k, atts) {
    const { M } = k;
    // MP9: the TMP's descendant with a top rail and a side-folding stock along the right.
    k.box(0.05, 0.07, 0.26, M.poly, 0, 0.005, -0.03);
    k.rail(-0.15, 0.08, 0.04);
    const bolt = k.group(0, 0.03, 0.09);
    k.box(0.024, 0.012, 0.03, M.metal, 0, 0, 0, 0, 0, 0, bolt);
    k.cyl(0.012, 0.05, M.metal, 0, 0.012, -0.185, 6);
    k.box(0.034, 0.09, 0.035, M.poly, 0, -0.08, -0.12, 0.12);
    k.box(0.012, 0.03, 0.2, M.metal, 0.034, -0.01, 0.02); // folded stock
    k.box(0.014, 0.07, 0.016, M.metal, 0.034, -0.035, -0.08);
    return machinePistolGun(k, atts, { slide: bolt, front: -0.21, gripZ: 0.04, gripH: 0.1, magLen: 0.13, sightY: 0.066, fore: V(-0.015, -0.11, -0.12), mount: { z: -0.04, y: 0.052 }, irons: { rear: 0.06, front: -0.13, base: 0.052 } });
  },
  skorpion(k, atts) {
    const { M } = k;
    // Skorpion vz. 61: a long slim receiver, the magazine ahead of the trigger, a wire stock folded
    // over the top and a wooden grip.
    k.box(0.04, 0.05, 0.27, M.body, 0, 0.0, -0.04);
    k.cyl(0.011, 0.06, M.metal, 0, 0.0, -0.205, 6);
    const bolt = k.group(0, 0.006, 0.02);
    k.box(0.05, 0.01, 0.014, M.metal, 0, 0, 0, 0, 0, 0, bolt); // cocking knobs both sides
    k.box(0.008, 0.008, 0.25, M.metal, 0.016, 0.034, -0.02); // wire stock, folded
    k.box(0.008, 0.008, 0.25, M.metal, -0.016, 0.034, -0.02);
    k.box(0.04, 0.008, 0.02, M.metal, 0, 0.034, -0.145);
    const mag = k.magazine(-0.1, -0.025, atts, (g, l) => k.curvedMag(g, 0.15 * l, 0.024, 0.04, M.metal));
    return machinePistolGun(k, atts, { slide: bolt, front: -0.235, gripZ: 0.07, gripH: 0.1, mag, sightY: 0.05, fore: V(-0.02, -0.09, -0.1), mount: { z: -0.06, y: 0.03 }, irons: { rear: 0.08, front: -0.17, base: 0.024 } });
  },

  gl(k) {
    const { M } = k;
    // The M203 raised: launcher tube under a stub of the host rifle.
    k.box(0.065, 0.085, 0.3, M.metal, 0, 0.08, 0.05);
    k.cyl(0.035, 0.36, M.metal, 0, -0.01, -0.2, 8);
    k.cyl(0.028, 0.005, M.poly, 0, -0.01, -0.382, 8);
    k.cyl(0.04, 0.24, M.poly, 0, 0.08, -0.22, 6); // host handguard
    k.box(0.04, 0.05, 0.08, M.metal, 0, -0.05, 0.0);
    k.box(0.045, 0.12, 0.05, M.poly, 0, -0.1, 0.08, -0.3);
    // Ladder sight flipped up.
    k.box(0.004, 0.07, 0.03, M.metal, 0.045, 0.16, -0.1);
    k.box(0.02, 0.004, 0.004, M.metal, 0.035, 0.18, -0.1);
    return { muzzle: V(0, -0.01, -0.39), sightY: 0.18, adsZ: -0.44, grip: V(0.005, -0.12, 0.09), fore: V(-0.012, -0.06, -0.2), parts: {}, pistol: false };
  },

  knife(k) {
    knifeMesh(k, k.root);
    return { muzzle: V(0, 0, -0.2), sightY: 0, adsZ: -0.4, grip: V(0, -0.05, 0.05), fore: V(0, -0.05, 0.05), parts: {}, pistol: true };
  },
};

/** Pistol / revolver body. */
function pistolGun(k: Kit, atts: readonly string[], o: { slideLen: number; slideH: number; gripH: number; barrelExtra: number; rev: boolean; extra?: (slide: THREE.Object3D, slideLen: number) => void; /** Slide top (slide space) when `extra` builds above slideH / 2. */ top?: number }): GunBuild {
  const { M } = k;
  const dual = atts.includes('dual');
  // Post and notch on the slide (they ride its blowback): three ivory dots, plain black on the revolver.
  const top = o.top ?? (o.rev ? 0.031 : o.slideH / 2);
  const sy = top + 0.011; // slide space; the slide sits 0.02 up
  const zc = o.rev ? -0.02 : 0;
  const one = (parent: THREE.Object3D) => {
    const slide = k.group(0, 0.02, -0.05, parent);
    if (o.rev) {
      k.box(0.036, 0.035, o.slideLen, M.body, 0, 0, -0.02, 0, 0, 0, slide);
      k.box(0.012, 0.014, o.slideLen * 0.9, M.body, 0, 0.024, -0.03, 0, 0, 0, slide); // vent rib
      k.box(0.026, 0.02, o.slideLen * 0.85, M.metal, 0, -0.026, -0.04, 0, 0, 0, slide); // ejector shroud
    } else {
      k.box(0.038, o.slideH, o.slideLen, M.body, 0, 0, 0, 0, 0, 0, slide);
      for (let i = 0; i < 4; i++) k.box(0.04, o.slideH * 0.7, 0.004, M.poly, 0, 0, o.slideLen / 2 - 0.02 - i * 0.012, 0, 0, 0, slide);
    }
    o.extra?.(slide, o.slideLen);
    k.box(0.034, 0.028, o.slideLen * 0.72, M.metal, 0, -0.012, -0.03, 0, 0, 0, parent); // frame
    k.box(0.034, o.gripH, 0.055, M.furn, 0, -0.025 - o.gripH / 2, 0.04, 0.22, 0, 0, parent);
    k.box(0.01, 0.02, 0.05, M.metal, 0, -0.04, -0.03, 0, 0, 0, parent);
    const front = -0.05 - o.slideLen / 2;
    k.notchRear(zc + o.slideLen / 2 - 0.012, sy, top - 0.002, !o.rev, slide);
    k.dotFront(zc - o.slideLen / 2 + 0.008, sy, top - 0.002, o.rev ? null : 'ivory', slide);
    let cylinder: THREE.Object3D | undefined;
    if (o.rev) {
      cylinder = k.group(0, 0.0, 0.0, parent);
      k.cyl(0.03, 0.06, M.metal, 0, 0, 0, 6, cylinder);
      k.box(0.03, 0.03, 0.05, M.metal, 0, 0.02, 0.06, 0, 0, 0, parent); // hammer area
    }
    if (atts.includes('extmag') && !o.rev) k.box(0.028, 0.05, 0.045, M.metal, 0, -0.03 - o.gripH, 0.06, 0.22, 0, 0, parent);
    return { slide, cylinder, front };
  };
  const a = one(k.root);
  let offhand: THREE.Object3D | undefined;
  if (dual) {
    offhand = k.group(-0.3, 0, 0);
    one(offhand);
  }
  let sightY = 0.02 + sy;
  let adsZ = -0.36;
  let tip = a.front;
  if (atts.includes('acog')) {
    const opt = k.optic(atts, -0.04, 0.045);
    if (opt) ({ sightY, adsZ } = opt);
  }
  if (atts.includes('suppressor')) tip = k.suppressor(tip, 0.02, 0.018, 0.14);
  return { muzzle: V(0, 0.02, tip), sightY, adsZ, grip: V(0, -0.085, 0.06), fore: V(-0.03, -0.075, 0.02), parts: { slide: a.slide, cylinder: a.cylinder, offhand }, pistol: true, noAds: dual };
}

/**
 * Machine pistol tail: the grip (with the magazine in it unless the body hung its own, as the
 * Skorpion does), red dot, suppressor, and Akimbo (one-handed, no ADS pose: the left hand holds the
 * mirrored copy the Pack-a-Punch dual wield draws).
 */
function machinePistolGun(k: Kit, atts: readonly string[], o: { slide: THREE.Object3D; front: number; gripZ: number; gripH: number; magLen?: number; mag?: THREE.Group; sightY: number; fore?: THREE.Vector3; mount: { z: number; y: number }; /** Iron sights (root space z / base y); `onSlide` builds them on the slide group. */ irons: { rear: number; front: number; base: number; onSlide?: boolean } }): GunBuild {
  const { M } = k;
  // A plain black notch and a red fibre front, folded away under the red dot.
  if (!hasOptic(atts)) {
    const p = o.irons.onSlide ? o.slide : k.root;
    const at = p === k.root ? new THREE.Vector3() : p.position;
    k.notchRear(o.irons.rear - at.z, o.sightY - at.y, o.irons.base - at.y, false, p);
    k.dotFront(o.irons.front - at.z, o.sightY - at.y, o.irons.base - at.y, 'fibre', p);
  }
  k.box(0.034, o.gripH, 0.05, M.furn, 0, -0.025 - o.gripH / 2, o.gripZ, 0.2);
  k.box(0.01, 0.022, 0.05, M.metal, 0, -0.04, o.gripZ - 0.06); // trigger guard
  const mag = o.mag ?? k.magazine(o.gripZ + 0.012, -0.02 - o.gripH * 0.6, atts, (g, l) => k.straightMag(g, (o.magLen ?? 0.12) * l * 0.55, 0.026, 0.04, M.metal, 0.2));
  let sightY = o.sightY;
  let adsZ = -0.38;
  const opt = k.optic(atts, o.mount.z, o.mount.y);
  if (opt) ({ sightY, adsZ } = opt);
  const tip = atts.includes('suppressor') ? k.suppressor(o.front, 0.012, 0.018, 0.14) : o.front;
  const akimbo = atts.includes('akimbo');
  return { muzzle: V(0, 0.012, tip), sightY, adsZ, grip: V(0, -0.085, o.gripZ + 0.02), fore: o.fore ?? V(-0.03, -0.075, 0.02), parts: { slide: o.slide, mag }, pistol: true, noAds: akimbo, oneHand: akimbo };
}

/** A combat knife (blade along -z) into `parent`. */
export function knifeMesh(k: Kit, parent: THREE.Object3D): void {
  const { M } = k;
  k.box(0.008, 0.035, 0.17, M.steel, 0, 0.0, -0.1, 0, 0, 0, parent);
  k.box(0.004, 0.012, 0.04, M.steel, 0, 0.012, -0.2, 0.5, 0, 0, parent);
  k.box(0.04, 0.05, 0.012, M.metal, 0, 0.0, -0.01, 0, 0, 0, parent);
  k.box(0.026, 0.032, 0.1, M.poly, 0, -0.002, 0.05, 0, 0, 0, parent);
}

/** A tomahawk (handle along +y, blade forward along -z at the top) into `parent`. */
export function tomahawkMesh(k: Kit, parent: THREE.Object3D): void {
  const { M } = k;
  k.box(0.022, 0.3, 0.026, M.wood, 0, 0.08, 0, 0, 0, 0, parent);
  k.box(0.012, 0.07, 0.11, M.metal, 0, 0.2, -0.04, 0, 0, 0, parent);
  k.box(0.008, 0.09, 0.03, M.steel, 0, 0.2, -0.105, 0, 0, 0, parent);
  k.box(0.016, 0.03, 0.04, M.metal, 0, 0.205, 0.035, 0, 0, 0, parent);
}

/** A grenade in the hand (frag body). */
export function grenadeMesh(k: Kit, parent: THREE.Object3D, mat: THREE.Material): void {
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), mat);
  m.scale.set(1, 1.25, 1);
  parent.add(m);
  k.box(0.02, 0.02, 0.02, k.M.metal, 0, 0.05, 0, 0, 0, 0, parent);
  k.box(0.008, 0.05, 0.012, k.M.metal, 0.018, 0.03, 0, 0, 0, 0.3, parent);
}
