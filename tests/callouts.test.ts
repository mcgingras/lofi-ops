import { describe, expect, it } from 'vitest';
import { CalloutGate, clipFiles, GRENADE, lineSeconds, LINES, MIN_GAP, PRIORITY, RELOAD, streakCallout, throwCallout } from '../src/client/features/callouts/lines';

describe('callout lines', () => {
  it('calls your own throws by kind, and nothing for the tomahawk', () => {
    expect(throwCallout('frag')?.line).toBe('frag_out');
    expect(throwCallout('flashbang')?.line).toBe('flash_out');
    expect(throwCallout('concussion')?.line).toBe('concussion_out');
    expect(throwCallout('tomahawk')).toBeNull();
  });

  it('warns about enemy streaks louder than it reports friendly ones', () => {
    const enemy = streakCallout('rcxd', 'enemy')!;
    expect(LINES[enemy.line].text).toBe('Enemy RC-XD incoming!');
    expect(enemy.priority).toBe(PRIORITY.enemy);
    expect(streakCallout('uav', 'friendly')!.line).toBe('friendly_uav');
    expect(streakCallout('uav', 'mine')!.priority).toBe(PRIORITY.friendly);
    expect(streakCallout('pack_a_punch', 'enemy')).toBeNull();
    expect(streakCallout('not_a_streak', 'enemy')).toBeNull();
  });

  it('has a line for every streak worth calling, each side', () => {
    for (const id of ['uav', 'counter_uav', 'rcxd', 'napalm', 'mortar', 'attack_helicopter', 'chopper_gunner', 'attack_dogs', 'nuke']) {
      expect(streakCallout(id, 'enemy')).not.toBeNull();
      expect(streakCallout(id, 'friendly')).not.toBeNull();
    }
    expect(clipFiles('grenade')).toEqual(['vo_grenade_0', 'vo_grenade_1']);
  });
});

describe('CalloutGate', () => {
  it('drops a line while another of equal or lower weight is talking', () => {
    const g = new CalloutGate();
    expect(g.offer(throwCallout('frag')!, 0)).toBe('say');
    expect(g.offer(RELOAD, 0.2)).toBe('drop');
  });

  it('lets danger cut in over chatter', () => {
    const g = new CalloutGate();
    g.offer(RELOAD, 0);
    expect(g.offer(GRENADE, 0.3)).toBe('interrupt');
  });

  it('waits the minimum gap after a line ends, and the per-line cooldown', () => {
    const g = new CalloutGate();
    g.offer(RELOAD, 0);
    const end = lineSeconds('reloading');
    expect(g.offer(throwCallout('frag')!, end + MIN_GAP / 2)).toBe('drop');
    expect(g.offer(throwCallout('frag')!, end + MIN_GAP)).toBe('say');
    expect(g.offer(RELOAD, 7)).toBe('drop'); // "Reloading!" at most every 9 s
    expect(g.offer(RELOAD, 9.5)).toBe('say');
  });

  it('forgets everything on reset', () => {
    const g = new CalloutGate();
    g.offer(RELOAD, 0);
    g.reset();
    expect(g.offer(RELOAD, 0.1)).toBe('say');
  });
});
