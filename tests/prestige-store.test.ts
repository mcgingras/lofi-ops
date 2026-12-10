/**
 * Prestige vs. the Store and the class picker. BO1 rule: CoD Points carry over, purchases don't,
 * so after a prestige you buy your guns, attachments and cosmetics again as their levels reopen.
 * The Store must show them as not owned (and sell them again), and Create-a-Class / the class
 * picker must show the class you will actually spawn with.
 */
import { describe, expect, it } from 'vitest';
import progression from '../src/server/features/progression/index';
import { enterPrestige } from '../src/server/features/progression/rules';
import { ATTACHMENT_BY_ID } from '../src/shared/defs/attachments';
import { KILLSTREAKS } from '../src/shared/defs/killstreaks';
import { PERKS } from '../src/shared/defs/perks';
import { XP_TABLE, xpForLevel } from '../src/shared/defs/progression';
import { canUse, enforceLoadout, keyOf, lockReason, purchase, storeItem } from '../src/shared/defs/store';
import { gateLoadout, isUnlocked } from '../src/shared/defs/unlocks';
import { WEAPON_BY_ID } from '../src/shared/defs/weapons';
import { itemLock, spawnClass, validateLoadout } from '../src/shared/frontend/loadout-rules';
import { storeGun, storeGunGroups } from '../src/shared/frontend/store-browse';
import { cloneLoadout, DEFAULT_LOADOUTS } from '../src/shared/loadout';
import { newProfile, type Profile } from '../src/shared/profile';

const GUN = 'commando'; // level 14, sold for CP
const gunLevel = WEAPON_BY_ID.get(GUN)!.unlockLevel;
const att = WEAPON_BY_ID.get(GUN)!.attachments.find((a) => !ATTACHMENT_BY_ID.get(a)?.unlockKills)!;
const perk = PERKS.find((k) => k.unlockLevel > 1)!;
const streak = KILLSTREAKS.find((k) => k.unlockLevel > 1)!;
/** A non-starter gun with level gate 1, bought before the prestige. */
const LEVEL1_GUN = WEAPON_BY_ID.get('ak74u')!.unlockLevel <= 4 ? 'ak74u' : '';

/** A level-50 profile that bought guns, an attachment and a reticle and built a class with them. */
function veteran(): Profile {
  const p = newProfile('p', 'Vet');
  p.level = 50;
  p.xp = XP_TABLE[50]!;
  p.codPoints = 100_000;
  for (const key of [keyOf.weapon(GUN), keyOf.attachment(GUN, att), keyOf.reticle('chevron'), keyOf.weapon(LEVEL1_GUN)]) expect(purchase(p, key).ok).toBe(true);
  p.ext.economy = { equipped: { reticle: 'chevron', emblem: 'plain' } };
  const built = validateLoadout(p, { ...cloneLoadout(DEFAULT_LOADOUTS[0]!), name: 'Vet', primary: { weapon: GUN, attachments: [att], camo: 'none' }, perks: [perk.id], killstreaks: [streak.id] });
  expect(built.problems).toEqual([]);
  p.loadouts[0] = built.loadout;
  return p;
}

/** What the server spawns a human with for class `i` (progression gate, then economy ownership). */
const spawned = (p: Profile, i: number) => enforceLoadout(p, gateLoadout(p, p.loadouts[i]!).loadout).loadout;

