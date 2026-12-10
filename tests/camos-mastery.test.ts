/**
 * The Mastery camo ladder: defs, the per-gun unlock rules (each tier, Aurora needs all four, Prism
 * counts guns with Aurora), which guns it fits, the store / Create-a-Class data, the tracker's new
 * per-weapon stats (doubles, fives) and unlock popups, and the save / setCamo RPCs and spawn check.
 */
import { afterEach, describe, expect, it } from 'vitest';
import type { WebSocket } from 'ws';
import { registerWeaponBehavior } from '../src/server/combat';
import economy from '../src/server/features/economy/index';
import frontend from '../src/server/features/frontend/index';
import progression from '../src/server/features/progression/index';
import type { Feature, ServerApi } from '../src/server/feature';
import { Lobby } from '../src/server/lobby';
import { registerMode } from '../src/server/modes/index';
import type { PlayerState } from '../src/server/player';
import type { Room } from '../src/server/room';
import { RpcRegistry } from '../src/server/rpc';
import { Session } from '../src/server/session';
import { Store } from '../src/server/store';
import { TICK_DT } from '../src/shared/constants';
import { camoFitsWeapon, camosOpenedSince, gunsWithCamo, masteryCamoProgress, openCamosOn, weaponCamoProgress, weaponCamoUnlocked } from '../src/shared/defs/camo-unlocks';
import { CAMO_BY_ID, CAMOS, GLOBAL_CAMOS, MASTERY_CAMOS } from '../src/shared/defs/camos';
import { canUseCamo, enforceLoadout, keyOf, purchase, storeCatalog } from '../src/shared/defs/store';
import { LOADOUT_WEAPONS, WEAPON_BY_ID, WEAPONS } from '../src/shared/defs/weapons';
import { itemLock, validateLoadout } from '../src/shared/frontend/loadout-rules';
import { masteryCamoCountLabel, masteryCamoSummary, storeGun, storeGunGroups } from '../src/shared/frontend/store-browse';
import { cloneLoadout, DEFAULT_LOADOUTS, type Loadout } from '../src/shared/loadout';
import { newProfile, type Profile } from '../src/shared/profile';
import { decodeServerMsg, type ServerMsg } from '../src/shared/protocol';

const LADDER = ['mastery_oxide', 'mastery_static', 'mastery_ember', 'mastery_nightglass', 'mastery_aurora', 'mastery_prism'];
const FOUR = LADDER.slice(0, 4);

const profileWith = (stats: Record<string, number> = {}, level = 10): Profile => {
  const p = newProfile('p1', 'Tester');
  p.level = level;
  Object.assign(p.stats, stats);
  return p;
};
/** The full record for Aurora on a gun (each of the four tiers exactly met). */
const masterStats = (weapon: string): Record<string, number> => ({ [`weapon.${weapon}.kills`]: 150, [`weapon.${weapon}.headshots`]: 75, [`weapon.${weapon}.doubles`]: 25, [`weapon.${weapon}.fives`]: 10 });
const fitting = LOADOUT_WEAPONS.filter((w) => camoFitsWeapon(CAMO_BY_ID.get('mastery_oxide')!, w)).map((w) => w.id);
/** Aurora on `n` fitting guns other than `except`. */
const auroraOn = (n: number, except = 'ak47') => Object.assign({}, ...fitting.filter((id) => id !== except).slice(0, n).map(masterStats)) as Record<string, number>;

