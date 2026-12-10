/** Map explorer: empty no-timer rooms on any map, and problem notes over HTTP. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type GameServer } from '../src/server/app';
import { MAPS } from '../src/shared/defs/maps';
import type { MapNote } from '../src/shared/defs/mapcheck';
import { FakeClient, sleep } from './fake-client';

let server: GameServer;
let dataDir: string;
const prevDataDir = process.env.DATA_DIR;
const clients: FakeClient[] = [];
let rid = 0;
const http = () => `http://127.0.0.1:${server.port}`;

beforeAll(async () => {
  dataDir = mkdtempSync(join(tmpdir(), 'mapnotes-'));
  process.env.DATA_DIR = dataDir;
  server = await startServer({ port: 0, host: '127.0.0.1', dbPath: ':memory:', staticDir: null, log: () => {} });
});

afterAll(async () => {
  for (const c of clients) c.close();
  await server.close();
  if (prevDataDir === undefined) delete process.env.DATA_DIR;
  else process.env.DATA_DIR = prevDataDir;
  rmSync(dataDir, { recursive: true, force: true });
});

async function rpc<T>(c: FakeClient, id: string, data: unknown): Promise<{ ok: boolean; data?: T; error?: string }> {
  const r = ++rid;
  c.send({ t: 'rpc', id, data, rid: r });
  return (await c.waitFor('rpcResult', (m) => m.rid === r)) as { ok: boolean; data?: T; error?: string };
}

describe('map explorer', () => {
  it('explore room: no bots, no timer, no damage, tells the client', async () => {
    const { client, welcome } = await FakeClient.connect(server.url, 'Scout');
    clients.push(client);
    const made = await rpc<{ roomId: string }>(client, 'mapcheck.explore', { map: 'nuketown' });
    expect(made.ok).toBe(true);
    client.send({ t: 'joinRoom', roomId: made.data!.roomId });
    const joined = await client.waitFor('joined');
    expect(joined).toMatchObject({ map: 'nuketown', phase: 'playing', timeLimit: 0, scoreLimit: 0 });
    const feat = await client.waitFor('feat', (m) => m.id === 'mapcheck.explore');
    expect(feat.data).toEqual({ map: 'nuketown' });
    await client.waitFor('snap');
    await sleep(1500);
    const room = server.lobby.get(made.data!.roomId)!;
    expect(room.players.get(welcome.sessionId)?.alive).toBe(true);
    expect(room.players.size).toBe(1);
    expect(room.bots()).toHaveLength(0);
    expect(room.modifiers.registered().some((r) => r.key === 'damageTaken' && r.id === 'mapcheck.nodamage')).toBe(true);
    expect(room.mode.timeLimitSec).toBe(0);
  });

  it('every map makes an explore room', async () => {
    const { client } = await FakeClient.connect(server.url, 'Scout2');
    clients.push(client);
    for (const m of MAPS) {
      const made = await rpc<{ roomId: string }>(client, 'mapcheck.explore', { map: m.id });
      expect(made.ok, m.id).toBe(true);
      expect(server.lobby.get(made.data!.roomId)?.mapId).toBe(m.id);
    }
    expect((await rpc(client, 'mapcheck.explore', { map: 'nope' })).ok).toBe(false);
  });

  it('notes: save with a screenshot, list, fetch the image, delete', async () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString('base64');
    const post = await fetch(`${http()}/api/map-notes`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ map: 'nuketown', text: ' can see through the bus ', pos: [1, 1.6, 2], yaw: 0.5, pitch: -0.1, by: 'Scout', image: `data:image/jpeg;base64,${jpeg}` }),
    });
    expect(post.status).toBe(200);
    const note = (await post.json()) as MapNote;
    expect(note).toMatchObject({ map: 'nuketown', text: 'can see through the bus', image: true, pos: [1, 1.6, 2] });

    const list = (await (await fetch(`${http()}/api/map-notes?map=nuketown`)).json()) as { notes: MapNote[] };
    expect(list.notes.map((n) => n.id)).toEqual([note.id]);
    expect(((await (await fetch(`${http()}/api/map-notes?map=rust`)).json()) as { notes: MapNote[] }).notes).toEqual([]);

    const img = await fetch(`${http()}/api/map-notes/${note.id}.jpg`);
    expect(img.headers.get('content-type')).toBe('image/jpeg');
    expect(Buffer.from(await img.arrayBuffer()).toString('base64')).toBe(jpeg);

    const bad = await fetch(`${http()}/api/map-notes`, { method: 'POST', body: JSON.stringify({ map: 'nowhere', text: 'x', pos: [0, 0, 0], yaw: 0, pitch: 0 }) });
    expect(bad.status).toBe(400);

    expect((await fetch(`${http()}/api/map-notes/${note.id}`, { method: 'DELETE' })).status).toBe(200);
    expect(((await (await fetch(`${http()}/api/map-notes`)).json()) as { notes: MapNote[] }).notes).toEqual([]);
  });
});
