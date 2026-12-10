/**
 * Soldier voice callouts (pure, unit-tested): which line to say for an event, and the throttle
 * that keeps them from piling up. voice.ts plays them; index.ts hooks the game events.
 */

/** Higher interrupts lower; equal or lower waits its turn (or is dropped when the gap is short). */
export const PRIORITY = { chatter: 1, friendly: 2, enemy: 3, danger: 4 } as const;
export type Priority = (typeof PRIORITY)[keyof typeof PRIORITY];

/**
 * Every line, by clip id. The clips are ElevenLabs takes rendered by scripts/gen-callouts.ts into
 * assets/sfx/vo_<id>_<take>.mp3 (`radio`: the squad over comms, EQ'd thin; otherwise your own voice).
 */
export const LINES = {
  frag_out: { text: 'Frag out!' },
  semtex_out: { text: 'Semtex out!' },
  flash_out: { text: 'Flash out!' },
  concussion_out: { text: 'Concussion out!' },
  reloading: { text: 'Reloading!' },
  grenade: { text: 'Grenade!' },
  enemy_uav: { text: 'Enemy spy plane spotted!', radio: true },
  enemy_counter_uav: { text: "Enemy counter spy plane up! Radar's jammed!", radio: true },
  enemy_rcxd: { text: 'Enemy RC-XD incoming!', radio: true },
  enemy_sam_turret: { text: 'Enemy SAM turret is up!', radio: true },
  enemy_care_package: { text: 'Enemy care package inbound!', radio: true },
  enemy_napalm: { text: 'Enemy napalm inbound! Take cover!', radio: true },
  enemy_sentry_gun: { text: 'Enemy sentry gun up! Watch it!', radio: true },
  enemy_mortar: { text: 'Enemy mortars inbound!', radio: true },
  enemy_attack_helicopter: { text: 'Enemy chopper overhead!', radio: true },
  enemy_valkyrie: { text: 'Enemy Valkyrie rockets! Heads up!', radio: true },
  enemy_blackbird: { text: 'Enemy Blackbird overhead!', radio: true },
  enemy_rolling_thunder: { text: 'Enemy bomber inbound!', radio: true },
  enemy_chopper_gunner: { text: 'Enemy chopper gunner! Get inside!', radio: true },
  enemy_glitch: { text: "Our systems are down! We've been glitched!", radio: true },
  enemy_attack_dogs: { text: 'Enemy dogs! Watch your back!', radio: true },
  enemy_nuke: { text: 'Enemy nuke inbound!', radio: true },
  friendly_uav: { text: 'Friendly spy plane online.', radio: true },
  friendly_counter_uav: { text: "Counter spy plane up. Their radar's down.", radio: true },
  friendly_rcxd: { text: 'RC-XD out.', radio: true },
  friendly_sam_turret: { text: 'SAM turret is up.', radio: true },
  friendly_care_package: { text: 'Care package inbound.', radio: true },
  friendly_napalm: { text: 'Friendly napalm inbound.', radio: true },
  friendly_sentry_gun: { text: 'Sentry gun is up.', radio: true },
  friendly_mortar: { text: 'Friendly mortars inbound.', radio: true },
  friendly_attack_helicopter: { text: 'Friendly chopper on station.', radio: true },
  friendly_valkyrie: { text: 'Valkyrie rockets away.', radio: true },
  friendly_blackbird: { text: 'Blackbird online.', radio: true },
  friendly_rolling_thunder: { text: 'Friendly bomber inbound.', radio: true },
  friendly_chopper_gunner: { text: 'Chopper gunner on station.', radio: true },
  friendly_glitch: { text: "Glitch is live. They're blind.", radio: true },
  friendly_attack_dogs: { text: 'Dogs released.', radio: true },
  friendly_nuke: { text: 'Tactical nuke incoming!', radio: true },
} as const satisfies Record<string, { text: string; radio?: boolean }>;
export type LineId = keyof typeof LINES;

/** Takes rendered per line (played round-robin so repeats don't sound canned). */
export const TAKES = 2;
export const clipFiles = (id: LineId) => Array.from({ length: TAKES }, (_, i) => `vo_${id}_${i}`);

export interface Callout {
  line: LineId;
  priority: Priority;
  /** Same key within its cooldown is dropped ("Reloading!" spam). */
  key: string;
}

/** Seconds between any two callouts, and between two of the same key. */
export const MIN_GAP = 1.1;
export const KEY_COOLDOWN: Record<string, number> = { reload: 9, grenade: 2.5, throw: 1.5 };
const DEFAULT_KEY_COOLDOWN = 4;

/** Rough spoken length of a line (s): the throttle treats it as talking until then. */
export const lineSeconds = (id: LineId) => 0.6 + LINES[id].text.length * 0.065;

const THROW_LINES: Record<string, LineId> = { frag: 'frag_out', semtex: 'semtex_out', flashbang: 'flash_out', concussion: 'concussion_out' };

/** Your own throw: lethal / tactical id -> line (none for the tomahawk and unknowns). */
export function throwCallout(equip: string): Callout | null {
  const line = THROW_LINES[equip];
  return line ? { line, priority: PRIORITY.chatter, key: 'throw' } : null;
}

/** A killstreak went live: `side` is whose it is to me. */
export function streakCallout(id: string, side: 'mine' | 'friendly' | 'enemy'): Callout | null {
  const enemy = side === 'enemy';
  const line = `${enemy ? 'enemy' : 'friendly'}_${id}`;
  if (!(line in LINES)) return null;
  return { line: line as LineId, priority: enemy ? PRIORITY.enemy : PRIORITY.friendly, key: `ks:${id}:${enemy ? 'enemy' : 'friend'}` };
}

export const RELOAD: Callout = { line: 'reloading', priority: PRIORITY.chatter, key: 'reload' };
export const GRENADE: Callout = { line: 'grenade', priority: PRIORITY.danger, key: 'grenade' };

/**
 * The throttle. `offer` returns what to do with a new callout at time `now` (seconds): 'say'
 * (nobody is talking and the gap has passed), 'interrupt' (a line is still playing but this one
 * matters more: cut it), or 'drop'. A line counts as talking for `lineSeconds` after it starts.
 */
export class CalloutGate {
  private freeAt = -Infinity;
  private current: Priority = PRIORITY.chatter;
  private byKey = new Map<string, number>();

  offer(c: Callout, now: number): 'say' | 'interrupt' | 'drop' {
    const last = this.byKey.get(c.key);
    if (last !== undefined && now - last < (KEY_COOLDOWN[c.key] ?? DEFAULT_KEY_COOLDOWN)) return 'drop';
    const talking = now < this.freeAt;
    let verdict: 'say' | 'interrupt' | 'drop';
    if (talking) verdict = c.priority > this.current ? 'interrupt' : 'drop';
    else verdict = now >= this.freeAt + MIN_GAP || c.priority >= PRIORITY.danger ? 'say' : 'drop';
    if (verdict === 'drop') return verdict;
    this.byKey.set(c.key, now);
    this.freeAt = now + lineSeconds(c.line);
    this.current = c.priority;
    return verdict;
  }

  reset(): void {
    this.freeAt = -Infinity;
    this.current = PRIORITY.chatter;
    this.byKey.clear();
  }
}
