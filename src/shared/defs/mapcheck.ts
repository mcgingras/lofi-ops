/**
 * Map explorer (owner: mapcheck). An empty room on any map (no bots, no timer, no damage) to walk
 * a map and flag problems. Each flag is a MapNote: where you stood, where you looked, what you
 * typed, plus a screenshot. Notes go over HTTP (screenshots are bigger than a socket message):
 *
 *   POST /api/map-notes  NewMapNote (+ image: JPEG data URL)  -> MapNote
 *   GET  /api/map-notes?map=<id>                              -> { notes: MapNote[] }  (oldest first)
 *   GET  /api/map-notes/<id>.jpg                              -> the screenshot
 *   DELETE /api/map-notes/<id>                                -> { ok }
 */

export interface NewMapNote {
  map: string;
  text: string;
  /** Camera (eye) position. */
  pos: [number, number, number];
  yaw: number;
  pitch: number;
  /** Who flagged it (display name). */
  by?: string;
}

export interface MapNote extends NewMapNote {
  id: string;
  /** Epoch ms. */
  at: number;
  /** A screenshot was saved (GET /api/map-notes/<id>.jpg). */
  image: boolean;
}

export const MAP_NOTE_LIMITS = { textMax: 500, imageMaxBytes: 1_500_000, bodyMaxBytes: 2_200_000, maxNotes: 2000, perMinute: 40 } as const;

declare module '../protocol' {
  interface RpcMap {
    /** Start an explore room on `map`; then navigate('match', { room }). */
    'mapcheck.explore': { req: { map: string }; res: { roomId: string } };
  }
  interface FeatureMessages {
    /** You are in an explore room (sent on join). */
    'mapcheck.explore': { map: string };
  }
}
