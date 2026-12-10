/**
 * Per-weapon camo challenges (owner: economy): the MW2 and Mastery collections' unlock rules,
 * shared by the store (gun page, Camos tab), Create-a-Class, the save / setCamo RPCs, the spawn
 * check and the progression tracker's unlock popups. Pure.
 *
 * A collection camo is open on a gun once the player's career record meets its `weaponChallenge`
 * (see `WeaponCamoChallenge`): per-weapon stat counts (`stats['weapon.<id>.kills|headshots|doubles|fives']`,
 * kept by the progression tracker; they survive prestige), other camos open on that gun, or an
 * account-wide count of guns with a camo. Unlocked camos are free and stay unlocked (the record is
 * never reset).
 *
 * Fit: MW2 camos go on primaries only (as in MW2). Mastery camos go on every classable gun: primary
 * or secondary slot, not a wonder weapon, launcher or special (knife, crossbow, ballistic knife).
 */
import { CAMO_BY_ID, MASTERY_CAMOS, MW2_CAMOS, WEAPON_CAMO_STATS, type CamoDef, type WeaponCamoStat } from './camos';
import { WEAPON_BY_ID, type WeaponDef } from './weapons';

type StatsLike = { stats?: Record<string, number> };
type Weapons = ReadonlyMap<string, WeaponDef>;
/** Account-wide counts (`gunsWithCamo`) already computed for one profile state: pass one map across many progress calls (a store page). */
export type CamoMemo = Map<string, number>;

/** A per-weapon career stat (the combat record): kills, headshots, doubles, fives. */
export const weaponStatCount = (p: StatsLike, weapon: string, stat: WeaponCamoStat) => p.stats?.[`weapon.${weapon}.${stat}`] ?? 0;
/** Career kills with a weapon (the combat record). */
export const weaponKillCount = (p: StatsLike, weapon: string) => weaponStatCount(p, weapon, 'kills');
/** Career headshot kills with a weapon (the combat record). */
export const weaponHeadshotCount = (p: StatsLike, weapon: string) => weaponStatCount(p, weapon, 'headshots');

export const isWeaponChallengeCamo = (def: CamoDef | undefined): boolean => !!def?.weaponChallenge;

/** Can this camo go on this gun at all? See the module comment for each collection's rule. */
export function camoFitsWeapon(def: CamoDef, weapon: WeaponDef | undefined): boolean {
  if (!def.weaponChallenge) return true;
  if (!weapon || weapon.wonder) return false;
  if (def.collection === 'mastery') return (weapon.slot === 'primary' || weapon.slot === 'secondary') && weapon.class !== 'launcher' && weapon.class !== 'special';
  return weapon.slot === 'primary';
}

/** What a camo that doesn't fit says instead of progress. */
const fitText = (def: CamoDef) => (def.collection === 'mastery' ? 'Not for this weapon' : 'Primary weapons only');

