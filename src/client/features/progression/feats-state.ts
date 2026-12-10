/**
 * Client copy of what the feats server side pushes (server/features/progression/feats.ts):
 *
 *   featsState.cards      player id -> calling card (scoreboard, killer card)
 *   featsState.charms     player id -> weapon id -> charm (first and third person)
 *   featsState.counters   my guns with a kill counter -> career kills
 *
 * Not cleared between matches: joining a room resends everyone's cards and charms (overwriting),
 * and every spawn resends my counters and my charms.
 */
import '../../../shared/defs/progression-messages';
import { onFeature } from '../../registry';

class FeatsState {
  cards = new Map<string, string | null>();
  charms = new Map<string, Record<string, string>>();
  counters = new Map<string, number>();
  /** Bumped on every change (cheap "did anything change" checks for the 3D side). */
  rev = 0;

  cardOf(playerId: string): string | null {
    return this.cards.get(playerId) ?? null;
  }
  charmOf(playerId: string, weaponId: string): string | null {
    return this.charms.get(playerId)?.[weaponId] ?? null;
  }
  counterOf(weaponId: string): number | null {
    return this.counters.get(weaponId) ?? null;
  }
  clear(): void {
    this.cards.clear();
    this.charms.clear();
    this.counters.clear();
    this.rev++;
  }
}

export const featsState = new FeatsState();

onFeature('progression.cards', (d) => {
  for (const [id, card] of Object.entries(d.cards)) featsState.cards.set(id, card);
  featsState.rev++;
});
onFeature('progression.gear', (d) => {
  featsState.charms.set(d.p, { ...d.charms });
  featsState.rev++;
});
onFeature('progression.counters', (d) => {
  if (d.reset) featsState.counters.clear();
  for (const [id, n] of Object.entries(d.counters)) featsState.counters.set(id, n);
  featsState.rev++;
});
