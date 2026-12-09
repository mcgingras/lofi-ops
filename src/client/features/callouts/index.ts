/**
 * Client "callouts" feature (auto-imported): your soldier's voice lines. "Frag out!" on your own
 * throws, "Reloading!", "Grenade!" when an enemy grenade lands close enough to hurt, and the squad
 * calling killstreaks as they go live ("Enemy R C X D incoming!", "Friendly Spy Plane online.").
 * Lines and the throttle: lines.ts. Speech: voice.ts. Toggle: Settings > Audio.
 */
import { NADE_ENTITY } from '../../../shared/defs/equipment';
import { onFeature, registerMatchHook } from '../../registry';
import { friendly } from '../killstreaks/store';
import { grenadeDangers, type DangerNade } from '../weapons/danger';
import { GRENADE, RELOAD, streakCallout, throwCallout } from './lines';
import { hush, say } from './voice';

/** The running match's per-frame check (set in start, cleared on leave). */
let hookState: { frame(): void } | null = null;

registerMatchHook('callouts', {
  start(m) {
    let wasReloading = false;
    const warned = new Set<number>();
    const offs = [
      onFeature('weapons.throw', (d) => {
        if (d.p === m.myId) say(throwCallout(d.e));
      }),
      onFeature('killstreaks.called', (d) => {
        const side = d.owner === m.myId ? 'mine' : friendly(d.owner, d.team) ? 'friendly' : 'enemy';
        say(streakCallout(d.id, side));
      }),
    ];
    hookState = {
      frame() {
        const reloading = m.alive && m.reloadProgress() >= 0;
        if (reloading && !wasReloading) say(RELOAD);
        wasReloading = reloading;

        const snap = m.net.lastSnap;
        if (!snap || !m.alive) return;
        const nades: (DangerNade & { id: number })[] = [];
        const live = new Set<number>();
        for (const e of snap.ents) {
          if (e.kind !== NADE_ENTITY) continue;
          live.add(e.id);
          // Your own grenades don't get a shout (you just threw them); enemies' do, once each.
          if (!e.owner || e.owner === m.myId || warned.has(e.id)) continue;
          nades.push({ id: e.id, x: e.x, y: e.y, z: e.z, equip: String(e.s?.e ?? ''), owner: e.owner, stuckTo: typeof e.s?.p === 'string' ? e.s.p : null });
        }
        for (const id of warned) if (!live.has(id)) warned.delete(id);
        if (!nades.length) return;
        const cam = m.renderer.cam.position;
        for (const n of nades) {
          if (!grenadeDangers([n], { x: cam.x, y: cam.y, z: cam.z, yaw: m.yaw, id: m.myId, canHurt: (o) => !!o && m.isEnemy(o) }).length) continue;
          warned.add(n.id);
          say(GRENADE);
          break;
        }
      },
    };
    return () => {
      offs.forEach((f) => f());
      hookState = null;
      hush();
    };
  },
  frame() {
    hookState?.frame();
  },
});
