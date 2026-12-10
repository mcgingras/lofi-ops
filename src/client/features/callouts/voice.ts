/**
 * Plays callouts: recorded voice clips (ElevenLabs takes from scripts/gen-callouts.ts, served from
 * /sfx/vo_<line>_<take>.mp3) through the game mix, so the master volume applies. The squad's
 * streak calls are EQ'd thin like a radio; your own lines play dry. A line whose clips are
 * missing stays silent. Level and on/off: `settings.ext.callouts` (Settings > Audio).
 */
import { sfx } from '../../game/audio';
import { settings } from '../../settings';
import { CalloutGate, clipFiles, LINES, type Callout, type LineId } from './lines';

declare module '../../settings' {
  interface SettingsExt {
    /** Soldier voice callouts ("Frag out!", "Enemy RC-XD incoming!"). Missing = on, level 0.8. */
    callouts?: { on: boolean; level: number };
  }
}

export const calloutSettings = () => settings.ext.callouts ?? { on: true, level: 0.8 };

/** One sfx id for every callout clip, so a more urgent line can cut off the current one. */
const sfxId = (line: LineId) => `vo.${line}`;
for (const line of Object.keys(LINES) as LineId[]) {
  const radio = 'radio' in LINES[line];
  sfx.registerSample(sfxId(line), { files: clipFiles(line), maxVoices: 1, gain: radio ? 1.3 : 1.1, ...(radio ? { highpass: 320, lowpass: 3600 } : {}) });
}

const gate = new CalloutGate();
const clock = () => performance.now() / 1000;
let playing: LineId | null = null;

/** Say a callout now, if the throttle and settings allow it. */
export function say(c: Callout | null): void {
  if (!c) return;
  const cfg = calloutSettings();
  if (!cfg.on || cfg.level <= 0.01) return;
  const verdict = gate.offer(c, clock());
  if (verdict === 'drop') return;
  if (playing) sfx.stop(sfxId(playing));
  playing = c.line;
  sfx.play(sfxId(c.line), { volume: cfg.level });
}

/** Leaving a match: stop talking and forget the cooldowns. */
export function hush(): void {
  if (playing) sfx.stop(sfxId(playing));
  playing = null;
  gate.reset();
}