/** Stat requirement nouns (singular): "25 double kills", "3/10 AK-47 five-kill streaks". */
const STAT_NOUN: Record<WeaponCamoStat, string> = { kills: 'kill', headshots: 'headshot', doubles: 'double kill', fives: 'five-kill streak' };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** On how many guns (that it fits) is `camo` open? Account-wide (Prism's requirement). */
export function gunsWithCamo(p: StatsLike, camoId: string, weapons: Weapons = WEAPON_BY_ID, memo?: CamoMemo): number {
  const known = memo?.get(camoId);
  if (known !== undefined) return known;
  const camo = CAMO_BY_ID.get(camoId);
  let n = 0;
  if (camo) for (const [id, w] of weapons) if (w.id === id && camoFitsWeapon(camo, w) && camoOpen(p, camo, id, weapons)) n++;
  memo?.set(camoId, n);
  return n;
}

/** Is the camo's challenge met on this gun (ignoring fit)? The cheap boolean behind every check. */
function challengeMet(p: StatsLike, camo: CamoDef, weaponId: string, weapons: Weapons): boolean {
  const ch = camo.weaponChallenge!;
  for (const stat of WEAPON_CAMO_STATS) if (weaponStatCount(p, weaponId, stat) < (ch[stat] ?? 0)) return false;
  for (const id of ch.camos ?? []) {
    const other = CAMO_BY_ID.get(id);
    if (!other || !camoOpen(p, other, weaponId, weapons)) return false;
  }
  if (ch.gunsWith && gunsWithCamo(p, ch.gunsWith.camo, weapons) < ch.gunsWith.guns) return false;
  return true;
}

function camoOpen(p: StatsLike, camo: CamoDef, weaponId: string, weapons: Weapons): boolean {
  return !!camo.weaponChallenge && camoFitsWeapon(camo, weapons.get(weaponId)) && challengeMet(p, camo, weaponId, weapons);
}

/** One requirement of a challenge on one gun: so far / needed, and its text. */
export interface CamoRequirement {
  kind: WeaponCamoStat | 'camos' | 'guns';
  have: number;
  need: number;
  /** "37/150 AK-47 kills", "2/4 AK-47 Mastery camos", "Aurora on 4/10 guns". */
  progress: string;
}

export interface WeaponCamoProgress {
  camo: CamoDef;
  weapon: string;
  /** Kills with the gun so far / needed (need 0 = no kill requirement). */
  kills: { have: number; need: number };
  /** Headshots with the gun so far / needed (need 0 = no headshot requirement). */
  headshots: { have: number; need: number };
  /** Every requirement of the challenge (stats, camos on this gun, guns with a camo), in that order. */
  requirements: CamoRequirement[];
  /** The camo fits the gun (MW2 camos: primaries only; Mastery: classable guns). */
  fits: boolean;
  unlocked: boolean;
  /** 0..1 towards the unlock (the slowest requirement). */
  fraction: number;
  /** "18/25 AK-47 headshots" (requirements still open), "Unlocked", "Primary weapons only". */
  progress: string;
  /** "Expert I · 5 headshots" / "Mastery III · 25 double kills" / "Free". */
  challenge: string;
}

/** One camo's challenge state for one gun, or null if the camo isn't a per-weapon challenge camo. */
export function weaponCamoProgress(p: StatsLike, camoId: string, weaponId: string, weapons: Weapons = WEAPON_BY_ID, memo?: CamoMemo): WeaponCamoProgress | null {
  const camo = CAMO_BY_ID.get(camoId);
  return camo ? challengeProgress(p, camo, weaponId, weapons, memo) : null;
}

/** `weaponCamoProgress` for a def in hand (null if it has no `weaponChallenge`). */
export function challengeProgress(p: StatsLike, camo: CamoDef, weaponId: string, weapons: Weapons = WEAPON_BY_ID, memo?: CamoMemo): WeaponCamoProgress | null {
  if (!camo.weaponChallenge) return null;
  const ch = camo.weaponChallenge;
  const wdef = weapons.get(weaponId);
  const wName = wdef?.name ?? weaponId;
  const fits = camoFitsWeapon(camo, wdef);
  const reqs: CamoRequirement[] = [];
  const needs: string[] = [];
  for (const stat of WEAPON_CAMO_STATS) {
    const need = ch[stat] ?? 0;
    if (!need) continue;
    const have = weaponStatCount(p, weaponId, stat);
    reqs.push({ kind: stat, have, need, progress: `${have}/${need} ${wName} ${STAT_NOUN[stat]}s` });
    needs.push(plural(need, STAT_NOUN[stat]));
  }
  if (ch.camos?.length) {
    const defs = ch.camos.map((id) => CAMO_BY_ID.get(id)).filter((d): d is CamoDef => !!d);
    const have = defs.filter((d) => camoOpen(p, d, weaponId, weapons)).length;
    reqs.push({ kind: 'camos', have, need: ch.camos.length, progress: `${have}/${ch.camos.length} ${wName} ${camo.collection === 'mastery' ? 'Mastery ' : ''}camos` });
    needs.push(defs.map((d) => d.name).join(' + '));
  }
  if (ch.gunsWith) {
    const name = CAMO_BY_ID.get(ch.gunsWith.camo)?.name ?? ch.gunsWith.camo;
    const have = gunsWithCamo(p, ch.gunsWith.camo, weapons, memo);
    reqs.push({ kind: 'guns', have, need: ch.gunsWith.guns, progress: `${name} on ${have}/${ch.gunsWith.guns} guns` });
    needs.push(`${name} on ${plural(ch.gunsWith.guns, 'gun')}`);
  }
  const open = reqs.every((r) => r.have >= r.need);
  const fraction = reqs.length ? Math.min(...reqs.map((r) => Math.min(1, r.have / r.need))) : 1;
  const missing = reqs.filter((r) => r.have < r.need).map((r) => r.progress);
  const stat = (k: WeaponCamoStat) => ({ have: weaponStatCount(p, weaponId, k), need: ch[k] ?? 0 });
  return {
    camo,
    weapon: weaponId,
    kills: stat('kills'),
    headshots: stat('headshots'),
    requirements: reqs,
    fits,
    unlocked: fits && open,
    fraction: fits ? fraction : 0,
    progress: !fits ? fitText(camo) : open ? 'Unlocked' : missing.join(', '),
    challenge: needs.length ? [ch.title, needs.join(' + ')].filter(Boolean).join(' · ') : 'Free',
  };
}

/** Is a per-weapon challenge camo open on this gun? (False for camos that aren't challenge camos.) */
export function weaponCamoUnlocked(p: StatsLike, camoId: string, weaponId: string, weapons: Weapons = WEAPON_BY_ID): boolean {
  const camo = CAMO_BY_ID.get(camoId);
  return !!camo && camoOpen(p, camo, weaponId, weapons);
}

/** Every Mastery camo's state for one gun, in ladder order. */
export function masteryCamoProgress(p: StatsLike, weaponId: string, weapons?: Weapons, memo?: CamoMemo): WeaponCamoProgress[] {
  return MASTERY_CAMOS.map((c) => weaponCamoProgress(p, c.id, weaponId, weapons, memo)!);
}

/** The ids of `defs` (default: the Mastery ladder) open on this gun now: snapshot before a kill for the unlock popup. */
export function openCamosOn(p: StatsLike, weaponId: string, defs: readonly CamoDef[] = MASTERY_CAMOS, weapons: Weapons = WEAPON_BY_ID): Set<string> {
  return new Set(defs.filter((c) => camoOpen(p, c, weaponId, weapons)).map((c) => c.id));
}

/** Camos of `defs` open on this gun now that weren't in the `before` snapshot (`openCamosOn`), in ladder order. */
export function camosOpenedSince(p: StatsLike, weaponId: string, before: ReadonlySet<string>, defs: readonly CamoDef[] = MASTERY_CAMOS, weapons: Weapons = WEAPON_BY_ID): CamoDef[] {
  return defs.filter((c) => !before.has(c.id) && camoOpen(p, c, weaponId, weapons));
}

/** Every MW2 camo's state for one gun, in MW2's order. */
export function mw2CamoProgress(p: StatsLike, weaponId: string, weapons?: ReadonlyMap<string, WeaponDef>): WeaponCamoProgress[] {
  return MW2_CAMOS.map((c) => weaponCamoProgress(p, c.id, weaponId, weapons)!);
}

/** MW2 camos a kill moves over their threshold (for the "new unlock" popup): before/after counts. */
export function mw2CamosUnlockedBetween(weaponId: string, before: { kills: number; headshots: number }, after: { kills: number; headshots: number }): CamoDef[] {
  const w = WEAPON_BY_ID.get(weaponId);
  const open = (c: CamoDef, n: { kills: number; headshots: number }) => n.kills >= (c.weaponChallenge!.kills ?? 0) && n.headshots >= (c.weaponChallenge!.headshots ?? 0);
  return MW2_CAMOS.filter((c) => camoFitsWeapon(c, w) && (c.weaponChallenge!.kills || c.weaponChallenge!.headshots) && !open(c, before) && open(c, after));
}
