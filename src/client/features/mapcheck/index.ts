/**
 * Map explorer (owner: mapcheck; server in src/server/features/mapcheck). Menu > Map Explorer >
 * pick a map: an empty room with no bots, no timer and no damage. In it, N flags a problem: it
 * grabs a screenshot of the current view, asks what's wrong, and saves the note with where you
 * stand and look (POST /api/map-notes). Flagged spots show as numbered markers.
 */
import * as THREE from 'three';
import { MAPS } from '../../../shared/defs/maps';
import type { MapNote, NewMapNote } from '../../../shared/defs/mapcheck';
import type { Match } from '../../game/match';
import { h } from '../../menus/dom';
import { net } from '../../net';
import { onFeature, registerHudWidget, registerMatchHook, registerMenuItem, registerScreen } from '../../registry';
import { navigate } from '../../router';

let match: Match | null = null;
/** Map id while we're in an explore room. */
let exploring: string | null = null;
let notes: MapNote[] = [];
let overlay: HTMLElement | null = null;
let flash: { text: string; until: number } | null = null;
/** Set by N: the next frame hook asks for a screenshot right after that frame renders. */
let shotWanted: ((jpeg: string | null) => void) | null = null;

async function loadNotes(map: string): Promise<void> {
  try {
    const res = await fetch(`/api/map-notes?map=${encodeURIComponent(map)}`);
    if (res.ok && exploring === map) notes = ((await res.json()) as { notes: MapNote[] }).notes;
  } catch {
    // offline: markers just stay empty
  }
}

onFeature('mapcheck.explore', ({ map }) => {
  exploring = map;
  notes = [];
  void loadNotes(map);
});

registerMatchHook('mapcheck', {
  start(m) {
    match = m;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyN' || !exploring || overlay || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      openFlag(m);
    };
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
      closeOverlay(m);
      match = null;
      exploring = null;
      notes = [];
    };
  },
  frame() {
    const want = shotWanted;
    if (!want || !match) return;
    shotWanted = null;
    const canvas = match.renderer.canvas;
    // The frame renders right after the hooks, in this same task; a microtask runs after it and
    // before the browser clears the drawing buffer.
    queueMicrotask(() => {
      try {
        want(canvas.toDataURL('image/jpeg', 0.85));
      } catch {
        want(null);
      }
    });
  },
});

function eye(m: Match): { pos: [number, number, number]; yaw: number; pitch: number } {
  const p = m.renderer.cam.position;
  const r = (v: number) => Math.round(v * 100) / 100;
  return { pos: [r(p.x), r(p.y), r(p.z)], yaw: r(m.controls.yaw), pitch: r(m.controls.pitch) };
}

function closeOverlay(m: Match): void {
  overlay?.remove();
  overlay = null;
  m.controls.enabled = true;
}

function openFlag(m: Match): void {
  const map = exploring!;
  const where = eye(m);
  const shot = new Promise<string | null>((resolve) => (shotWanted = resolve));
  m.controls.releaseLock();
  m.controls.enabled = false;

  const img = h('img', { style: 'width:100%;image-rendering:pixelated;border:1px solid var(--line);display:block;min-height:60px;background:#000' });
  void shot.then((d) => d && img.setAttribute('src', d));
  const text = h('textarea', { rows: '3', placeholder: 'What is wrong here? e.g. "can see through this wall", "stuck on the stairs", "floating crate"', style: 'width:100%;box-sizing:border-box;font:inherit;background:#111;color:var(--paper);border:1px solid var(--line);padding:8px;resize:vertical' });
  const status = h('div', { class: 'lf-status', role: 'status' });
  const save = h('button', { class: 'lf-btn primary', type: 'button' }, 'Save', h('small', {}, 'Enter'));
  const cancel = h('button', { class: 'lf-btn', type: 'button' }, 'Cancel', h('small', {}, 'Esc'));

  const submit = async () => {
    const t = text.value.trim();
    if (!t) return text.focus();
    save.setAttribute('disabled', '');
    status.textContent = 'Saving...';
    const body: NewMapNote & { image?: string } = { map, text: t, ...where, by: net.profile?.name };
    const jpeg = await shot;
    if (jpeg) body.image = jpeg;
    try {
      const res = await fetch('/api/map-notes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const out = (await res.json()) as MapNote | { error: string };
      if (!res.ok || 'error' in out) throw new Error('error' in out ? out.error : `HTTP ${res.status}`);
      notes.push(out);
      flash = { text: `Saved problem #${notes.length}`, until: performance.now() + 2500 };
      closeOverlay(m);
    } catch (err) {
      status.textContent = `Could not save: ${err instanceof Error ? err.message : String(err)}`;
      save.removeAttribute('disabled');
    }
  };
  save.addEventListener('click', () => void submit());
  cancel.addEventListener('click', () => closeOverlay(m));
  text.addEventListener('keydown', (e) => {
    e.stopPropagation(); // typing must not reach the game's key handlers
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeOverlay(m);
    }
  });
  text.addEventListener('keyup', (e) => e.stopPropagation());

  overlay = h(
    'div',
    { class: 'lf-panel', style: 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,92vw);z-index:50;display:flex;flex-direction:column;gap:10px;background:rgba(12,11,8,0.94)' },
    h('div', { class: 'lf-h2', style: 'margin:0' }, `Flag a problem · ${MAPS.find((x) => x.id === map)?.name ?? map}`),
    img,
    h('div', { class: 'lf-hint' }, `Position ${where.pos.join(', ')} · facing ${Math.round(((where.yaw * 180) / Math.PI) % 360)}°`),
    text,
    h('div', { class: 'lf-row' }, save, cancel),
    status,
  );
  document.body.append(overlay);
  setTimeout(() => text.focus(), 0);
}

