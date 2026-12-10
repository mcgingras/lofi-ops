/**
 * Client "intro" feature (auto-imported): a short music sting as you join a match (generated
 * takes, `modes.intro` in sfx-recipes.ts), cut off if you leave first. Toggle: Settings > Audio,
 * `settings.ext.intro`.
 */
import { sfx } from '../../game/audio';
import { registerMatchHook } from '../../registry';
import { settings } from '../../settings';

declare module '../../settings' {
  interface SettingsExt {
    /** Match intro music. Missing = on. */
    intro?: { on: boolean };
  }
}

export const introSettings = () => settings.ext.intro ?? { on: true };

export const INTRO_ID = 'modes.intro';
export const INTRO_VOLUME = 0.7;

registerMatchHook('intro', {
  start() {
    let left = false;
    if (introSettings().on) void sfx.ensureLoaded(INTRO_ID).then((ok) => ok && !left && sfx.play(INTRO_ID, { volume: INTRO_VOLUME }));
    return () => {
      left = true;
      sfx.stop(INTRO_ID);
    };
  },
});