describe('Mastery defs', () => {
  it('are the six-tier ladder, its own collection, never sold', () => {
    expect(MASTERY_CAMOS.map((c) => c.id)).toEqual(LADDER);
    expect(MASTERY_CAMOS.map((c) => c.name)).toEqual(['Oxide', 'Static', 'Ember', 'Nightglass', 'Aurora', 'Prism']);
    for (const c of MASTERY_CAMOS) {
      expect(c.collection).toBe('mastery');
      expect(CAMO_BY_ID.get(c.id)).toBe(c);
      expect(CAMOS).toContain(c);
      expect(GLOBAL_CAMOS).not.toContain(c);
      expect(c.recipe?.pattern).toBe(c.id.replace('mastery_', ''));
    }
    expect(storeCatalog().some((i) => i.id.startsWith('mastery_'))).toBe(false);
    const p = profileWith({}, 60);
    p.codPoints = 1e6;
    expect(purchase(p, keyOf.camo('mastery_prism'))).toEqual({ ok: false, reason: 'unknown' });
  });

  it('animate Ember, Nightglass, Aurora and Prism only', () => {
    expect(MASTERY_CAMOS.filter((c) => c.recipe?.fx).map((c) => c.id)).toEqual(['mastery_ember', 'mastery_nightglass', 'mastery_aurora', 'mastery_prism']);
    expect(CAMOS.filter((c) => c.recipe?.fx && c.collection !== 'mastery')).toEqual([]);
  });
});

