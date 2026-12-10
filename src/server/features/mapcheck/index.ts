/**
 * Map explorer (owner: mapcheck): `mapcheck.explore { map }` makes a private room on that map with
 * no bots, no time or score limit, and no damage, so a map can be walked end to end. The client
 * flags problems as notes over HTTP (notes.ts, wired in app.ts).
 */
import { MAP_BY_ID } from '../../../shared/defs/maps';
import type { Feature } from '../../feature';
import { LobbyError } from '../../lobby';
import { RpcError } from '../../rpc';
import { configureRoomBots } from '../bots/api';

const feature: Feature = {
  id: 'mapcheck',
  setup(api) {
    api.rpc.handle('mapcheck.explore', (ctx, data) => {
      const map = (data as { map?: unknown } | null)?.map;
      if (typeof map !== 'string' || !MAP_BY_ID.has(map)) throw new RpcError('bad_request', 'unknown map');
      try {
        const room = api.lobby.createRoom({ mode: 'ffa', map, private: true, autoStart: true, countdownSec: 0, onEnd: 'close', persist: false, explore: true, maxPlayers: 4, name: `Explore ${MAP_BY_ID.get(map)!.name}` });
        configureRoomBots(room, { fill: false, targetPlayers: 1 }, { waitSec: 0, hostId: ctx.session.id });
        return { roomId: room.id };
      } catch (err) {
        if (err instanceof LobbyError) throw new RpcError(err.code, err.message);
        throw err;
      }
    });
  },
  room(room) {
    if (!room.options.explore) return;
    room.modifiers.add('damageTaken', () => 0, 'mapcheck.nodamage');
    room.bus.on('playerJoin', ({ player }) => room.sendFeature(player, 'mapcheck.explore', { map: room.mapId }));
  },
};

export default feature;
