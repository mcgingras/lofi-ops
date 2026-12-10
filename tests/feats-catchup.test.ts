import { describe, expect, it } from 'vitest';
import progression from '../src/server/features/progression/index';
import { CHARMS, catchUpFeats, featEarned, FEATS } from '../src/shared/defs/feats';
import { Store } from '../src/server/store';

const charmFeats = FEATS.filter((f) => f.kind === 'charm');

describe('catchUpFeats: progress made before a feat was checked', () => {
  it('earns kill emblems already met, and only those', () => {
    const p = { ext: {} as Record<string, unknown>, stats: { kills: 5200 } as Record<string, number> };
    expect(catchUpFeats(p).sort()).toEqual(['kills_1000', 'kills_5000']);
    expect(featEarned(p, 'kills_10000')).toBe(false);
    expect(catchUpFeats(p)).toEqual([]);
  });

  it('earns counted charms at their goal, then Keyring once every charm is owned', () => {
    const stats: Record<string, number> = { 'feats.low_profile': 25, 'feats.field_medic': 24 };
    const p = { ext: {} as Record<string, unknown>, stats };
    expect(catchUpFeats(p)).toEqual(['low_profile']);
    for (const f of charmFeats) if (f.source === 'once') (p.ext.feats as { earned: Record<string, number> }).earned[f.id] = 1;
    for (const f of charmFeats) if (f.source === 'count') stats[`feats.${f.id}`] = f.goal;
    expect(catchUpFeats(p)).toContain('charms_all');
    expect(charmFeats.length).toBe(CHARMS.length);
  });

  it('runs when a stored profile loads', () => {
    const store = new Store(':memory:');
    const { profile } = store.authenticate(null, 'Vet');
    profile.stats.kills = 1500;
    progression.profileLoaded!(profile);
    expect(featEarned(profile, 'kills_1000')).toBe(true);
    expect(featEarned(profile, 'kills_5000')).toBe(false);
  });
});