describe('Mastery unlock rules', () => {
  const tiers: [string, string, number][] = [
    ['mastery_oxide', 'kills', 150],
    ['mastery_static', 'headshots', 75],
    ['mastery_ember', 'doubles', 25],
    ['mastery_nightglass', 'fives', 10],
  ];
  for (const [id, stat, need] of tiers)
    it(`${id}: ${need} ${stat} with that gun, not one below, not another gun`, () => {
      expect(weaponCamoUnlocked(profileWith({ [`weapon.ak47.${stat}`]: need - 1 }), id, 'ak47')).toBe(false);
      expect(weaponCamoUnlocked(profileWith({ [`weapon.ak47.${stat}`]: need }), id, 'ak47')).toBe(true);
      expect(weaponCamoUnlocked(profileWith({ [`weapon.famas.${stat}`]: need * 4 }), id, 'ak47')).toBe(false);
    });

  it('shows progress and challenge text per tier', () => {
    const p = profileWith({ 'weapon.ak47.kills': 37, 'weapon.ak47.headshots': 12, 'weapon.ak47.doubles': 3, 'weapon.ak47.fives': 1 });
    const rows = masteryCamoProgress(p, 'ak47');
    expect(rows.map((r) => r.progress)).toEqual(['37/150 AK-47 kills', '12/75 AK-47 headshots', '3/25 AK-47 double kills', '1/10 AK-47 five-kill streaks', '0/4 AK-47 Mastery camos', 'Aurora on 0/10 guns']);
    expect(rows.map((r) => r.challenge)).toEqual([
      'Mastery I · 150 kills',
      'Mastery II · 75 headshots',
      'Mastery III · 25 double kills',
      'Mastery IV · 10 five-kill streaks',
      'Mastery · Oxide + Static + Ember + Nightglass',
      'Grand Mastery · Aurora on 10 guns',
    ]);
    expect(rows[0]!.fraction).toBeCloseTo(37 / 150);
    expect(rows.every((r) => !r.unlocked && r.fits)).toBe(true);
  });

  it('Aurora needs all four on that gun', () => {
    const full = masterStats('ak47');
    expect(weaponCamoUnlocked(profileWith(full), 'mastery_aurora', 'ak47')).toBe(true);
    for (const [k, v] of Object.entries(full)) {
      const p = profileWith({ ...full, [k]: v - 1 });
      expect(weaponCamoUnlocked(p, 'mastery_aurora', 'ak47'), k).toBe(false);
      expect(weaponCamoProgress(p, 'mastery_aurora', 'ak47')).toMatchObject({ progress: '3/4 AK-47 Mastery camos', requirements: [{ kind: 'camos', have: 3, need: 4 }] });
    }
    // The four on four different guns don't add up to Aurora anywhere.
    const spread = profileWith({ 'weapon.ak47.kills': 150, 'weapon.famas.headshots': 75, 'weapon.m16.doubles': 25, 'weapon.galil.fives': 10 });
    expect(['ak47', 'famas', 'm16', 'galil'].some((w) => weaponCamoUnlocked(spread, 'mastery_aurora', w))).toBe(false);
  });

  it('Prism counts guns with Aurora (10), then opens on every gun it fits', () => {
    expect(fitting.length).toBeGreaterThan(10);
    const nine = profileWith(auroraOn(9));
    expect(gunsWithCamo(nine, 'mastery_aurora')).toBe(9);
    expect(weaponCamoUnlocked(nine, 'mastery_prism', 'ak47')).toBe(false);
    expect(weaponCamoProgress(nine, 'mastery_prism', 'ak47')).toMatchObject({ progress: 'Aurora on 9/10 guns', fraction: 0.9 });
    const ten = profileWith(auroraOn(10));
    expect(gunsWithCamo(ten, 'mastery_aurora')).toBe(10);
    // ak47 has no record at all, yet Prism is open on it (and on the m1911), not on a launcher.
    expect(weaponCamoUnlocked(ten, 'mastery_aurora', 'ak47')).toBe(false);
    expect(weaponCamoUnlocked(ten, 'mastery_prism', 'ak47')).toBe(true);
    expect(weaponCamoUnlocked(ten, 'mastery_prism', 'm1911')).toBe(true);
    expect(weaponCamoUnlocked(ten, 'mastery_prism', 'rpg')).toBe(false);
    // Stats on a gun Mastery doesn't fit don't count toward Prism.
    const odd = profileWith({ ...auroraOn(9), ...masterStats('rpg'), ...masterStats('raygun') });
    expect(gunsWithCamo(odd, 'mastery_aurora')).toBe(9);
  });

  it('fit only classable primaries and secondaries (no knife, launchers, specials, wonder weapons)', () => {
    const oxide = CAMO_BY_ID.get('mastery_oxide')!;
    for (const id of ['ak47', 'm1911', 'l96a1', 'spas12']) expect(camoFitsWeapon(oxide, WEAPON_BY_ID.get(id)), id).toBe(true);
    for (const id of ['knife', 'rpg', 'm72law', 'raygun', 'thundergun', 'gl']) expect(camoFitsWeapon(oxide, WEAPON_BY_ID.get(id)), id).toBe(false);
    for (const w of WEAPONS) {
      const fits = camoFitsWeapon(oxide, w);
      expect(fits, w.id).toBe((w.slot === 'primary' || w.slot === 'secondary') && !w.wonder && w.class !== 'launcher' && w.class !== 'special');
    }
    expect(weaponCamoProgress(profileWith(masterStats('rpg')), 'mastery_oxide', 'rpg')).toMatchObject({ fits: false, unlocked: false, progress: 'Not for this weapon' });
    // MW2 camos are unchanged: still primaries only.
    expect(camoFitsWeapon(CAMO_BY_ID.get('mw2_desert')!, WEAPON_BY_ID.get('m1911'))).toBe(false);
  });

  it('canUseCamo, itemLock and the spawn check apply the rules', () => {
    const p = profileWith({ 'weapon.ak47.kills': 150, 'weapon.ak47.headshots': 70 });
    expect(canUseCamo(p, 'mastery_oxide', 'ak47')).toBe(true);
    expect(canUseCamo(p, 'mastery_static', 'ak47')).toBe(false);
    expect(canUseCamo(p, 'mastery_oxide', 'famas')).toBe(false);
    expect(itemLock(p, 'camo', 'mastery_static', 'ak47')).toEqual({ unlocked: false, requirement: '70/75 AK-47 headshots' });
    expect(itemLock(p, 'camo', 'mastery_prism', 'ak47')).toEqual({ unlocked: false, requirement: 'Aurora on 0/10 guns' });
    const l = cloneLoadout(DEFAULT_LOADOUTS[0]!);
    l.primary = { weapon: 'ak47', attachments: [], camo: 'mastery_oxide' };
    l.secondary = { ...l.secondary, camo: 'mastery_static' };
    const r = enforceLoadout(p, l);
    expect(r.loadout.primary.camo).toBe('mastery_oxide');
    expect(r.loadout.secondary.camo).toBe('none');
    expect(validateLoadout(p, { ...l, primary: { ...l.primary, camo: 'mastery_static' }, secondary: { ...l.secondary, camo: 'none' } }).problems).toEqual(['Static camo is locked (70/75 AK-47 headshots)']);
  });

  it('openCamosOn / camosOpenedSince list what a change opened', () => {
    const p = profileWith({ ...auroraOn(9), ...masterStats('ak47'), 'weapon.ak47.fives': 9 });
    const before = openCamosOn(p, 'ak47');
    expect([...before]).toEqual(['mastery_oxide', 'mastery_static', 'mastery_ember']);
    p.stats['weapon.ak47.fives'] = 10;
    expect(camosOpenedSince(p, 'ak47', before).map((c) => c.id)).toEqual(['mastery_nightglass', 'mastery_aurora', 'mastery_prism']);
  });
});

