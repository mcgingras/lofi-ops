/**
 * Generated raw sound effects (ElevenLabs text-to-sound): grenades, gunshots and the match intro.
 * Writes audio-src/elevenlabs/<id>_<take>.mp3; scripts/sfx-build.ts cuts and levels them like any
 * other raw source (recipe src `el/<id>_<take>.mp3`). The prompts are original sound design in the
 * spirit of 2009-2010 military shooters: punchy, close, short environmental tails.
 *
 *   ELEVENLABS_API_KEY=... npx tsx scripts/gen-sfx-el.ts [--force] [id ...]
 *
 * Takes are random: regenerating changes the sound. Listen before replacing a shipped take
 * (pistol_0 came out as a double shot and is not used).
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { EL_DIR } from './sfx-sources';

const TAKES = 3;

const SOUNDS: Record<string, [prompt: string, seconds: number]> = {
  frag: ['close frag grenade explosion outdoors, sharp supersonic crack then a heavy chest-thumping boom, debris and dirt raining down, short slapback echo off buildings, punchy video game sound design', 2.5],
  semtex: ['sticky plastic explosive detonation, very sharp high-pressure crack with a tight punchy boom, metallic rattle, quick concrete echo, aggressive video game sound design', 2.2],
  flash: ['flashbang stun grenade going off in a room, an extremely sharp loud bang with a bright crack and a short ringing reverb tail, no rumble', 1.6],
  concussion: ['concussion grenade blast, deep muffled thump with a pressure wave whoomp and low rumble, ears ringing, short tail', 2.0],
  pin: ['grenade pin pulled and spoon flicking off, small metallic clink and spring ping, close-up foley', 0.6],
  bounce: ['metal hand grenade landing and bouncing twice on concrete, heavy small metal clunks, close-up foley', 0.8],
  ar: ['single assault rifle gunshot, close, punchy sharp crack with a deep body and a short outdoor tail echo, modern military shooter game weapon sound', 1.2],
  smg: ['single submachine gun shot, 9mm, snappy and tight with a quick mechanical clack, short room tail, punchy shooter game sound', 0.9],
  lmg: ['single heavy light machine gun shot, 7.62 rifle round, thick deep boom with a mechanical clatter and a rolling outdoor echo, punchy shooter game sound', 1.3],
  sniper: ['single bolt-action sniper rifle shot, huge sharp crack and a long rolling echo across a valley, powerful', 2.0],
  shotgun: ['single pump shotgun blast, 12 gauge, a wide loud boom with strong low end and a short tail, punchy shooter game sound', 1.3],
  pistol: ['single .45 pistol gunshot, close, sharp snappy crack with some body and a short tail, punchy shooter game sound', 0.9],
  magnum: ['single .357 magnum revolver gunshot, very loud sharp crack with a heavy boom and a ringing tail', 1.3],
  intro_dark: ['short cinematic intro sting for a military video game match start: dark tense low strings, a pulsing distorted synth bass, ticking percussion building, then two huge taiko and orchestral hits, ends on a low drone', 10],
};

async function main() {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error('ELEVENLABS_API_KEY is not set');
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const ids = args.filter((a) => !a.startsWith('--'));
  mkdirSync(EL_DIR, { recursive: true });
  for (const id of ids.length ? ids : Object.keys(SOUNDS)) {
    const s = SOUNDS[id];
    if (!s) throw new Error(`unknown sound ${id}`);
    for (let take = 0; take < TAKES; take++) {
      const out = resolve(EL_DIR, `${id}_${take}.mp3`);
      if (existsSync(out) && !force) continue;
      const res = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
        method: 'POST',
        headers: { 'xi-api-key': key, 'content-type': 'application/json' },
        body: JSON.stringify({ text: s[0], duration_seconds: s[1], model_id: 'eleven_text_to_sound_v3', prompt_influence: 0.5 }),
      });
      if (!res.ok) throw new Error(`${id}_${take}: ${res.status} ${(await res.text()).slice(0, 200)}`);
      writeFileSync(out, Buffer.from(await res.arrayBuffer()));
      console.log(`wrote ${id}_${take}.mp3`);
    }
  }
}

if (process.argv[1] === import.meta.filename) await main();
