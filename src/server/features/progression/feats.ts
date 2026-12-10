/**
 * Per-room feat detection (shared/defs/feats.ts): charms, calling cards and career emblems, plus
 * the kill counter's live numbers and everyone's charms and cards for the clients. Wired from the
 * progression feature after the tracker, so the tracker's per-gun stats are already counted when a
 * death reaches us. Other areas are only listened to (bus events), never reached into.
 *
 * What each feat listens to:
 *   Scrap Heap (charm)        `blast` with weapon exploding_car / exploding_barrel killing 3 enemies
 *   Barrage (charm)           `blast` of one mortar shell (weapon 'mortar') killing 3 enemies
 *   Skywatch (charm)          `killstreaks.destroyed` of an enemy 'uav' / 'counter_uav' (score given)
 *   Close Call (charm)        `damage` leaving you on 1-4 health (not downed), then a kill within 5 s
 *   Special Delivery (charm)  kills with your feet in Nuketown's cargo box (`inCargoBox`)
 *   Field Medic (charm)       `perks.revived` by a teammate (not a self-revive)
 *   Low Profile (charm)       gun kills while prone
 *   Tag Keeper (charm)        `objective` 'kc.deny'
 *   Untouchable (card)        match end: placed 1st, 0 deaths, at least one kill
 *   Scattershot (card)        `fire`: one trigger pull killing 2 enemies (pellets; a bullet stops at its first body)
 *   Clutch (card)             `objective` 'sd.last_alive' with 3+ living enemies, then `modes.roundEnd` won by that team
 *   Clean Sweep (card)        match end: S&D won 4-0
 *   From the Grave (card)     a grenade / killstreak kill credited while the attacker is dead (died on an earlier tick)
 *   Overkill (card)           `killstreaks.called`: 3 different ids in one life
 *   Merciless (card)          30 kills in one match
 *   emblems                   career kills, Aurora on N guns (after gun kills), every charm (after a charm)
 *
 * Kills in horde modes (`mode.killXp`, Zombies) don't count, as for the Mastery record.
 */
import { gunsWithCamo, weaponKillCount } from '../../../shared/defs/camo-unlocks';
import { EQUIPMENT_BY_ID } from '../../../shared/defs/equipment';
import {
  CHARMS,
  COUNTER_KILLS,
  counterShown,
  counterUnlocked,
  earnFeat,
  equippedCard,
  FEAT_BY_ID,
  FEAT_RULES,
  FEATS,
  featStat,
  inCargoBox,
  KIND_LABEL,
  ownedCharms,
  ownsCharm,
  rewardOf,
} from '../../../shared/defs/feats';
import { KILLSTREAK_BY_ID } from '../../../shared/defs/killstreaks';
import { MIN_MATCH_SEC } from '../../../shared/defs/progression';
import type { UnlockEntry } from '../../../shared/defs/unlocks';
import { WEAPON_BY_ID } from '../../../shared/defs/weapons';
import type { Team } from '../../../shared/constants';
import { bumpStat, type Profile } from '../../../shared/profile';
import type { PlayerState } from '../../player';
import type { Room } from '../../room';
import type { ProgressionRoom } from './tracker';

/** Per-player, per-life feat state (`player.ext.feats`). */
export interface PlayerFeats {
  /** Killstreak ids called this life (Overkill). */
  called: Set<string>;
  /** Room time of the last hit survived on under `FEAT_RULES.luckyHealth` this life (Close Call). */
  lowAt: number | null;
  /** In last stand (its low health doesn't count as a close call). */
  downed: boolean;
  /** Charms this life, weapon id -> charm id (what the clients were told). */
  charms: Record<string, string>;
}

declare module '../../player' {
  interface PlayerExt {
    feats?: PlayerFeats;
  }
}

declare module '../../../shared/events' {
  interface RoomEvents<P> {
    /** Output: a player earned a feat (shared/defs/feats.ts). */
    'progression.feat': { player: P; id: string };
  }
}