describe('store and Camos tab data', () => {
  it('each fitting gun lists the ladder with its progress; Prism shows the account count', () => {
    const p = profileWith({ ...auroraOn(4), 'weapon.ak47.kills': 37 });
    const gun = storeGun(p, 'ak47')!;
    expect(gun.masteryCamos.map((c) => c.camo.id)).toEqual(LADDER);
    expect(gun.masteryCamos[0]!.progress).toBe('37/150 AK-47 kills');
    expect(gun.masteryCamos[5]!.progress).toBe('Aurora on 4/10 guns');
    expect(masteryCamoCountLabel(gun)).toBe('0/6 Mastery camos');
    expect(storeGun(p, 'm1911')!.masteryCamos).toHaveLength(6);
    expect(storeGun(p, 'rpg')?.masteryCamos ?? []).toEqual([]);
    const done = storeGun(p, fitting.find((id) => id !== 'ak47')!)!;
    expect(done.masteryCamosUnlocked).toBe(5);
    const s = masteryCamoSummary(storeGunGroups(p));
    expect(s.map((x) => x.camo.id)).toEqual(LADDER);
    expect(s[4]!.unlocked).toBe(4);
    expect(s[5]).toMatchObject({ unlocked: 0, closest: expect.objectContaining({ progress: 'Aurora on 4/10 guns' }) });
  });
});

// ---------------------------------------------------------------------------------------------
// Tracker: doubles, fives and the popups
// ---------------------------------------------------------------------------------------------

