/**
 * Dev-only sight lab (open /sights.html on the Vite server): every gun at full ADS, drawn by the
 * real viewmodel builders with the in-game viewmodel camera (58 deg, 0.01 near) at the game's
 * 640x360 internal resolution, over a man-sized target at 25 m framed by the weapon's ADS zoom.
 * The cyan tick marks the true aim point (screen centre).
 *
 * Query: ?gun=ak47,m16 picks guns (default: all), ?scale=2 upscales each tile, ?mark=0 hides the
 * centre tick, ?atts=reddot fits attachments, ?save=<url> POSTs each tile's PNG to that URL.
 */
import * as THREE from 'three';
import '../render/shader';
import { buildViewmodel } from '../render/models/viewmodels';
import { setDynLight } from '../render/shader';
import { WEAPONS } from '../../shared/defs/weapons';
import '../features/weapons/textures';
import '../features/weapons/viewmodels';
import '../features/weapons/launchers/models';

import.meta.glob('../render/recipes/*.ts', { eager: true });

const W = 640;
const H = 360;
const q = new URLSearchParams(location.search);
const scale = Number(q.get('scale') ?? 1);
const mark = q.get('mark') !== '0';
const atts = (q.get('atts') ?? '').split(',').filter(Boolean);
const saveUrl = q.get('save');
const pick = (q.get('gun') ?? '').split(',').filter(Boolean);
const guns = WEAPONS.filter((w) => ['ar', 'smg', 'lmg', 'sniper', 'shotgun', 'pistol', 'machinepistol'].includes(w.class) && !w.wonder).filter((w) => !pick.length || pick.includes(w.id) || pick.includes(w.class));

const gl = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
gl.outputColorSpace = THREE.LinearSRGBColorSpace;
gl.setPixelRatio(1);
gl.setClearColor(0x000000, 0);
gl.setSize(W, H, false);
const cam = new THREE.PerspectiveCamera(58, W / H, 0.01, 10);

/** Sky, ground and a 1.8 m soldier 25 m out, chest on the aim point, sized for the world fov / zoom. */
function backdrop(g: CanvasRenderingContext2D, zoom: number) {
  const fov = 70;
  const f = H / 2 / (Math.tan((fov * Math.PI) / 360) / zoom); // px per unit at distance 1
  const px = (m: number) => (m / 25) * f;
  g.fillStyle = '#8fa3ad';
  g.fillRect(0, 0, W, H);
  const horizon = H / 2 + px(1.5);
  g.fillStyle = '#6b6450';
  g.fillRect(0, horizon, W, H - horizon);
  g.fillStyle = '#7a7466';
  g.fillRect(W * 0.62, horizon - px(4), px(6), px(4)); // a wall for contrast
  const cx = W / 2;
  const chest = H / 2; // aim point on the upper chest (1.35 m up)
  const feet = chest + px(1.35);
  g.fillStyle = '#2b2a26';
  g.fillRect(cx - px(0.22), feet - px(1.45), px(0.44), px(0.65)); // torso
  g.fillRect(cx - px(0.2), feet - px(0.8), px(0.17), px(0.8)); // legs
  g.fillRect(cx + px(0.03), feet - px(0.8), px(0.17), px(0.8));
  g.fillRect(cx - px(0.11), feet - px(1.8), px(0.22), px(0.3)); // head
}

async function tile(id: string, model: string, zoom: number, label: string) {
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const g = out.getContext('2d')!;
  backdrop(g, zoom);
  const scene = new THREE.Scene();
  const vm = buildViewmodel(model, atts, 'none');
  vm.group.position.copy(vm.spec.ads);
  scene.add(vm.group);
  vm.spec.animate?.({ dt: 0.016, time: 10, ads: 1, reload: -1, raise: -1, sinceShot: 99, sprint: false, action: null, actionT: 0 });
  setDynLight(vm.mats, [1.0, 0.95, 0.86], 0.12);
  gl.render(scene, cam);
  g.drawImage(gl.domElement, 0, 0);
  if (mark) {
    g.fillStyle = '#00e5ff';
    g.fillRect(W / 2 - 6, H / 2, 4, 1);
    g.fillRect(W / 2 + 3, H / 2, 4, 1);
  }
  g.fillStyle = '#000';
  g.fillRect(0, 0, 160, 14);
  g.fillStyle = '#fff';
  g.font = '11px monospace';
  g.fillText(label, 4, 11);
  const fig = document.createElement('figure');
  const view = document.createElement('canvas');
  view.width = W * scale;
  view.height = H * scale;
  const vg = view.getContext('2d')!;
  vg.imageSmoothingEnabled = false;
  vg.drawImage(out, 0, 0, W * scale, H * scale);
  fig.append(view);
  document.getElementById('sheet')!.append(fig);
  if (saveUrl) {
    const blob = await new Promise<Blob | null>((r) => out.toBlob(r, 'image/png'));
    if (blob) await fetch(`${saveUrl}?name=${encodeURIComponent(id + (atts.length ? '-' + atts.join('+') : ''))}`, { method: 'POST', body: blob });
  }
}

(async () => {
  for (const w of guns) await tile(w.id, w.model, w.zoom ?? 1.15, `${w.id} (${w.class})`);
  (window as unknown as { __done: boolean }).__done = true;
})();
