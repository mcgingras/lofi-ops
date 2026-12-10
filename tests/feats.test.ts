/**
 * Feats (shared/defs/feats.ts, server/features/progression/feats.ts): each feat's detection fed
 * through a real room (real damage / blasts, synthetic events where another feature would emit
 * them), kill counters, the charm / counter loadout rules at save and spawn, the card / emblem RPCs
 * and prestige leaving feats alone.
 */
import { afterEach, describe, expect, it } from 'vitest';
import type { WebSocket } from 'ws';
import { registerWeaponBehavior } from '../src/server/combat';
import economy from '../src/server/features/economy/index';
import frontend from '../src/server/features/frontend/index';
import progression from '../src/server/features/progression/index';
import { enterPrestige } from '../src/server/features/progression/rules';
import type { Feature, ServerApi } from '../src/server/feature';
import { Lobby } from '../src/server/lobby';
import { registerMode } from '../src/server/modes/index';
import type { PlayerState } from '../src/server/player';
import type { Room } from '../src/server/room';
import { RpcRegistry } from '../src/server/rpc';
import { Session } from '../src/server/session';
import { Store } from '../src/server/store';
import { TICK_DT } from '../src/shared/constants';
import { CARDS, CHARMS, COUNTER_KILLS, counterShown, earnFeat, equippedCard, FEAT_BY_ID, FEAT_EMBLEMS, featEarned, featEmblemUnlocked, featList, featProgress, FEATS, inCargoBox, ownsCharm, rewardOf } from '../src/shared/defs/feats';
import { MAX_LEVEL } from '../src/shared/defs/progression';
import { enforceLoadout } from '../src/shared/defs/store';
import { isUnlocked } from '../src/shared/defs/unlocks';
import { charmLock, counterLock, validateLoadout } from '../src/shared/frontend/loadout-rules';
import type { MatchResults } from '../src/shared/events';
import { cloneLoadout, DEFAULT_LOADOUTS, sanitizeLoadout, type Loadout } from '../src/shared/loadout';
import { newProfile, type Profile } from '../src/shared/profile';
import { decodeServerMsg, type ServerMsg } from '../src/shared/protocol';

const earnAll = (p: Profile, ids: string[]) => ids.forEach((id) => earnFeat(p, id));
const charmFeat = (charm: string) => FEATS.find((f) => f.kind === 'charm' && f.reward === charm)!.id;

