/**
 * HTTP side of the map explorer: problem notes with screenshots, kept as files in
 * DATA_DIR/map-notes (<id>.json + <id>.jpg). See src/shared/defs/mapcheck.ts for the routes.
 */
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { MAP_BY_ID } from '../../../shared/defs/maps';
import { MAP_NOTE_LIMITS, type MapNote } from '../../../shared/defs/mapcheck';
import { resolveDataDir } from '../deploy/config';

export const MAP_NOTES_PATH = '/api/map-notes';

const dirOf = () => join(resolveDataDir(process.env), 'map-notes');
const ID_RE = /^[0-9a-z-]{6,40}$/;
const hits = new Map<string, { n: number; since: number }>();

function json(res: ServerResponse, body: unknown, status = 200) {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(body));
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Every saved note, oldest first (optionally one map's). */
export function listMapNotes(map?: string): MapNote[] {
  const dir = dirOf();
  if (!existsSync(dir)) return [];
  const notes: MapNote[] = [];
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    try {
      const n = JSON.parse(readFileSync(join(dir, f), 'utf8')) as MapNote;
      if (!map || n.map === map) notes.push(n);
    } catch {
      // a half-written file: skip it
    }
  }
  return notes.sort((a, b) => a.at - b.at);
}

/** Validate a POST body into a note (+ JPEG bytes). Returns an error string when it's no good. */
export function parseMapNote(body: unknown): { note: Omit<MapNote, 'id' | 'at' | 'image'>; jpeg: Buffer | null } | string {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (typeof b.map !== 'string' || !MAP_BY_ID.has(b.map)) return 'unknown map';
  if (typeof b.text !== 'string' || !b.text.trim()) return 'text required';
  const pos = b.pos;
  if (!Array.isArray(pos) || pos.length !== 3 || !pos.every(finite)) return 'pos must be [x,y,z]';
  if (!finite(b.yaw) || !finite(b.pitch)) return 'yaw and pitch required';
  let jpeg: Buffer | null = null;
  if (b.image !== undefined) {
    const m = typeof b.image === 'string' ? /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(b.image) : null;
    if (!m) return 'image must be a JPEG data URL';
    jpeg = Buffer.from(m[1]!, 'base64');
    if (jpeg.length > MAP_NOTE_LIMITS.imageMaxBytes) return 'image too big';
  }
  const by = typeof b.by === 'string' ? b.by.slice(0, 24) : undefined;
  return {
    note: { map: b.map, text: b.text.trim().slice(0, MAP_NOTE_LIMITS.textMax), pos: [pos[0], pos[1], pos[2]] as [number, number, number], yaw: b.yaw, pitch: b.pitch, ...(by ? { by } : {}) },
    jpeg,
  };
}

function saveNote(parsed: Exclude<ReturnType<typeof parseMapNote>, string>): MapNote {
  const dir = dirOf();
  mkdirSync(dir, { recursive: true });
  const at = Date.now();
  const id = `${parsed.note.map}-${at.toString(36)}-${randomBytes(2).toString('hex')}`;
  const note: MapNote = { id, at, image: !!parsed.jpeg, ...parsed.note };
  if (parsed.jpeg) writeFileSync(join(dir, `${id}.jpg`), parsed.jpeg);
  writeFileSync(join(dir, `${id}.json`), JSON.stringify(note, null, 2));
  return note;
}

/** Route handler for everything under /api/map-notes. */
export function handleMapNotes(req: IncomingMessage, res: ServerResponse, url: URL): void {
  const rest = url.pathname.slice(MAP_NOTES_PATH.length).replace(/^\//, '');
  if (req.method === 'GET' && !rest) return json(res, { notes: listMapNotes(url.searchParams.get('map') ?? undefined) });
  if (req.method === 'GET' && rest.endsWith('.jpg')) {
    const id = rest.slice(0, -4);
    const file = join(dirOf(), `${id}.jpg`);
    if (!ID_RE.test(id) || !existsSync(file)) return json(res, { error: 'not found' }, 404);
    res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'no-store' }).end(readFileSync(file));
    return;
  }
  if (req.method === 'DELETE' && ID_RE.test(rest)) {
    for (const ext of ['.json', '.jpg']) rmSync(join(dirOf(), rest + ext), { force: true });
    return json(res, { ok: true });
  }
  if (req.method !== 'POST' || rest) return json(res, { error: 'not found' }, 404);

  const ip = (req.headers['fly-client-ip'] as string | undefined) ?? req.socket.remoteAddress ?? '?';
  const now = Date.now();
  const hit = hits.get(ip);
  if (!hit || now - hit.since > 60_000) hits.set(ip, { n: 1, since: now });
  else if (++hit.n > MAP_NOTE_LIMITS.perMinute) return json(res, { error: 'too many notes, wait a minute' }, 429);

  const chunks: Buffer[] = [];
  let size = 0;
  req.on('data', (c: Buffer) => {
    size += c.length;
    if (size > MAP_NOTE_LIMITS.bodyMaxBytes) {
      json(res, { error: 'too big' }, 413);
      req.destroy();
    } else chunks.push(c);
  });
  req.on('end', () => {
    if (res.headersSent) return;
    let body: unknown;
    try {
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      return json(res, { error: 'bad json' }, 400);
    }
    const parsed = parseMapNote(body);
    if (typeof parsed === 'string') return json(res, { error: parsed }, 400);
    if (listMapNotes().length >= MAP_NOTE_LIMITS.maxNotes) return json(res, { error: 'note store full' }, 507);
    json(res, saveNote(parsed));
  });
}