describe('tracker: per-weapon doubles / fives and unlock popups', () => {
  let store: Store | undefined;
  let lobby: Lobby | undefined;
  afterEach(() => {
    lobby?.shutdown();
    store?.close();
  });

  function setup(stats: Record<string, number> = {}) {
    store = new Store(':memory:');
    lobby = new Lobby({ store, features: [progression], log: () => {}, autoTick: false });
    const room: Room = lobby.createRoom({ mode: 'tdm', map: 'yard', closeWhenEmpty: false });
    const prof = newProfile('prof-h', 'Human');
    Object.assign(prof.stats, stats);
    const h: PlayerState = room.addHuman(new Session('sess-h', null, prof, 'tok'));
    const foe = h.team === 0 ? 1 : 0;
    const bots = [room.addBot({ name: 'B1', team: foe }), room.addBot({ name: 'B2', team: foe }), room.addBot({ name: 'B3', team: foe })];
    const pushed: { id: string; data: unknown }[] = [];
    const orig = room.sendFeature.bind(room);
    room.sendFeature = ((to: PlayerState | null, id: string, data: unknown) => {
      if (to === h) pushed.push({ id, data });
      return orig(to as PlayerState, id as never, data as never);
    }) as typeof room.sendFeature;
    const steps = (s: number) => {
      for (let i = 0; i < Math.round(s / TICK_DT); i++) room.step();
    };
    const kill = (weapon = 'ak47', part: 'head' | 'torso' = 'torso') => {
      const bot = bots.find((b) => b.alive)!;
      room.damage({ victim: bot, attacker: h, amount: 500, weapon, part, means: 'bullet', from: null, distance: 10 });
    };
    const pops = () => pushed.filter((m) => m.id === 'progression.unlocked').flatMap((m) => (m.data as { items: { id: string; name: string; detail: string }[] }).items).filter((i) => i.id.startsWith('camo:'));
    steps(0.5);
    return { room, prof, h, bots, steps, kill, pops };
  }

  it('a double kill counts for the gun only when both kills in the chain were with it', () => {
    const t = setup();
    t.kill('ak47');
    t.steps(0.5);
    t.kill('ak47');
    expect(t.prof.stats['weapon.ak47.doubles']).toBe(1);
    t.steps(0.5);
    t.kill('ak47'); // a triple: not another double
    expect(t.prof.stats['weapon.ak47.doubles']).toBe(1);
    t.steps(4); // window over, bots back
    t.kill('famas');
    t.steps(0.5);
    t.kill('ak47'); // chain famas -> ak47: no double for either
    expect(t.prof.stats['weapon.ak47.doubles']).toBe(1);
    expect(t.prof.stats['weapon.famas.doubles'] ?? 0).toBe(0);
    t.steps(4);
    t.kill('ak47');
    t.steps(3.5); // outside the multi-kill window: not a double
    t.kill('ak47');
    expect(t.prof.stats['weapon.ak47.doubles']).toBe(1);
  });

  it('a five counts for the gun that made the 5th kill of the life', () => {
    const t = setup();
    for (const w of ['famas', 'famas', 'famas', 'famas', 'ak47']) {
      t.steps(4);
      t.kill(w);
    }
    expect(t.h.stats.streak).toBe(5);
    expect(t.prof.stats['weapon.ak47.fives']).toBe(1);
    expect(t.prof.stats['weapon.famas.fives'] ?? 0).toBe(0);
    t.steps(4);
    t.kill('ak47'); // the 6th: no second five this life
    expect(t.prof.stats['weapon.ak47.fives']).toBe(1);
  });

  it('pops the tier a kill crosses, then Aurora, then Prism', () => {
    const t = setup({ ...auroraOn(9), 'weapon.ak47.kills': 148, 'weapon.ak47.headshots': 75, 'weapon.ak47.doubles': 25, 'weapon.ak47.fives': 10 });
    t.kill('ak47');
    expect(t.pops()).toEqual([]);
    t.steps(4);
    t.kill('ak47');
    expect(t.prof.stats['weapon.ak47.kills']).toBe(150);
    expect(t.pops()).toEqual([
      expect.objectContaining({ id: 'camo:ak47:mastery_oxide', name: 'AK-47 Oxide', detail: 'Mastery I' }),
      expect.objectContaining({ id: 'camo:ak47:mastery_aurora', name: 'AK-47 Aurora', detail: 'Mastery' }),
      expect.objectContaining({ id: 'camo:all:mastery_prism', name: 'Prism · every gun', detail: 'Grand Mastery' }),
    ]);
    t.steps(4);
    t.kill('ak47');
    expect(t.pops()).toHaveLength(3);
  });

  it('pops Ember on the double kill that reaches 25 (bot kills count)', () => {
    const t = setup({ 'weapon.ak47.doubles': 24 });
    t.kill('ak47');
    t.steps(0.5);
    t.kill('ak47');
    expect(t.prof.stats['weapon.ak47.doubles']).toBe(25);
    expect(t.pops()).toEqual([expect.objectContaining({ id: 'camo:ak47:mastery_ember', name: 'AK-47 Ember' })]);
  });
});

// ---------------------------------------------------------------------------------------------
// Server: RPCs and spawn
// ---------------------------------------------------------------------------------------------

let worlds: { lobby: Lobby; store: Store }[] = [];
afterEach(() => {
  for (const w of worlds) {
    w.lobby.shutdown();
    w.store.close();
  }
  worlds = [];
});

