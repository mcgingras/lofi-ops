/**
 * Feats (owner: progression): rare or long-haul deeds that earn a cosmetic with a purpose. Each
 * feat pays one reward of one kind:
 *
 * - charm: a trinket that hangs off a gun (first and third person), one per gun in Create-a-Class
 *   (`WeaponLoadout.charm`);
 * - card: a calling card, a small pixel banner shown next to your name on the scoreboard and on the
 *   "killed by" card, one per profile (`ext.feats.card`);
 * - emblem: a career emblem, picked where the prestige emblems are (`ext.progression.emblem`).
 *
 * Besides the feats, every gun gets a kill counter on its receiver at `COUNTER_KILLS` career kills
 * with it (`WeaponLoadout.counter`, on by default once unlocked).
 *
 * State on the profile (the server is authoritative):
 * - career counts in `stats['feats.<id>']` (stats survive prestige);
 * - earned flags and the chosen card in `ext.feats` (prestige never touches it, and it stays out of
 *   `owned` / `unlocks`, so store and prestige rules leave feat rewards alone).
 * Emblem feats read existing records instead: career kills (`stats.kills`), Aurora on N guns
 * (camo-unlocks `gunsWithCamo`) and charms collected.
 *
 * Detection lives in the server's progression feature (src/server/features/progression/feats.ts).
 * Every design here is our own.
 */
import { gunsWithCamo, weaponKillCount } from './camo-unlocks';
import { indexById } from './registry';
import { WEAPON_BY_ID } from './weapons';

export type FeatKind = 'charm' | 'card' | 'emblem';

/** Where a feat's progress comes from. */
export type FeatSource =
  /** One event earns it (a single match or moment): no bar, earned or not. */
  | 'once'
  /** A career count kept in `stats['feats.<id>']`. */
  | 'count'
  /** Career kills (`stats.kills`). */
  | 'kills'
  /** Guns with the Aurora Mastery camo. */
  | 'aurora'
  /** Charms earned. */
  | 'charms';

export interface FeatDef {
  id: string;
  kind: FeatKind;
  /** Id of the charm / card / emblem it pays. */
  reward: string;
  /** The feat's own name ("Scrap Heap"). */
  name: string;
  /** What an unearned feat shows: a cryptic nudge, never the rule. */
  hint: string;
  /** The rule, shown once earned. */
  description: string;
  /** Count needed (1 for one-off feats). */
  goal: number;
  source: FeatSource;
}

export interface RewardDef {
  id: string;
  name: string;
}

/** Charms (pixel trinkets; art in src/client/features/progression/feats-art.ts). */
export const CHARMS: RewardDef[] = [
  { id: 'toy_car', name: 'Burnt Toy Car' },
  { id: 'mortar_shell', name: 'Mortar Shell' },
  { id: 'satellite', name: 'Tiny Satellite' },
  { id: 'lucky_coin', name: 'Lucky Coin' },
  { id: 'moving_box', name: 'Moving Box' },
  { id: 'pixel_heart', name: 'Pixel Heart' },
  { id: 'floor_tile', name: 'Floor Tile' },
  { id: 'dog_tag', name: 'Dog Tag' },
];

/** Calling cards (48x12 pixel banners). */
export const CARDS: RewardDef[] = [
  { id: 'untouchable', name: 'Untouchable' },
  { id: 'scattershot', name: 'Scattershot' },
  { id: 'clutch', name: 'Clutch' },
  { id: 'clean_sweep', name: 'Clean Sweep' },
  { id: 'from_the_grave', name: 'From the Grave' },
  { id: 'overkill', name: 'Overkill' },
  { id: 'merciless', name: 'Merciless' },
];

/** Career emblems (24x24, drawn with the prestige emblems). Ids are prefixed so they never collide with `prestige_N`. */
export const FEAT_EMBLEMS: RewardDef[] = [
  { id: 'feat_kills_1k', name: 'Thousand Cuts' },
  { id: 'feat_kills_5k', name: 'Five Thousand' },
  { id: 'feat_kills_10k', name: 'Ten Thousand' },
  { id: 'feat_aurora_1', name: 'First Light' },
  { id: 'feat_aurora_5', name: 'Northern Five' },
  { id: 'feat_aurora_10', name: 'Polar Night' },
  { id: 'feat_charms_all', name: 'Keyring' },
];