describe('after a prestige', () => {
  const p = veteran();
  const cp = p.codPoints;
  expect(enterPrestige(p).ok).toBe(true);
  p.level = 4; // Create-a-Class open again; the Commando still level-locked
  p.xp = xpForLevel(4);

  it('purchases are gone: the Store shows nothing bought, CoD Points and the emblem stay', () => {
    expect(p.codPoints).toBe(cp);
    expect(p.owned).toContain('prestige_1');
    for (const k of p.owned) expect(storeItem(k)?.starter ?? true).toBe(true); // only starters / non-store ids
    const gun = storeGun(p, GUN)!;
    expect(gun.owned).toBe(false);
    expect(gun.state).toBe('locked');
    expect(gun.requirement).toBe(`Level ${gunLevel}`);
    expect(gun.attachments.find((a) => a.id === att)!.owned).toBe(false);
    for (const g of storeGunGroups(p).flatMap((x) => x.guns)) expect(g.owned).toBe(storeItem(keyOf.weapon(g.id))!.free);
    expect((p.ext.economy as { equipped: { reticle: string } }).equipped.reticle).toBe('dot');
  });

  it('the Store sells them again once their level is back', () => {
    expect(lockReason(p, keyOf.weapon(GUN))).toBe('level');
    expect(storeGun(p, LEVEL1_GUN)!.state).toBe('buy');
    expect(purchase(p, keyOf.weapon(LEVEL1_GUN)).ok).toBe(true);
    expect(storeGun(p, LEVEL1_GUN)!.state).toBe('owned');
    expect(p.codPoints).toBe(cp - storeItem(keyOf.weapon(LEVEL1_GUN))!.price);
    expect(storeGun(p, 'ak47')!.state).toBe('owned'); // starters never need buying
  });

  it('Create-a-Class and the class picker only offer and show what the spawn gives', () => {
    expect(itemLock(p, 'weapon', GUN).unlocked).toBe(false);
    expect(itemLock(p, 'attachment', att, GUN).unlocked).toBe(false);
    for (let i = 0; i < p.loadouts.length; i++) {
      const shown = spawnClass(p, i);
      const real = spawned(p, i);
      expect(shown.primary.weapon).toBe(real.primary.weapon);
      expect(shown.secondary.weapon).toBe(real.secondary.weapon);
      for (const w of [shown.primary, shown.secondary]) {
        expect(canUse({ ...p }, keyOf.weapon(w.weapon))).toBe(true);
        for (const a of w.attachments) expect(isUnlocked(p, 'attachment', a, w.weapon) && canUse({ ...p }, keyOf.attachment(w.weapon, a))).toBe(true);
      }
      for (const id of shown.perks) expect(isUnlocked(p, 'perk', id)).toBe(true);
      for (const id of shown.killstreaks) expect(isUnlocked(p, 'killstreak', id)).toBe(true);
    }
    expect(spawnClass(p, 0).primary.weapon).not.toBe(GUN);
  });

  it('back at the level, the gun must be bought again before the class uses it', () => {
    const q = structuredClone(p);
    q.level = gunLevel;
    q.xp = xpForLevel(gunLevel);
    expect(storeGun(q, GUN)!.state).toBe('buy');
    expect(spawnClass(q, 0).primary.weapon).not.toBe(GUN);
    expect(purchase(q, keyOf.weapon(GUN)).ok).toBe(true);
    expect(spawnClass(q, 0).primary.weapon).toBe(GUN); // the saved class comes back
  });
});

describe('profiles that prestiged before the fix', () => {
  it('on load, purchases locked again and stale level unlocks are dropped', () => {
    const p = veteran();
    // Old save: prestige 1, level 4. `owned` kept the pre-prestige purchases, `unlocks` lists level-50 items.
    Object.assign(p, { prestige: 1, level: 4, xp: xpForLevel(4), selectedLoadout: 7 });
    p.unlocks.push(GUN, perk.id, streak.id, 'class:5');
    expect(storeGun(p, GUN)!.owned).toBe(true); // the bug: the Store says Owned
    expect(itemLock(p, 'perk', perk.id).unlocked).toBe(perk.unlockLevel <= 4); // CaC reads stale unlocks...
    const stalePerk = PERKS.find((k) => k.unlockLevel > 4)!;
    p.unlocks.push(stalePerk.id);
    expect(itemLock(p, 'perk', stalePerk.id).unlocked).toBe(true); // ...and offers what the spawn strips
    expect(isUnlocked(p, 'perk', stalePerk.id)).toBe(false);

    progression.profileLoaded!(p);

    expect(p.owned).not.toContain(keyOf.weapon(GUN));
    expect(p.owned).not.toContain(keyOf.attachment(GUN, att));
    expect(p.owned).not.toContain(keyOf.reticle('chevron'));
    expect(p.owned).toContain(keyOf.weapon(LEVEL1_GUN)); // gate open: may have been bought again, kept
    expect(storeGun(p, GUN)!.state).toBe('locked');
    expect((p.ext.economy as { equipped: { reticle: string } }).equipped.reticle).toBe('dot');
    expect(p.unlocks).not.toContain(stalePerk.id);
    expect(p.unlocks).not.toContain('class:5');
    expect(p.selectedLoadout).toBe(0);
    expect(itemLock(p, 'perk', stalePerk.id).unlocked).toBe(false);
    expect(p.codPoints).toBeGreaterThan(0);
  });

  it('leaves profiles that never prestiged alone', () => {
    const p = veteran();
    const owned = [...p.owned];
    progression.profileLoaded!(p);
    expect(p.owned).toEqual(owned);
  });
});
