/**
 * Exploding cars and barrels (MapData.explosives): every explosion (`weapons.detonated`, including
 * another prop going up) wears down the hit points of the props it reaches; at 0 the prop blows up
 * with its own blast, credited to whoever set it off. Wrecks stay for the match and come back at
 * the next match or S&D round.
 */
import { EXPLOSIVE_PROPS } from '../../../shared/defs/equipment';
import type { Vec3 } from '../../../shared/math';
import type { Explosive } from '../../../shared/maps/types';
import type { PlayerState } from '../../player';
import type { Room } from '../../room';

interface PropState {
  hp: number;
  gone: boolean;
}

const rooms = new WeakMap<Room, PropState[]>();

function statesOf(room: Room): PropState[] {
  let s = rooms.get(room);
  if (!s) rooms.set(room, (s = fresh(room)));
  return s;
}

const fresh = (room: Room): PropState[] => (room.map.explosives ?? []).map((e) => ({ hp: EXPLOSIVE_PROPS[e.kind].hp, gone: false }));

/** Indices of the props that are wrecks. */
export function wreckedProps(room: Room): number[] {
  const out: number[] = [];
  statesOf(room).forEach((s, i) => s.gone && out.push(i));
  return out;
}

/** Put every prop back (new match, new S&D round). */
export function resetProps(room: Room): void {
  const had = wreckedProps(room).length > 0;
  rooms.set(room, fresh(room));
  if (had) room.sendFeature(null, 'weapons.props', { gone: [] });
}

/** Closest point of a prop's box to `c`. */
function closest(e: Explosive, c: Vec3): Vec3 {
  return { x: Math.max(e.min.x, Math.min(e.max.x, c.x)), y: Math.max(e.min.y, Math.min(e.max.y, c.y)), z: Math.max(e.min.z, Math.min(e.max.z, c.z)) };
}

/** Where a prop's own blast goes off: just over its top, in the middle. */
export function propBlastCenter(e: Explosive): Vec3 {
  return { x: (e.min.x + e.max.x) / 2, y: e.max.y + 0.3, z: (e.min.z + e.max.z) / 2 };
}

/** An explosion at `c` (radius, damage max..min) by `by`: hurt the props it reaches. */
export function blastProps(room: Room, c: Vec3, radius: number, max: number, min: number, by: PlayerState | null): void {
  const defs = room.map.explosives;
  if (!defs?.length || max <= 0) return;
  const states = statesOf(room);
  defs.forEach((e, i) => {
    const s = states[i]!;
    if (s.gone) return;
    const p = closest(e, c);
    const d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z);
    if (d > radius) return;
    // Walls in the way stop it (aim a hair short of the prop's own surface).
    if (d > 0.3) {
      const k = (d - 0.1) / d;
      const to = { x: c.x + (p.x - c.x) * k, y: c.y + (p.y - c.y) * k, z: c.z + (p.z - c.z) * k };
      if (!room.world.lineOfSight(c, to, 'bullets')) return;
    }
    s.hp -= max + (min - max) * (d / radius);
    if (s.hp > 0) return;
    s.gone = true;
    const def = EXPLOSIVE_PROPS[e.kind];
    room.schedule(def.delay, () => {
      if (statesOf(room)[i] !== s) return; // reset in between
      const at = propBlastCenter(e);
      room.sendFeature(null, 'weapons.propboom', { i, x: at.x, y: at.y, z: at.z });
      room.radiusDamage(at, def.radius, def.max, def.min, { attacker: by, weapon: def.weapon, means: 'explosive', hitSelf: true });
      // Other props, killstreak hardware: a chain reaction.
      room.bus.emit('weapons.detonated', { player: by, equipment: def.weapon, effect: 'prop', ...at, radius: def.radius, max: def.max, min: def.min });
    });
  });
}

export function wireExplosives(room: Room): void {
  room.bus.on('weapons.detonated', (e) => blastProps(room, e, e.radius, e.max, e.min, e.player));
  room.bus.on('matchStart', () => resetProps(room));
  room.bus.on('modes.roundStart', () => resetProps(room));
  room.bus.on('playerJoin', ({ player }) => {
    const gone = wreckedProps(room);
    if (gone.length) room.sendFeature(player, 'weapons.props', { gone });
  });
}