export const CHARM_BY_ID = indexById(CHARMS);
export const CARD_BY_ID = indexById(CARDS);
export const FEAT_EMBLEM_BY_ID = indexById(FEAT_EMBLEMS);

/** Feat thresholds used by detection (and the tests). */
export const FEAT_RULES = {
  /** Enemies killed by one exploding car / barrel (Burnt Toy Car). */
  propKills: 3,
  /** Enemies killed by one mortar shell (Mortar Shell). */
  shellKills: 3,
  /** Lucky Coin: health left after a hit (strictly below), and the seconds after it a kill counts. */
  luckyHealth: 5,
  luckySec: 5,
  /** Clutch: living enemies when you became your team's last one. */
  clutchEnemies: 3,
  /** Clean Sweep: Search and Destroy rounds won to none. */
  sweepRounds: 4,
  /** Overkill: different killstreaks called in one life. */
  overkillStreaks: 3,
  /** Merciless: kills in one match. */
  mercilessKills: 30,
  /** Scattershot: enemies killed by one trigger pull. */
  scatterKills: 2,
} as const;

const once = (id: string, kind: FeatKind, reward: string, name: string, hint: string, description: string): FeatDef => ({ id, kind, reward, name, hint, description, goal: 1, source: 'once' });
const count = (id: string, reward: string, name: string, goal: number, hint: string, description: string): FeatDef => ({ id, kind: 'charm', reward, name, hint, description, goal, source: 'count' });

export const FEATS: FeatDef[] = [
  // Charms.
  once('scrap_heap', 'charm', 'toy_car', 'Scrap Heap', 'Some parked things hold a grudge. Let one settle three.', 'Kill 3 enemies with one exploding car or barrel.'),
  once('barrage', 'charm', 'mortar_shell', 'Barrage', 'One whistle from above, three fewer voices.', 'Kill 3 enemies with a single mortar shell.'),
  count('skywatch', 'satellite', 'Skywatch', 25, 'Keep looking up. Their eyes in the sky are not welcome.', 'Shoot down 25 enemy Spy Planes or Counter-Spy Planes.'),
  once('close_call', 'charm', 'lucky_coin', 'Close Call', 'Hang on by a thread, then pull it tight.', 'Get a kill within 5 seconds of surviving a hit with less than 5 health left.'),
  count('special_delivery', 'moving_box', 'Special Delivery', 10, 'Somebody is moving out of the neighbourhood. Help them pack.', "Get 10 kills while standing inside the Nuketown moving truck's cargo box."),
  count('field_medic', 'pixel_heart', 'Field Medic', 25, 'Nobody stays down on your watch.', 'Revive 25 teammates from last stand.'),
  count('low_profile', 'floor_tile', 'Low Profile', 25, 'Get to know the floor.', 'Get 25 kills while prone.'),
  count('tag_keeper', 'dog_tag', 'Tag Keeper', 100, 'Bring the fallen home. A hundred times.', "Recover 100 of your own team's dog tags in Kill Confirmed."),
  // Calling cards.
  once('untouchable', 'card', 'untouchable', 'Untouchable', 'Top of the board, and nobody laid a finger on you.', 'Finish first in a match without dying once.'),
  once('scattershot', 'card', 'scattershot', 'Scattershot', 'One pull of the trigger, two names in the feed.', 'Kill 2 enemies with a single trigger pull.'),
  once('clutch', 'card', 'clutch', 'Clutch', 'Alone, outnumbered, and still the last word.', 'Win a Search and Destroy round as the last one alive on your team against 3 or more living enemies.'),
  once('clean_sweep', 'card', 'clean_sweep', 'Clean Sweep', 'Give them nothing. Not one round.', 'Win Search and Destroy 4-0.'),
  once('from_the_grave', 'card', 'from_the_grave', 'From the Grave', 'Being dead is no excuse to stop.', 'Get a grenade or killstreak kill after you have died.'),
  once('overkill', 'card', 'overkill', 'Overkill', 'Why choose? Bring them all in one breath.', 'Call in 3 different killstreaks in one life.'),
  once('merciless', 'card', 'merciless', 'Merciless', 'A long night for the other side.', 'Get 30 kills in one match.'),
  // Career emblems.
  { id: 'kills_1000', kind: 'emblem', reward: 'feat_kills_1k', name: 'Thousand Cuts', hint: 'A long road starts with a thousand steps.', description: '1,000 career kills.', goal: 1000, source: 'kills' },
  { id: 'kills_5000', kind: 'emblem', reward: 'feat_kills_5k', name: 'Five Thousand', hint: 'Keep walking.', description: '5,000 career kills.', goal: 5000, source: 'kills' },
  { id: 'kills_10000', kind: 'emblem', reward: 'feat_kills_10k', name: 'Ten Thousand', hint: 'Few have walked this far.', description: '10,000 career kills.', goal: 10000, source: 'kills' },
  { id: 'aurora_1', kind: 'emblem', reward: 'feat_aurora_1', name: 'First Light', hint: 'Master one gun completely.', description: 'Aurora Mastery camo on 1 gun.', goal: 1, source: 'aurora' },
  { id: 'aurora_5', kind: 'emblem', reward: 'feat_aurora_5', name: 'Northern Five', hint: 'Master a handful.', description: 'Aurora Mastery camo on 5 guns.', goal: 5, source: 'aurora' },
  { id: 'aurora_10', kind: 'emblem', reward: 'feat_aurora_10', name: 'Polar Night', hint: 'Master ten. The sky will answer.', description: 'Aurora Mastery camo on 10 guns.', goal: 10, source: 'aurora' },
  { id: 'charms_all', kind: 'emblem', reward: 'feat_charms_all', name: 'Keyring', hint: 'Collect every trinket.', description: `Earn all ${CHARMS.length} charms.`, goal: CHARMS.length, source: 'charms' },
];