function world(features: Feature[]) {
  const store = new Store(':memory:');
  const sessions: Session[] = [];
  const rpc = new RpcRegistry();
  const lobby = new Lobby({ store, features, log: () => {}, autoTick: false });
  const api: ServerApi = { lobby, store, rpc, registerMode, registerWeaponBehavior, sessions: () => sessions.values(), log: () => {} };
  for (const f of features) f.setup?.(api);
  worlds.push({ lobby, store });
  const log: ServerMsg[] = [];
  const human = (name: string) => {
    const prof = store.authenticate(null, name).profile;
    prof.level = 10;
    const ws = { readyState: 1, bufferedAmount: 0, send: (d: string) => { const m = decodeServerMsg(d); if (m && m.t !== 'snap') log.push(m); }, close() {} } as unknown as WebSocket;
    const s = new Session(`h-${name}`, ws, prof, `token-${name}`);
    sessions.push(s);
    return s;
  };
  let rid = 0;
  const call = async (s: Session, id: string, data: unknown) => {
    const r = ++rid;
    await rpc.dispatch({ session: s, room: s.room, player: s.player }, id, data, r);
    const res = log.find((m) => m.t === 'rpcResult' && m.rid === r) as Extract<ServerMsg, { t: 'rpcResult' }>;
    if (!res.ok) throw new Error(res.error);
    return res.data as Record<string, unknown>;
  };
  return { lobby, human, call };
}

describe('save RPCs and spawn', () => {
  it('frontend.saveLoadout rejects a locked Mastery camo and keeps it once unlocked', async () => {
    const w = world([economy, frontend]);
    const a = w.human('A');
    const cls = (camo: string) => ({ ...cloneLoadout(DEFAULT_LOADOUTS[0]!), primary: { weapon: 'ak47', attachments: [], camo }, secondary: { weapon: 'm1911', attachments: [], camo: 'none' } });
    a.profile.stats['weapon.ak47.kills'] = 149;
    let res = await w.call(a, 'frontend.saveLoadout', { index: 0, loadout: cls('mastery_oxide') });
    expect((res.loadout as Loadout).primary.camo).toBe('none');
    expect(res.problems).toEqual(['Oxide camo is locked (149/150 AK-47 kills)']);
    a.profile.stats['weapon.ak47.kills'] = 150;
    res = await w.call(a, 'frontend.saveLoadout', { index: 0, loadout: cls('mastery_oxide') });
    expect(res.problems).toEqual([]);
    expect(a.profile.loadouts[0]!.primary.camo).toBe('mastery_oxide');
  });

  it('economy.setCamo rejects a locked Mastery camo (Prism: by the account count) and allows it once unlocked', async () => {
    const w = world([economy]);
    const a = w.human('B');
    Object.assign(a.profile.stats, auroraOn(9));
    await expect(w.call(a, 'economy.setCamo', { loadout: 0, slot: 'secondary', camo: 'mastery_prism' })).rejects.toThrow(/Aurora on 9\/10 guns/);
    Object.assign(a.profile.stats, auroraOn(10));
    await w.call(a, 'economy.setCamo', { loadout: 0, slot: 'secondary', camo: 'mastery_prism' });
    expect(a.profile.loadouts[0]!.secondary.camo).toBe('mastery_prism');
  });

  it('the spawn check keeps an unlocked Mastery camo and strips a locked one', () => {
    const w = world([economy]);
    const a = w.human('C');
    Object.assign(a.profile.stats, masterStats('ak47'));
    a.profile.loadouts[0]!.primary = { weapon: 'ak47', attachments: [], camo: 'mastery_aurora' };
    a.profile.loadouts[0]!.secondary = { ...a.profile.loadouts[0]!.secondary, camo: 'mastery_ember' };
    const room = w.lobby.createRoom({ mode: 'tdm', map: 'yard', closeWhenEmpty: false });
    w.lobby.join(a, room.id);
    const p = room.players.get(a.id)!;
    expect(p.loadout!.primary.camo).toBe('mastery_aurora');
    expect(p.weapons[0]!.camo).toBe('mastery_aurora');
    expect(p.loadout!.secondary.camo).toBe('none');
  });
});