const SPY_PLANES = new Set(['uav', 'counter_uav']);
const PROP_WEAPONS = new Set(['exploding_car', 'exploding_barrel']);
const isLethal = (id: string) => EQUIPMENT_BY_ID.get(id)?.kind === 'lethal';
const EMBLEM_FEATS = FEATS.filter((f) => f.kind === 'emblem');

export interface FeatsRoom {
  /** Earn a feat now (no-op if not eligible or already earned). Returns true if it was new. */
  earn(p: PlayerState, featId: string, opts?: { atEnd?: boolean }): boolean;
}

export function attachFeats(room: Room, prog: Pick<ProgressionRoom, 'unlocked'>): FeatsRoom {
  /** S&D: team -> the player who became its last one alive facing 3+ enemies this round. */
  const clutch = new Map<Team, string>();

  const st = (p: PlayerState): PlayerFeats => (p.ext.feats ??= { called: new Set(), lowAt: null, downed: false, charms: {} });
  const earns = (p: PlayerState, atEnd = false): p is PlayerState & { profile: Profile } =>
    !p.isBot && !!p.profile && room.options.persist && (room.phase === 'playing' || (atEnd && room.phase === 'ended'));
  const hordeMode = () => !!room.mode.killXp;

  function earn(p: PlayerState, featId: string, opts: { atEnd?: boolean } = {}): boolean {
    const def = FEAT_BY_ID.get(featId);
    if (!def || !earns(p, opts.atEnd) || !earnFeat(p.profile, featId)) return false;
    const reward = rewardOf(def);
    const items: UnlockEntry[] = [{ level: 0, kind: 'feature', id: `feat:${def.id}`, name: reward.name, detail: `${KIND_LABEL[def.kind]} · ${def.name}` }];
    prog.unlocked(p, items);
    room.bus.emit('progression.feat', { player: p, id: featId });
    if (def.kind === 'charm' && ownedCharms(p.profile).length >= CHARMS.length) earn(p, 'charms_all', opts);
    return true;
  }

  /** Count a career feat; earns it at the goal. */
  function count(p: PlayerState, featId: string, by = 1): void {
    const def = FEAT_BY_ID.get(featId);
    if (!def || !earns(p)) return;
    const key = featStat(featId);
    bumpStat(p.profile, key, by);
    if ((p.profile.stats[key] ?? 0) >= def.goal) earn(p, featId);
  }

  /** Career emblems: kills (core adds a match's kills to `stats.kills` at its end, so mid-match add the match's own) and Aurora guns. */
  function emblems(p: PlayerState & { profile: Profile }, opts: { atEnd?: boolean; aurora?: boolean } = {}): void {
    const kills = (p.profile.stats.kills ?? 0) + (opts.atEnd ? 0 : p.stats.kills);
    let aurora: number | null = null;
    for (const f of EMBLEM_FEATS) {
      if (f.source === 'kills' && kills >= f.goal) earn(p, f.id, opts);
      if (f.source === 'aurora' && opts.aurora) {
        aurora ??= gunsWithCamo(p.profile, 'mastery_aurora');
        if (aurora >= f.goal) earn(p, f.id, opts);
      }
    }
  }

  // --- what the clients show: cards, charms, counters ------------------------------------------

  const cardOf = (p: PlayerState) => (p.isBot ? null : equippedCard(p.profile));

  function sendGear(p: PlayerState, to: PlayerState | null = null): void {
    room.sendFeature(to, 'progression.gear', { p: p.id, charms: { ...st(p).charms } });
  }

  /** The owner's guns that show a counter, with their career kills. */
  function counters(p: PlayerState): Record<string, number> {
    const out: Record<string, number> = {};
    const prof = p.profile;
    if (!prof || p.isBot || !p.loadout) return out;
    for (const w of [p.loadout.primary, p.loadout.secondary]) if (counterShown(prof, w)) out[w.weapon] = weaponKillCount(prof, w.weapon);
    return out;
  }

  room.bus.on('playerJoin', ({ player }) => {
    st(player);
    const cards: Record<string, string | null> = {};
    for (const q of room.players.values()) cards[q.id] = cardOf(q);
    room.sendFeature(player, 'progression.cards', { cards });
    room.sendFeature(null, 'progression.cards', { cards: { [player.id]: cardOf(player) } });
    for (const q of room.players.values()) if (q !== player && Object.keys(st(q).charms).length) sendGear(q, player);
  });

  // Spawn check: charms must be earned, a counter can't be forced on before it unlocks. After the
  // economy's class check (-50), before core sanitises the class.
  room.bus.on(
    'beforeSpawn',
    (e) => {
      const prof = e.player.isBot ? null : e.player.profile;
      for (const slot of ['primary', 'secondary'] as const) {
        const w = e.loadout[slot];
        if (w.charm !== undefined && (!prof || !ownsCharm(prof, w.charm))) delete w.charm;
        if (w.counter === true && (!prof || !counterUnlocked(prof, w.weapon))) delete w.counter;
      }
    },
    { priority: -60 },
  );

  room.bus.on('spawn', ({ player }) => {
    const s = st(player);
    s.called.clear();
    s.lowAt = null;
    s.downed = false;
    const had = Object.keys(s.charms).length > 0;
    s.charms = {};
    const l = player.loadout;
    if (l) for (const w of [l.primary, l.secondary]) if (w.charm) s.charms[w.weapon] = w.charm;
    if (had || Object.keys(s.charms).length) sendGear(player);
    if (!player.isBot && player.profile) room.sendFeature(player, 'progression.counters', { counters: counters(player), reset: true });
  });

  // --- per-life state --------------------------------------------------------------------------

  room.bus.on('damage', (e) => {
    const v = e.victim;
    if (e.health > 0 && e.health < FEAT_RULES.luckyHealth && v.alive && !st(v).downed) st(v).lowAt = room.time;
  });
  room.bus.on('perks.lastStand', ({ player }) => {
    // Going down isn't surviving: the hit that dropped you doesn't count as a close call.
    st(player).downed = true;
    st(player).lowAt = null;
  });
  room.bus.on('perks.revived', ({ player, by }) => {
    st(player).downed = false;
    if (by !== player && !room.isEnemy(by, player)) count(by, 'field_medic');
  });

  // --- kills -----------------------------------------------------------------------------------

  room.bus.on(
    'death',
    (e) => {
      const { victim, attacker } = e;
      const vs = st(victim);
      vs.called.clear();
      vs.lowAt = null;
      vs.downed = false;
      if (!attacker || attacker === victim || !room.isEnemy(attacker, victim) || hordeMode() || !earns(attacker)) return;
      const as = st(attacker);
      const gunKill = WEAPON_BY_ID.has(e.weapon) && e.means !== 'killstreak';
      const now = room.time;
      if (attacker.alive) {
        if (as.lowAt !== null && now - as.lowAt <= FEAT_RULES.luckySec) earn(attacker, 'close_call');
        if (inCargoBox(room.mapId, attacker.move)) count(attacker, 'special_delivery');
        if (gunKill && attacker.move.prone) count(attacker, 'low_profile');
      } else if (attacker.diedAt < now && (isLethal(e.weapon) || e.means === 'killstreak' || KILLSTREAK_BY_ID.has(e.weapon))) earn(attacker, 'from_the_grave');
      if (attacker.stats.kills >= FEAT_RULES.mercilessKills) earn(attacker, 'merciless');
      emblems(attacker, { aurora: gunKill });
      if (!gunKill) return;
      // Kill counter: the gun's new career count (it appears at COUNTER_KILLS with a popup).
      const prof = attacker.profile;
      const kills = weaponKillCount(prof, e.weapon);
      if (kills === COUNTER_KILLS && counterUnlocked(prof, e.weapon)) prog.unlocked(attacker, [{ level: 0, kind: 'feature', id: `counter:${e.weapon}`, name: `${WEAPON_BY_ID.get(e.weapon)!.name} kill counter`, detail: `${COUNTER_KILLS} kills` }]);
      const l = attacker.loadout;
      const w = l && [l.primary, l.secondary].find((x) => x.weapon === e.weapon);
      if (w && counterShown(prof, w)) room.sendFeature(attacker, 'progression.counters', { counters: { [e.weapon]: kills } });
    },
    { priority: -5 },
  );

  room.bus.on('blast', ({ attacker, weapon, hit }) => {
    if (!attacker || hordeMode()) return;
    const kills = hit.filter((v) => !v.alive && v !== attacker && room.isEnemy(attacker, v)).length;
    if (PROP_WEAPONS.has(weapon) && kills >= FEAT_RULES.propKills) earn(attacker, 'scrap_heap');
    if (weapon === 'mortar' && kills >= FEAT_RULES.shellKills) earn(attacker, 'barrage');
  });

  room.bus.on('fire', ({ player, hits }) => {
    if (hordeMode()) return;
    const kills = hits.filter((h) => h.damage > 0 && !h.victim.alive && room.isEnemy(player, h.victim)).length;
    if (kills >= FEAT_RULES.scatterKills) earn(player, 'scattershot');
  });

  room.bus.on('killstreaks.destroyed', ({ owner, id, by, score }) => {
    if (by && owner && score !== undefined && SPY_PLANES.has(id) && room.isEnemy(by, owner)) count(by, 'skywatch');
  });

  room.bus.on('killstreaks.called', ({ player, id }) => {
    if (!player.alive) return;
    const s = st(player);
    s.called.add(id);
    if (s.called.size >= FEAT_RULES.overkillStreaks) earn(player, 'overkill');
  });

  // --- objectives ------------------------------------------------------------------------------

  room.bus.on('objective', ({ kind, player }) => {
    if (!player) return;
    if (kind === 'kc.deny') count(player, 'tag_keeper');
    else if (kind === 'sd.last_alive' && player.alive && player.team !== null) {
      let enemies = 0;
      for (const q of room.players.values()) if (q.alive && q.team !== null && q.team !== player.team) enemies++;
      if (enemies >= FEAT_RULES.clutchEnemies) clutch.set(player.team, player.id);
    }
  });
  room.bus.on('modes.roundStart', () => clutch.clear());
  room.bus.on('modes.roundEnd', ({ winner }) => {
    const id = clutch.get(winner);
    clutch.clear();
    const p = id ? room.players.get(id) : undefined;
    if (p) earn(p, 'clutch');
  });
  room.bus.on('matchStart', () => clutch.clear());

  // --- match end (before progression's summary at -10, so the popups are in it) -----------------

  room.bus.on(
    'matchEnd',
    ({ results }) => {
      if (results.reason === 'aborted') return;
      const atEnd = { atEnd: true };
      const scores = results.teamScores;
      for (const r of results.players) {
        const p = r.bot ? undefined : room.players.get(r.id);
        if (!p || !earns(p, true)) continue;
        if (r.place === 1 && r.deaths === 0 && r.kills > 0 && results.players.length >= 2 && r.timePlayed >= MIN_MATCH_SEC && !hordeMode()) earn(p, 'untouchable', atEnd);
        if (results.mode === 'sd' && r.won && scores && r.team !== null && scores[r.team] >= FEAT_RULES.sweepRounds && scores[r.team === 0 ? 1 : 0] === 0) earn(p, 'clean_sweep', atEnd);
        emblems(p, atEnd);
      }
    },
    { priority: -5 },
  );

  return { earn };
}

/** Everyone in the room who should hear a card change (the RPC). */
export function broadcastCard(room: Room, p: PlayerState): void {
  room.sendFeature(null, 'progression.cards', { cards: { [p.id]: p.isBot ? null : equippedCard(p.profile) } });
}