export const FEAT_BY_ID = indexById(FEATS);

/** The reward def for a feat. */
export function rewardOf(f: FeatDef): RewardDef {
  const map = f.kind === 'charm' ? CHARM_BY_ID : f.kind === 'card' ? CARD_BY_ID : FEAT_EMBLEM_BY_ID;
  return map.get(f.reward)!;
}

/** The feat that pays a reward (null: none). */
export const featForReward = (kind: FeatKind, reward: string): FeatDef | null => FEATS.find((f) => f.kind === kind && f.reward === reward) ?? null;

export const KIND_LABEL: Record<FeatKind, string> = { charm: 'Charm', card: 'Calling card', emblem: 'Emblem' };

// ---------------------------------------------------------------------------------------------
// Kill counter
// ---------------------------------------------------------------------------------------------

/** Career kills with a gun before its receiver gets a kill counter. */
export const COUNTER_KILLS = 500;

type StatsLike = { stats?: Record<string, number> };

/** Can this gun show a kill counter (career kills with it)? Classable guns only. */
export function counterUnlocked(p: StatsLike, weapon: string): boolean {
  const def = WEAPON_BY_ID.get(weapon);
  return !!def && !def.wonder && (def.slot === 'primary' || def.slot === 'secondary') && weaponKillCount(p, weapon) >= COUNTER_KILLS;
}

/** Does a loadout weapon show its counter? On by default once unlocked; `counter: false` hides it. */
export const counterShown = (p: StatsLike, w: { weapon: string; counter?: boolean }): boolean => w.counter !== false && counterUnlocked(p, w.weapon);

// ---------------------------------------------------------------------------------------------
// Profile state (`profile.ext.feats`)
// ---------------------------------------------------------------------------------------------

export interface FeatsExt {
  /** Feat id -> when it was earned (ms since epoch). */
  earned: Record<string, number>;
  /** Equipped calling card id. */
  card?: string;
}

type ExtLike = { ext: Record<string, unknown> };
type ProfileLike = ExtLike & StatsLike;

/** Read (creating if needed) the feats block on a profile. Server side. */
export function featsExt(p: ExtLike): FeatsExt {
  let e = p.ext.feats as FeatsExt | undefined;
  if (!e || typeof e !== 'object') p.ext.feats = e = { earned: {} };
  if (!e.earned || typeof e.earned !== 'object') e.earned = {};
  return e;
}

/** Same as `featsExt` without mutating (client side, read only). */
export function readFeatsExt(p: Partial<ExtLike> | null | undefined): FeatsExt {
  const e = p?.ext?.feats as Partial<FeatsExt> | undefined;
  return { earned: e?.earned && typeof e.earned === 'object' ? e.earned : {}, ...(typeof e?.card === 'string' ? { card: e.card } : {}) };
}

export const featEarned = (p: Partial<ExtLike> | null | undefined, featId: string): boolean => readFeatsExt(p).earned[featId] !== undefined;