describe('feat registry', () => {
  it('every feat pays one known reward; every reward has exactly one feat', () => {
    expect(new Set(FEATS.map((f) => f.id)).size).toBe(FEATS.length);
    for (const f of FEATS) {
      expect(rewardOf(f), f.id).toBeTruthy();
      expect(f.hint.length, f.id).toBeGreaterThan(5);
      expect(f.description.length, f.id).toBeGreaterThan(5);
      expect(f.goal, f.id).toBeGreaterThan(0);
    }
    for (const [kind, list] of [['charm', CHARMS], ['card', CARDS], ['emblem', FEAT_EMBLEMS]] as const)
      for (const r of list) expect(FEATS.filter((f) => f.kind === kind && f.reward === r.id), r.id).toHaveLength(1);
    expect(CHARMS.map((c) => c.name)).toEqual(['Burnt Toy Car', 'Mortar Shell', 'Tiny Satellite', 'Lucky Coin', 'Moving Box', 'Pixel Heart', 'Floor Tile', 'Dog Tag']);
    expect(FEAT_EMBLEMS.every((e) => !/^prestige_/.test(e.id))).toBe(true);
  });

  it('progress: counted feats from stats, emblems from kills / Aurora / charms, once-feats binary', () => {
    const p = newProfile('x', 'X');
    p.stats['feats.skywatch'] = 12;
    p.stats.kills = 4200;
    expect(featProgress(p, FEAT_BY_ID.get('skywatch')!)).toMatchObject({ have: 12, need: 25, earned: false, progress: '12/25' });
    expect(featProgress(p, FEAT_BY_ID.get('kills_5000')!)).toMatchObject({ have: 4200, progress: '4,200/5,000' });
    expect(featProgress(p, FEAT_BY_ID.get('untouchable')!)).toMatchObject({ have: 0, progress: 'Not yet', fraction: 0 });
    earnAll(p, ['scrap_heap', 'barrage']);
    expect(featProgress(p, FEAT_BY_ID.get('charms_all')!)).toMatchObject({ have: 2, need: 8 });
    expect(featList(p)).toHaveLength(FEATS.length);
  });

  it('the cargo box is the inside of the Nuketown trailer only', () => {
    expect(inCargoBox('nuketown', { x: 3, y: 1.2, z: -6 })).toBe(true);
    expect(inCargoBox('nuketown', { x: 3, y: 0, z: -6 })).toBe(false); // under the trailer
    expect(inCargoBox('nuketown', { x: 5, y: 1.2, z: -6 })).toBe(false); // beside it
    expect(inCargoBox('nuketown', { x: 3, y: 1.2, z: 0 })).toBe(false); // the tractor
    expect(inCargoBox('yard', { x: 3, y: 1.2, z: -6 })).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------
// Detection
// ---------------------------------------------------------------------------------------------

describe('feat detection', () => {
  let store: Store | undefined;
  let lobby: Lobby | undefined;
  afterEach(() => {
    lobby?.shutdown();
    store?.close();
  });

  function setup(opts: { map?: string; mode?: string; stats?: Record<string, number>; earned?: string[]; mates?: number } = {}) {
    store = new Store(':memory:');
    lobby = new Lobby({ store, features: [progression], log: () => {}, autoTick: false });
    const room: Room = lobby.createRoom({ mode: opts.mode ?? 'tdm', map: opts.map ?? 'yard', closeWhenEmpty: false });
    const prof = newProfile('prof-h', 'Human');
    Object.assign(prof.stats, opts.stats ?? {});
    earnAll(prof, opts.earned ?? []);
    const pushed: { id: string; data: unknown }[] = [];
    const orig = room.sendFeature.bind(room);
    room.sendFeature = ((to: PlayerState | null, id: string, data: unknown) => {
      if (to === null || to?.id === 'sess-h') pushed.push({ id, data });
      return orig(to as PlayerState, id as never, data as never);
    }) as typeof room.sendFeature;
    const h: PlayerState = room.addHuman(new Session('sess-h', null, prof, 'tok'));
    const foe = h.team === 0 ? 1 : 0;
    const bots = [room.addBot({ name: 'B1', team: foe }), room.addBot({ name: 'B2', team: foe }), room.addBot({ name: 'B3', team: foe })];
    const mates = Array.from({ length: opts.mates ?? 0 }, (_, i) => room.addBot({ name: `M${i}`, team: h.team }));
    const steps = (s: number) => {
      for (let i = 0; i < Math.round(s / TICK_DT); i++) room.step();
    };
    const alive = () => bots.find((b) => b.alive)!;
    const kill = (weapon = 'ak47', means: 'bullet' | 'explosive' | 'killstreak' = 'bullet') => room.damage({ victim: alive(), attacker: h, amount: 500, weapon, part: 'torso', means, from: null, distance: 10 });
    const feats = () => pushed.filter((m) => m.id === 'progression.unlocked').flatMap((m) => (m.data as { items: { id: string }[] }).items.map((i) => i.id)).filter((id) => id.startsWith('feat:'));
    const earned = (id: string) => featEarned(prof, id);
    steps(0.5);
    /** Put the bots (all alive) in a huddle at `at`, in the open. */
    const huddle = (n: number) => {
      steps(4);
      const at = { ...bots[0]!.move };
      bots.slice(0, n).forEach((b) => Object.assign(b.move, { x: at.x, y: at.y, z: at.z }));
      bots.slice(n).forEach((b) => Object.assign(b.move, { x: at.x + 40, z: at.z + 40 }));
      return { x: at.x, y: at.y + 0.5, z: at.z };
    };
    return { room, prof, h, bots, mates, steps, kill, feats, earned, pushed, huddle };
  }

  it('Scrap Heap: 3 enemies killed by one exploding car or barrel (not 2, not a frag)', () => {
    const t = setup();
    let c = t.huddle(2);
    t.room.radiusDamage(c, 5, 1000, 1000, { attacker: t.h, weapon: 'exploding_car', means: 'explosive', hitSelf: true });
    expect(t.earned('scrap_heap')).toBe(false);
    c = t.huddle(3);
    t.room.radiusDamage(c, 5, 1000, 1000, { attacker: t.h, weapon: 'frag', means: 'explosive' });
    expect(t.bots.every((b) => !b.alive)).toBe(true);
    expect(t.earned('scrap_heap')).toBe(false);
    c = t.huddle(3);
    t.room.radiusDamage(c, 5, 1000, 1000, { attacker: t.h, weapon: 'exploding_barrel', means: 'explosive', hitSelf: true });
    expect(t.earned('scrap_heap')).toBe(true);
    expect(t.feats()).toEqual(['feat:scrap_heap']);
  });

  it('Barrage: 3 kills from a single mortar shell; two shells of 2 do not add up', () => {
    const t = setup();
    for (let i = 0; i < 2; i++) {
      const c = t.huddle(2);
      t.room.radiusDamage(c, 5, 1000, 1000, { attacker: t.h, weapon: 'mortar', means: 'killstreak' });
    }
    expect(t.earned('barrage')).toBe(false);
    const c = t.huddle(3);
    t.room.radiusDamage(c, 5, 1000, 1000, { attacker: t.h, weapon: 'mortar', means: 'killstreak' });
    expect(t.earned('barrage')).toBe(true);
  });

  it('Skywatch: 25 enemy Spy / Counter-Spy Planes shot down (not friendly ones, not a takeover)', () => {
    const t = setup({ mates: 1 });
    const enemy = t.bots[0]!;
    t.room.bus.emit('killstreaks.destroyed', { owner: t.mates[0]!, id: 'uav', kind: 'ks_uav', by: t.h, score: 100 });
    t.room.bus.emit('killstreaks.destroyed', { owner: enemy, id: 'uav', kind: 'ks_uav', by: t.h });
    t.room.bus.emit('killstreaks.destroyed', { owner: enemy, id: 'attack_helicopter', kind: 'ks_heli', by: t.h, score: 200 });
    expect(t.prof.stats['feats.skywatch'] ?? 0).toBe(0);
    for (let i = 0; i < 24; i++) t.room.bus.emit('killstreaks.destroyed', { owner: enemy, id: i % 2 ? 'uav' : 'counter_uav', kind: 'ks_uav', by: t.h, score: 100 });
    expect(t.earned('skywatch')).toBe(false);
    t.room.bus.emit('killstreaks.destroyed', { owner: enemy, id: 'uav', kind: 'ks_uav', by: t.h, score: 100 });
    expect(t.prof.stats['feats.skywatch']).toBe(25);
    expect(t.earned('skywatch')).toBe(true);
  });

  it('Close Call: a kill within 5 s of surviving on under 5 health', () => {
    const t = setup();
    const hurt = (left: number) => t.room.damage({ victim: t.h, attacker: t.bots[2]!, amount: t.h.health - left, weapon: 'ak47', part: 'torso', means: 'bullet', from: null, distance: 5 });
    hurt(6);
    t.kill();
    expect(t.earned('close_call')).toBe(false);
    t.steps(6); // regen back to full
    hurt(3);
    t.steps(5.5);
    t.kill();
    expect(t.earned('close_call')).toBe(false);
    t.steps(1);
    t.h.health = t.h.maxHealth;
    hurt(2);
    t.steps(4);
    t.kill();
    expect(t.earned('close_call')).toBe(true);
  });

  it('Special Delivery: 10 kills standing in the Nuketown truck cargo box', () => {
    const t = setup({ map: 'nuketown' });
    const stand = (x: number, z: number) => Object.assign(t.h.move, { x, y: 1.2, z });
    stand(6, -6);
    t.kill();
    expect(t.prof.stats['feats.special_delivery'] ?? 0).toBe(0);
    for (let i = 0; i < 10; i++) {
      t.steps(4);
      stand(3, -6);
      t.kill('m1911');
    }
    expect(t.prof.stats['feats.special_delivery']).toBe(10);
    expect(t.earned('special_delivery')).toBe(true);
  });

  it('Field Medic: 25 teammates revived from last stand (self-revives and enemies do not count)', () => {
    const t = setup({ mates: 1 });
    const mate = t.mates[0]!;
    t.room.bus.emit('perks.revived', { player: t.h, by: t.h });
    t.room.bus.emit('perks.revived', { player: t.bots[0]!, by: t.h });
    for (let i = 0; i < 24; i++) t.room.bus.emit('perks.revived', { player: mate, by: t.h });
    expect(t.earned('field_medic')).toBe(false);
    t.room.bus.emit('perks.revived', { player: mate, by: t.h });
    expect(t.earned('field_medic')).toBe(true);
  });

  it('Low Profile: 25 gun kills while prone', () => {
    const t = setup({ stats: { 'feats.low_profile': 23 } });
    t.kill();
    expect(t.prof.stats['feats.low_profile']).toBe(23);
    t.h.move.prone = true;
    t.kill('frag', 'explosive'); // not a gun kill
    t.kill();
    expect(t.earned('low_profile')).toBe(false);
    t.steps(4);
    t.h.move.prone = true;
    t.kill();
    expect(t.earned('low_profile')).toBe(true);
  });

  it("Tag Keeper: 100 of your own team's tags recovered (denies, not confirms)", () => {
    const t = setup({ stats: { 'feats.tag_keeper': 98 } });
    t.room.bus.emit('objective', { kind: 'kc.confirm', team: t.h.team, player: t.h });
    t.room.bus.emit('objective', { kind: 'kc.deny', team: t.h.team, player: t.h });
    expect(t.earned('tag_keeper')).toBe(false);
    t.room.bus.emit('objective', { kind: 'kc.deny', team: t.h.team, player: t.h });
    expect(t.earned('tag_keeper')).toBe(true);
  });

  it('Scattershot: two enemies killed by one trigger pull', () => {
    const t = setup();
    const [a, b] = t.bots as [PlayerState, PlayerState];
    const fire = (victims: PlayerState[]) =>
      t.room.bus.emit('fire', { player: t.h, weapon: 'spas12', origin: { x: 0, y: 0, z: 0 }, dir: { x: 0, y: 0, z: -1 }, end: { x: 0, y: 0, z: -1 }, hits: victims.map((victim) => ({ victim, part: 'torso' as const, damage: 100 })) });
    t.room.damage({ victim: a, attacker: t.h, amount: 500, weapon: 'spas12', part: 'torso', means: 'bullet', from: null, distance: 3 });
    fire([a, b]); // b still standing
    expect(t.earned('scattershot')).toBe(false);
    t.room.damage({ victim: b, attacker: t.h, amount: 500, weapon: 'spas12', part: 'torso', means: 'bullet', from: null, distance: 3 });
    fire([a, b]);
    expect(t.earned('scattershot')).toBe(true);
  });

  it('From the Grave: a grenade or killstreak kill landed after dying, not one in the same instant', () => {
    const t = setup();
    const die = () => t.room.damage({ victim: t.h, attacker: t.bots[2]!, amount: 500, weapon: 'ak47', part: 'torso', means: 'bullet', from: null, distance: 5 });
    // A frag that kills its thrower and an enemy in the same blast: same tick, not from the grave.
    const c = t.huddle(1);
    Object.assign(t.h.move, { x: c.x + 0.5, y: c.y - 0.5, z: c.z });
    t.room.radiusDamage(c, 5, 1000, 1000, { attacker: t.h, weapon: 'frag', means: 'explosive', hitSelf: true });
    expect(t.h.alive).toBe(false);
    expect(t.earned('from_the_grave')).toBe(false);
    t.steps(4);
    die();
    t.steps(0.2);
    t.kill('ak47'); // a bullet while dead (impossible in play): not counted
    expect(t.earned('from_the_grave')).toBe(false);
    t.kill('frag', 'explosive');
    expect(t.earned('from_the_grave')).toBe(true);
  });

  it('Overkill: three different killstreaks called in one life', () => {
    const t = setup();
    const call = (id: string) => t.room.bus.emit('killstreaks.called', { player: t.h, id });
    call('uav');
    call('uav');
    call('mortar');
    t.room.damage({ victim: t.h, attacker: t.bots[0]!, amount: 500, weapon: 'ak47', part: 'torso', means: 'bullet', from: null, distance: 5 });
    t.steps(4);
    expect(t.h.alive).toBe(true);
    call('napalm');
    expect(t.earned('overkill')).toBe(false);
    call('mortar');
    call('uav');
    expect(t.earned('overkill')).toBe(true);
  });

  it('Merciless: the 30th kill of a match', () => {
    const t = setup();
    t.h.stats.kills = 28;
    t.kill();
    expect(t.earned('merciless')).toBe(false);
    t.steps(4);
    t.kill();
    expect(t.h.stats.kills).toBe(30);
    expect(t.earned('merciless')).toBe(true);
  });

  it('Clutch: last alive against 3+ living enemies, then the round won by that team', () => {
    const t = setup({ mates: 1 });
    const team = t.h.team!;
    const foe = team === 0 ? 1 : 0;
    const lastAlive = () => t.room.bus.emit('objective', { kind: 'sd.last_alive', team, player: t.h });
    const roundEnd = (winner: 0 | 1) => t.room.bus.emit('modes.roundEnd', { round: 1, winner, reason: 'eliminated' });
    // Three living enemies, but the other side won the round.
    lastAlive();
    roundEnd(foe);
    expect(t.earned('clutch')).toBe(false);
    // Only two enemies standing when it started.
    t.room.bus.emit('modes.roundStart', { round: 2, attackers: team, carrier: null });
    t.room.damage({ victim: t.bots[0]!, attacker: t.h, amount: 500, weapon: 'ak47', part: 'torso', means: 'bullet', from: null, distance: 5 });
    lastAlive();
    roundEnd(team);
    expect(t.earned('clutch')).toBe(false);
    t.steps(4);
    t.room.bus.emit('modes.roundStart', { round: 3, attackers: team, carrier: null });
    expect(t.bots.every((b) => b.alive)).toBe(true);
    lastAlive();
    roundEnd(team);
    expect(t.earned('clutch')).toBe(true);
  });

  const results = (room: Room, h: PlayerState, bots: PlayerState[], over: Partial<MatchResults>, mine: Partial<MatchResults['players'][number]>): MatchResults => ({
    roomId: room.id,
    mode: room.mode.id,
    map: room.mapId,
    reason: 'score',
    winnerTeam: h.team,
    winners: [h.id],
    teamScores: null,
    durationSec: 300,
    ext: {},
    players: [
      { id: h.id, profileId: h.profile!.id, name: h.name, team: h.team, bot: false, kills: 12, deaths: 0, assists: 0, headshots: 0, score: 1200, bestStreak: 12, place: 1, won: true, timePlayed: 300, ...mine },
      ...bots.map((b, i) => ({ id: b.id, profileId: null, name: b.name, team: b.team, bot: true, kills: 1, deaths: 4, assists: 0, headshots: 0, score: 100, bestStreak: 1, place: i + 2, won: false, timePlayed: 300 })),
    ],
    ...over,
  });

  it('Untouchable: first place with zero deaths (a death, 2nd place or no kills miss it)', () => {
    for (const [mine, want] of [[{ deaths: 1 }, false], [{ place: 2 }, false], [{ kills: 0 }, false], [{}, true]] as const) {
      const t = setup();
      t.room.endMatch('score', results(t.room, t.h, t.bots, {}, mine));
      expect(t.earned('untouchable'), JSON.stringify(mine)).toBe(want);
      lobby!.shutdown();
      store!.close();
      lobby = undefined;
      store = undefined;
    }
  });

  it('Clean Sweep: Search and Destroy won 4-0 (4-1 is not a sweep)', () => {
    for (const [scores, want] of [[[4, 1], false], [[4, 0], true]] as const) {
      const t = setup({ mode: 'sd' });
      const team = t.h.team!;
      const ts: [number, number] = team === 0 ? [scores[0], scores[1]] : [scores[1], scores[0]];
      t.room.endMatch('rounds', results(t.room, t.h, t.bots, { teamScores: ts, winnerTeam: team }, { deaths: 1 }));
      expect(t.earned('clean_sweep'), String(scores)).toBe(want);
      lobby!.shutdown();
      store!.close();
      lobby = undefined;
      store = undefined;
    }
  });

  it('career emblems: kills mid-match, Aurora after the gun kill that opens it, every charm after the last one', () => {
    const t = setup({
      stats: { kills: 999, 'weapon.ak47.kills': 149, 'weapon.ak47.headshots': 75, 'weapon.ak47.doubles': 25, 'weapon.ak47.fives': 10 },
      earned: CHARMS.slice(0, 7).map((c) => charmFeat(c.id)),
    });
    t.kill('ak47');
    expect(t.earned('kills_1000')).toBe(true);
    expect(t.earned('kills_5000')).toBe(false);
    expect(t.earned('aurora_1')).toBe(true);
    expect(isUnlocked(t.prof, 'emblem', 'feat_aurora_1')).toBe(true);
    expect(isUnlocked(t.prof, 'emblem', 'feat_aurora_5')).toBe(false);
    expect(t.earned('charms_all')).toBe(false);
    t.room.bus.emit('objective', { kind: 'kc.deny', team: t.h.team, player: t.h });
    t.prof.stats['feats.tag_keeper'] = 99;
    t.room.bus.emit('objective', { kind: 'kc.deny', team: t.h.team, player: t.h });
    expect(t.earned('tag_keeper')).toBe(true);
    expect(t.earned('charms_all')).toBe(true);
    expect(t.feats()).toEqual(['feat:kills_1000', 'feat:aurora_1', 'feat:tag_keeper', 'feat:charms_all']);
  });

  it('bots, horde modes and private rooms never earn', () => {
    const t = setup();
    const b = t.bots[0]!;
    t.room.bus.emit('killstreaks.called', { player: b, id: 'uav' });
    t.room.bus.emit('killstreaks.called', { player: b, id: 'mortar' });
    t.room.bus.emit('killstreaks.called', { player: b, id: 'napalm' });
    expect(b.profile).toBeNull();
    t.room.options.persist = false;
    for (const id of ['uav', 'mortar', 'napalm']) t.room.bus.emit('killstreaks.called', { player: t.h, id });
    expect(t.earned('overkill')).toBe(false);
  });

  it('kill counter: every counted gun at spawn, the new count after each kill, a popup at 500', () => {
    const t = setup({ stats: { 'weapon.ak47.kills': COUNTER_KILLS - 1, 'weapon.m1911.kills': 800 } });
    const counters = () => t.pushed.filter((m) => m.id === 'progression.counters').map((m) => m.data);
    // Spawned with the default class: AK-47 not yet, the M1911 shows.
    expect(counters()).toEqual([{ counters: { m1911: 800 }, reset: true }]);
    t.kill('ak47');
    expect(counters().at(-1)).toEqual({ counters: { ak47: COUNTER_KILLS } });
    const pops = t.pushed.filter((m) => m.id === 'progression.unlocked').flatMap((m) => (m.data as { items: { id: string; name: string }[] }).items);
    expect(pops).toContainEqual(expect.objectContaining({ id: 'counter:ak47', name: 'AK-47 kill counter' }));
    t.steps(4);
    t.kill('m1911');
    expect(counters().at(-1)).toEqual({ counters: { m1911: 801 } });
  });

  it('charms go to everyone at spawn; cards to a joiner and on join', () => {
    store = new Store(':memory:');
    lobby = new Lobby({ store, features: [progression], log: () => {}, autoTick: false });
    const room = lobby.createRoom({ mode: 'tdm', map: 'yard', closeWhenEmpty: false });
    const pushed: { to: string | null; id: string; data: unknown }[] = [];
    const orig = room.sendFeature.bind(room);
    room.sendFeature = ((to: PlayerState | null, id: string, data: unknown) => {
      pushed.push({ to: to?.id ?? null, id, data });
      return orig(to as PlayerState, id as never, data as never);
    }) as typeof room.sendFeature;
    const prof = newProfile('pa', 'A');
    prof.level = 10; // Create-a-Class: the spawn uses the profile's own class
    earnAll(prof, ['barrage', 'untouchable']);
    prof.ext.feats = { ...(prof.ext.feats as object), card: 'untouchable' };
    prof.loadouts[0]!.primary.charm = 'mortar_shell';
    prof.loadouts[0]!.secondary.charm = 'dog_tag'; // not earned: stripped at spawn
    const a = room.addHuman(new Session('sa', null, prof, 'ta'));
    expect(pushed).toContainEqual({ to: null, id: 'progression.cards', data: { cards: { [a.id]: 'untouchable' } } });
    expect(pushed).toContainEqual({ to: null, id: 'progression.gear', data: { p: a.id, charms: { ak47: 'mortar_shell' } } });
    expect(a.loadout!.primary.charm).toBe('mortar_shell');
    expect(a.loadout!.secondary.charm).toBeUndefined();
    pushed.length = 0;
    const b = room.addHuman(new Session('sb', null, newProfile('pb', 'B'), 'tb'));
    expect(pushed).toContainEqual({ to: b.id, id: 'progression.cards', data: { cards: { [a.id]: 'untouchable', [b.id]: null } } });
    expect(pushed).toContainEqual({ to: b.id, id: 'progression.gear', data: { p: a.id, charms: { ak47: 'mortar_shell' } } });
  });
});

// ---------------------------------------------------------------------------------------------
// Loadouts: charm and counter
// ---------------------------------------------------------------------------------------------

describe('loadout rules: charm and counter', () => {
  const prof = () => {
    const p = newProfile('p', 'P');
    p.level = 10;
    return p;
  };
  const cls = (primary: Partial<Loadout['primary']>): Loadout => ({ ...cloneLoadout(DEFAULT_LOADOUTS[0]!), primary: { weapon: 'ak47', attachments: [], camo: 'none', ...primary } });

  it('a charm needs its feat; unknown ids are refused; the lock shows the hint, not the rule', () => {
    const p = prof();
    expect(charmLock(p, 'lucky_coin')).toEqual({ unlocked: false, requirement: `Feat: ${FEAT_BY_ID.get('close_call')!.hint}` });
    let v = validateLoadout(p, cls({ charm: 'lucky_coin' }));
    expect(v.loadout.primary.charm).toBeUndefined();
    expect(v.problems).toEqual([`Lucky Coin charm is locked (Feat: ${FEAT_BY_ID.get('close_call')!.hint})`]);
    expect(validateLoadout(p, cls({ charm: 'bogus' })).problems).toEqual(['unknown charm bogus']);
    earnFeat(p, 'close_call');
    expect(ownsCharm(p, 'lucky_coin')).toBe(true);
    v = validateLoadout(p, cls({ charm: 'lucky_coin' }));
    expect(v.problems).toEqual([]);
    expect(v.loadout.primary.charm).toBe('lucky_coin');
  });

  it(`the counter opens at ${COUNTER_KILLS} kills with the gun, on by default, and can be turned off`, () => {
    const p = prof();
    p.stats['weapon.ak47.kills'] = COUNTER_KILLS - 1;
    expect(counterLock(p, 'ak47')).toEqual({ unlocked: false, requirement: `${COUNTER_KILLS - 1}/${COUNTER_KILLS} AK-47 kills` });
    let v = validateLoadout(p, cls({ counter: true }));
    expect(v.loadout.primary.counter).toBeUndefined();
    expect(v.problems).toEqual([`AK-47 kill counter is locked (${COUNTER_KILLS - 1}/${COUNTER_KILLS} AK-47 kills)`]);
    expect(validateLoadout(p, cls({ counter: false })).problems).toEqual([]);
    expect(counterShown(p, { weapon: 'ak47' })).toBe(false);
    p.stats['weapon.ak47.kills'] = COUNTER_KILLS;
    expect(counterShown(p, { weapon: 'ak47' })).toBe(true);
    v = validateLoadout(p, cls({ counter: false }));
    expect(v.loadout.primary.counter).toBe(false);
    expect(counterShown(p, v.loadout.primary)).toBe(false);
  });

  it('sanitize and the economy spawn check keep charm and counter', () => {
    const p = prof();
    earnFeat(p, 'scrap_heap');
    const l = cls({ charm: 'toy_car', counter: false });
    expect(sanitizeLoadout(l).primary).toMatchObject({ charm: 'toy_car', counter: false });
    expect(sanitizeLoadout({ ...l, primary: { ...l.primary, charm: 'nope', counter: 'yes' } }).primary).toEqual({ weapon: 'ak47', attachments: [], camo: 'none' });
    expect(enforceLoadout(p, l).loadout.primary).toMatchObject({ charm: 'toy_car', counter: false });
  });
});

// ---------------------------------------------------------------------------------------------
// RPCs, spawn, prestige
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
    const { profile: prof, token } = store.authenticate(null, name);
    prof.level = 10;
    const ws = { readyState: 1, bufferedAmount: 0, send: (d: string) => { const m = decodeServerMsg(d); if (m && m.t !== 'snap') log.push(m); }, close() {} } as unknown as WebSocket;
    const s = new Session(`h-${name}`, ws, prof, token);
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
  return { lobby, store, human, call, log };
}

describe('feat RPCs, spawn and prestige', () => {
  it('progression.setCard: refuses an unearned card, equips an earned one, round-trips through the store', async () => {
    const w = world([progression]);
    const a = w.human('A');
    await expect(w.call(a, 'progression.setCard', { card: 'clutch' })).rejects.toThrow(/not earned/);
    await expect(w.call(a, 'progression.setCard', { card: 42 })).rejects.toThrow(/id or null/);
    earnFeat(a.profile, 'clutch');
    expect(await w.call(a, 'progression.setCard', { card: 'clutch' })).toEqual({ card: 'clutch' });
    expect(equippedCard(w.store.authenticate(a.token, 'A').profile)).toBe('clutch');
    expect(await w.call(a, 'progression.setCard', { card: null })).toEqual({ card: null });
    expect(equippedCard(a.profile)).toBeNull();
  });

  it('progression.setCard in a match tells the room', async () => {
    const w = world([progression]);
    const a = w.human('A2');
    earnFeat(a.profile, 'overkill');
    const room = w.lobby.createRoom({ mode: 'tdm', map: 'yard', closeWhenEmpty: false });
    w.lobby.join(a, room.id);
    await w.call(a, 'progression.setCard', { card: 'overkill' });
    const sent = w.log.flatMap((m) => (m.t === 'feat' && m.id === 'progression.cards' ? [m.data] : []));
    expect(sent.at(-1)).toEqual({ cards: { [a.id]: 'overkill' } });
  });

  it('progression.setEmblem accepts an earned career emblem and refuses an unearned one', async () => {
    const w = world([progression]);
    const a = w.human('B');
    await expect(w.call(a, 'progression.setEmblem', { emblem: 'feat_kills_1k' })).rejects.toThrow(/not earned/);
    earnFeat(a.profile, 'kills_1000');
    expect(featEmblemUnlocked(a.profile, 'feat_kills_1k')).toBe(true);
    expect(await w.call(a, 'progression.setEmblem', { emblem: 'feat_kills_1k' })).toEqual({ emblem: 'feat_kills_1k' });
  });

  it('frontend.saveLoadout and the spawn check validate charm and counter', async () => {
    const w = world([economy, frontend, progression]);
    const a = w.human('C');
    a.profile.stats['weapon.ak47.kills'] = 20;
    const cls = { ...cloneLoadout(DEFAULT_LOADOUTS[0]!), primary: { weapon: 'ak47', attachments: [], camo: 'none', charm: 'floor_tile', counter: true } };
    let res = await w.call(a, 'frontend.saveLoadout', { index: 0, loadout: cls });
    expect((res.loadout as Loadout).primary).toEqual({ weapon: 'ak47', attachments: [], camo: 'none' });
    expect((res.problems as string[]).length).toBe(2);
    earnFeat(a.profile, 'low_profile');
    a.profile.stats['weapon.ak47.kills'] = COUNTER_KILLS;
    res = await w.call(a, 'frontend.saveLoadout', { index: 0, loadout: { ...cls, primary: { ...cls.primary, counter: false } } });
    expect(res.problems).toEqual([]);
    expect(a.profile.loadouts[0]!.primary).toMatchObject({ charm: 'floor_tile', counter: false });
    // A tampered class (charm not earned) is stripped at spawn.
    a.profile.loadouts[0]!.secondary.charm = 'satellite';
    const room = w.lobby.createRoom({ mode: 'tdm', map: 'yard', closeWhenEmpty: false });
    w.lobby.join(a, room.id);
    const p = room.players.get(a.id)!;
    expect(p.loadout!.primary).toMatchObject({ charm: 'floor_tile', counter: false });
    expect(p.loadout!.secondary.charm).toBeUndefined();
  });

  it('prestige leaves feats, their counts, the card and feat emblems intact', () => {
    const p = newProfile('pp', 'P');
    p.level = MAX_LEVEL;
    p.xp = 1e9;
    earnAll(p, ['clutch', 'scrap_heap', 'kills_1000']);
    p.stats['feats.skywatch'] = 11;
    p.ext.feats = { ...(p.ext.feats as object), card: 'clutch' };
    const before = JSON.stringify(p.ext.feats);
    expect(enterPrestige(p)).toMatchObject({ ok: true, prestige: 1 });
    expect(JSON.stringify(p.ext.feats)).toBe(before);
    expect(p.stats['feats.skywatch']).toBe(11);
    expect(equippedCard(p)).toBe('clutch');
    expect(ownsCharm(p, 'toy_car')).toBe(true);
    expect(isUnlocked(p, 'emblem', 'feat_kills_1k')).toBe(true);
    expect(p.owned.some((x) => x.startsWith('feat'))).toBe(false);
    expect(p.unlocks.some((x) => x.startsWith('feat'))).toBe(false);
  });
});
