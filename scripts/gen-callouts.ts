/**
 * Renders the soldier voice callouts (src/client/features/callouts/lines.ts) with ElevenLabs text
 * to speech into assets/sfx/vo_<line>_<take>.mp3, TAKES takes per line.
 *
 *   ELEVENLABS_API_KEY=... npx tsx scripts/gen-callouts.ts            # only missing clips
 *   ELEVENLABS_API_KEY=... npx tsx scripts/gen-callouts.ts --force    # re-render everything
 *   ... scripts/gen-callouts.ts frag_out grenade                      # just these lines
 *
 * Voices: ELEVENLABS_VOICE_SELF (your soldier's own lines) and ELEVENLABS_VOICE_SQUAD (the squad on
 * the radio calling streaks); ELEVENLABS_MODEL picks the model. With ffmpeg (FFMPEG=/path, default
 * /opt/homebrew/bin/ffmpeg) each take is trimmed of silence, loudness-normalised and written mono
 * at 96 kbps like the other shipped sounds; without it the ElevenLabs MP3 is saved as is.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { clipFiles, LINES, type LineId } from '../src/client/features/callouts/lines';

const KEY = process.env.ELEVENLABS_API_KEY;
// Premade voices (usable on a free plan): Harry "Fierce Warrior" for you, Adam "Dominant, Firm" for the squad.
const SELF = process.env.ELEVENLABS_VOICE_SELF ?? 'SOYHLrjzK2X1ezoPC6cr';
const SQUAD = process.env.ELEVENLABS_VOICE_SQUAD ?? 'pNInz6obpgDQGcFmaJgB';
const MODEL = process.env.ELEVENLABS_MODEL ?? 'eleven_multilingual_v2';
const FFMPEG = process.env.FFMPEG ?? '/opt/homebrew/bin/ffmpeg';
const OUT = resolve(import.meta.dirname, '../assets/sfx');

if (!KEY) {
  console.error('Set ELEVENLABS_API_KEY (an ElevenLabs API key with text-to-speech access).');
  process.exit(1);
}

const args = process.argv.slice(2);
const force = args.includes('--force');
const only = args.filter((a) => !a.startsWith('--'));
for (const a of only) if (!(a in LINES)) throw new Error(`unknown line ${a}`);
const lines = (only.length ? only : Object.keys(LINES)) as LineId[];
const haveFfmpeg = existsSync(FFMPEG);
if (!haveFfmpeg) console.warn(`ffmpeg not found at ${FFMPEG}: saving raw ElevenLabs MP3s`);

async function tts(text: string, voice: string, seed: number): Promise<Buffer> {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': KEY!, 'content-type': 'application/json', accept: 'audio/mpeg' },
    // Low stability and some style: urgent, a little different every take.
    body: JSON.stringify({ text, model_id: MODEL, seed, voice_settings: { stability: 0.3, similarity_boost: 0.8, style: 0.55, use_speaker_boost: true } }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Trim leading/trailing silence, normalise to about -16 LUFS, mono 44.1 kHz, 96 kbps. */
function finish(mp3: Buffer, out: string): void {
  if (!haveFfmpeg) return writeFileSync(out, mp3);
  const trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02';
  const chain = [trim, 'areverse', trim, 'areverse', 'loudnorm=I=-16:TP=-1.5:LRA=7'].join(',');
  const r = spawnSync(FFMPEG, ['-v', 'error', '-y', '-f', 'mp3', '-i', 'pipe:0', '-af', chain, '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', out], { input: mp3 });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr.toString()}`);
}

mkdirSync(OUT, { recursive: true });
let made = 0;
for (const id of lines) {
  const line = LINES[id];
  const voice = 'radio' in line ? SQUAD : SELF;
  const files = clipFiles(id);
  for (let take = 0; take < files.length; take++) {
    const out = resolve(OUT, `${files[take]}.mp3`);
    if (!force && existsSync(out)) continue;
    finish(await tts(line.text, voice, 1000 + take * 7919), out);
    made++;
    console.log(`${files[take]}  "${line.text}"`);
  }
}
console.log(`${made} clip(s) written to assets/sfx`);