/** Mark a feat earned. Returns true if it was new. */
export function earnFeat(p: ExtLike, featId: string, now = Date.now()): boolean {
  const e = featsExt(p);
  if (e.earned[featId] !== undefined || !FEAT_BY_ID.has(featId)) return false;
  e.earned[featId] = now;
  return true;
}

const ownsReward = (p: Partial<ExtLike> | null | undefined, kind: FeatKind, reward: string): boolean => {
  const f = featForReward(kind, reward);
  return !!f && featEarned(p, f.id);
};
export const ownsCharm = (p: Partial<ExtLike> | null | undefined, charm: string) => ownsReward(p, 'charm', charm);
export const ownsCard = (p: Partial<ExtLike> | null | undefined, card: string) => ownsReward(p, 'card', card);
/** Is this a career emblem the profile has earned? (False for prestige emblems and unknown ids.) */
export const featEmblemUnlocked = (p: Partial<ExtLike> | null | undefined, emblem: string) => FEAT_EMBLEM_BY_ID.has(emblem) && ownsReward(p, 'emblem', emblem);

/** Charms the profile owns, in list order. */
export const ownedCharms = (p: Partial<ExtLike> | null | undefined): RewardDef[] => CHARMS.filter((c) => ownsCharm(p, c.id));

/** The equipped calling card if still owned. */
export function equippedCard(p: Partial<ExtLike> | null | undefined): string | null {
  const c = readFeatsExt(p).card;
  return c && ownsCard(p, c) ? c : null;
}

/** Career count key of a 'count' feat. */
export const featStat = (featId: string) => `feats.${featId}`;

export interface FeatProgress {
  def: FeatDef;
  earned: boolean;
  have: number;
  need: number;
  /** 0..1 (1 once earned). */
  fraction: number;
  /** Earned: the reward; else for counted feats the bar text ("12/25"). */
  progress: string;
}

/** How far a profile is along a feat. */
export function featProgress(p: ProfileLike, def: FeatDef): FeatProgress {
  const earned = featEarned(p, def.id);
  const have = def.source === 'count' ? (p.stats?.[featStat(def.id)] ?? 0) : def.source === 'kills' ? (p.stats?.kills ?? 0) : def.source === 'aurora' ? gunsWithCamo(p, 'mastery_aurora') : def.source === 'charms' ? ownedCharms(p).length : earned ? 1 : 0;
  const need = def.goal;
  const fraction = earned ? 1 : Math.max(0, Math.min(1, have / need));
  const fmt = (n: number) => n.toLocaleString('en-US');
  return { def, earned, have, need, fraction, progress: earned ? 'Earned' : def.source === 'once' ? 'Not yet' : `${fmt(Math.min(have, need))}/${fmt(need)}` };
}

/**
 * Earn every counted feat whose goal the profile already meets (career kills, Aurora guns,
 * counted feats, all charms). Feats are otherwise only checked as events happen, so progress
 * made before a feat existed would wait for the next qualifying event. Returns the new ids.
 */
export function catchUpFeats(p: ProfileLike, now = Date.now()): string[] {
  const out: string[] = [];
  // Charms first, so 'charms_all' (listed after them) sees them.
  for (const f of FEATS) {
    if (f.source === 'once') continue;
    const pr = featProgress(p, f);
    if (!pr.earned && pr.have >= pr.need && earnFeat(p, f.id, now)) out.push(f.id);
  }
  return out;
}

/** Every feat's progress, in list order. */
export const featList = (p: ProfileLike): FeatProgress[] => FEATS.map((f) => featProgress(p, f));

// ---------------------------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------------------------

/**
 * The inside of Nuketown's moving-truck trailer (src/shared/maps/nuketown.ts `trailer`: walls
 * x 1.7 .. 4.4, z -10.2 .. -2.2, 0.1 thick; cargo floor top 1.2; roof 3.8): feet inside the walls,
 * on or above the floor and under the roof.
 */
export const NUKETOWN_CARGO = { map: 'nuketown', min: { x: 1.8, y: 1.1, z: -10.1 }, max: { x: 4.3, y: 3.68, z: -2.3 } } as const;

export function inCargoBox(map: string, pos: { x: number; y: number; z: number }): boolean {
  const b = NUKETOWN_CARGO;
  return map === b.map && pos.x >= b.min.x && pos.x <= b.max.x && pos.z >= b.min.z && pos.z <= b.max.z && pos.y >= b.min.y && pos.y <= b.max.y;
}
