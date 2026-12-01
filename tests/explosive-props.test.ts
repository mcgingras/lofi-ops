/**
 * Exploding cars and barrels (MapData.explosives): a grenade close enough sets one off, its own
 * blast hurts players around it and is credited to the thrower, neighbours chain, a far blast or
 * one behind a wall doesn't, and wrecks come back at the next match.
 */
import { afterEach, describe, expect, it } from 'vitest';
import weaponsFeature, { explode } from '../src/server/features/weapons/index';
import { resetProps, wreckedProps } from '../src/server/features/weapons/explosives';
import { Lobby } from '../src/server/lobby';
import type { PlayerState } from '../src/server/player';
import type { Room } from '../src/server/room';
import { Store } from '../src/server/store';
import { TICK_DT } from '../src/shared/constants';
import { EQUIPMENT_BY_ID, EXPLOSIVE_PROPS } from '../src/shared/defs/equipment';
import { getMapData } from '../src/shared/defs/maps';
import { createMoveState } from '../src/shared/movement';

const FRAG = EQUIPMENT_BY_ID.get('frag')!;

let store: Store | undefined;
let lobby: Lobby | undefined;
afterEach(() => {
  lobby?.shutdown();
  store?.close();
  lobby = store = undefined;
});
function setup(map: string): Room {
  store = new Store(':memory:');
  lobby = new Lobby({ store, features: [weaponsFeature], log: () => {}, autoTick: false });
  return lobby.createRoom({ mode: 'tdm', map, closeWhenEmpty: false });
}
function body(room: Room, team: 0 | 1, x: number, z: number): PlayerState {
  const p = room.addBot({ team });
  if (!p.alive) room.spawn(p);
  p.move = { ...createMoveState(x, 0, z), onGround: true };
  p.brain = { think: (_r, self) => ({ buttons: 0, yaw: self.yaw, pitch: 0, weaponSlot: 0 }) };
  return p;
}
const steps = (room: Room, s: number) => {
  for (let i = 0; i < Math.round(s / TICK_DT); i++) room.step();
};
/** Nuketown's car across the street stub (along x, centred on 1.0, 13.9). */
const streetCar = () => getMapData('nuketown').explosives!.findIndex((e) => e.kind === 'car' && e.min.x < 1 && e.max.x > 1 && e.min.z < 13.9 && e.max.z > 13.9);

describe('exploding props', () => {
  it('every map with cars or barrels tags them', () => {
    for (const id of ['nuketown', 'hanoi', 'estate', 'rust', 'afghan', 'highrise', 'launch']) expect(getMapData(id).explosives?.length, id).toBeGreaterThan(0);
    expect(streetCar()).toBeGreaterThanOrEqual(0);
  });

  it('a frag next to a car sets it off: its blast hurts players round it, credited to the thrower', () => {
    const room = setup('nuketown');
    const i = streetCar();
    const car = room.map.explosives![i]!;
    const thrower = body(room, 0, 1, 2);
    // An enemy on the far side of the car, out of the frag's reach (6.5 m) but in the car's.
    const victim = body(room, 1, 1, car.max.z + 4.5);
    const hits: { weapon: string; attacker: string | null }[] = [];
    room.bus.on('damage', (e) => e.victim === victim && hits.push({ weapon: e.weapon, attacker: e.attacker?.id ?? null }));
    explode(room, { x: 1, y: 0, z: car.min.z - 1.5 }, FRAG, thrower.id);
    expect(wreckedProps(room)).toEqual([i]);
    expect(hits).toEqual([]);
    steps(room, EXPLOSIVE_PROPS.car.delay + 0.1);
    expect(hits).toEqual([{ weapon: EXPLOSIVE_PROPS.car.weapon, attacker: thrower.id }]);
    // A wreck doesn't go up again.
    hits.length = 0;
    explode(room, { x: 1, y: 0, z: car.min.z - 0.5 }, FRAG, thrower.id);
    steps(room, 1);
    expect(hits).toEqual([]);
  });

  it('a frag far from the car leaves it alone', () => {
    const room = setup('nuketown');
    const car = room.map.explosives![streetCar()]!;
    explode(room, { x: 1, y: 0, z: car.min.z - 5.5 }, FRAG, null);
    steps(room, 1);
    expect(wreckedProps(room)).toEqual([]);
  });

  it('barrels set each other off, and everything comes back at the next match', () => {
    const room = setup('rust');
    const ex = room.map.explosives!;
    // Two barrels side by side.
    const a = ex.findIndex((e, j) => ex.some((f, k) => k !== j && Math.hypot(f.min.x - e.min.x, f.min.z - e.min.z) < 1.5));
    const e = ex[a]!;
    explode(room, { x: e.min.x - 1.0, y: 0, z: (e.min.z + e.max.z) / 2 }, FRAG, null);
    steps(room, 1);
    expect(wreckedProps(room).length).toBeGreaterThanOrEqual(2);
    resetProps(room);
    expect(wreckedProps(room)).toEqual([]);
  });
});