// ---------------------------------------------------------------------------------------------
// HUD: banner + numbered markers on flagged spots
// ---------------------------------------------------------------------------------------------

const v = new THREE.Vector3();
registerHudWidget(
  'mapcheck',
  (g, w, hgt) => {
    const m = match;
    if (!m || !exploring) return;
    const u = Math.max(1, Math.round(hgt / 180));
    g.save();
    g.font = `${5 * u}px monospace`;
    g.textBaseline = 'top';
    // Bottom centre, clear of the score box, minimap and ammo.
    const banner = `EXPLORE · N = flag a problem · ${notes.length} flagged`;
    const bw = g.measureText(banner).width + 6 * u;
    const by = hgt - 22 * u;
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fillRect((w - bw) / 2, by, bw, 8 * u);
    g.fillStyle = '#ffd34d';
    g.textAlign = 'center';
    g.fillText(banner, w / 2, by + 1.5 * u);
    g.textAlign = 'left';
    if (flash && performance.now() < flash.until) {
      g.textAlign = 'center';
      g.fillStyle = '#9dff8a';
      g.fillText(flash.text, w / 2, hgt * 0.62);
      g.textAlign = 'left';
    }
    const cam = m.renderer.cam;
    notes.forEach((n, i) => {
      // The spot is in front of where the note was taken (2 m along the look direction).
      const cp = Math.cos(n.pitch);
      v.set(n.pos[0] - Math.sin(n.yaw) * cp * 2, n.pos[1] + Math.sin(n.pitch) * 2, n.pos[2] - Math.cos(n.yaw) * cp * 2);
      const dist = v.distanceTo(cam.position);
      v.project(cam);
      if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) return;
      const x = ((v.x + 1) / 2) * w;
      const y = ((1 - v.y) / 2) * hgt;
      const s = 4 * u;
      g.fillStyle = 'rgba(255,70,50,0.9)';
      g.beginPath();
      g.moveTo(x, y - s);
      g.lineTo(x + s, y);
      g.lineTo(x, y + s);
      g.lineTo(x - s, y);
      g.closePath();
      g.fill();
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.fillText(`#${i + 1}`, x, y + s + u);
      if (dist < 12) g.fillText(n.text.length > 28 ? `${n.text.slice(0, 27)}…` : n.text, x, y + s + 8 * u);
      g.textAlign = 'left';
    });
    g.restore();
  },
  40,
);

// ---------------------------------------------------------------------------------------------
// Menu: pick a map
// ---------------------------------------------------------------------------------------------

registerScreen('mapcheck', (root) => {
  const status = h('div', { class: 'lf-status', role: 'status' });
  const go = async (map: string, btn: HTMLElement) => {
    btn.setAttribute('disabled', '');
    status.textContent = 'Loading map...';
    try {
      const { roomId } = await net.rpc('mapcheck.explore', { map });
      navigate('match', { room: roomId });
    } catch (err) {
      status.textContent = err instanceof Error ? err.message : 'could not start';
      btn.removeAttribute('disabled');
    }
  };
  const buttons = MAPS.map((m) => {
    const b = h('button', { class: 'lf-btn', type: 'button' }, m.name, h('small', {}, m.size ?? ''));
    b.addEventListener('click', () => void go(m.id, b));
    return b;
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'Escape') navigate('menu');
  };
  addEventListener('keydown', onKey);
  root.append(
    h(
      'div',
      { class: 'lf-page lf-bg' },
      h('h2', { class: 'lf-h2' }, 'Map Explorer'),
      h('div', { class: 'lf-hint' }, 'Walk any map alone: no bots, no timer, no damage. Press ', h('kbd', {}, 'N'), ' to flag a problem; it saves a screenshot and where you stand.'),
      h('div', { class: 'lf-panel', style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px' }, ...buttons),
      h('div', { class: 'lf-row' }, h('button', { class: 'lf-btn', type: 'button', onclick: () => navigate('menu') }, 'Back')),
      status,
    ),
  );
  buttons[0]?.focus();
  return () => removeEventListener('keydown', onKey);
});

registerMenuItem({ id: 'mapcheck.explore', label: 'Map Explorer', hint: 'Walk a map, flag problems', order: 80, action: () => navigate('mapcheck') });
