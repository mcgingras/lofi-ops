/**
 * Calling cards on the HUD: a scoreboard name badge (core scoreboard's `registerNameBadge`) and
 * the banner above the killer card (deathcam calls `drawKillerCard`). Cards come from
 * `progression.cards` pushes (feats-state.ts); players without one show nothing.
 */
import { registerNameBadge } from '../../registry';
import { CARD_H, CARD_W, cardPixels, drawPixelMap } from './feats-art';
import { featsState } from './feats-state';

/** Draw a player's calling card `h` pixels tall with its left edge at x; returns the width used (0: no card or no room). */
export function drawCallingCard(g: CanvasRenderingContext2D, playerId: string, x: number, y: number, h: number, maxW = Infinity): number {
  const card = featsState.cardOf(playerId);
  if (!card) return 0;
  const scale = h / CARD_H;
  const w = CARD_W * scale;
  if (w > maxW) return 0;
  drawPixelMap(g, cardPixels(card), x, y, scale);
  return w;
}

registerNameBadge('progression.card', (g, id, x, y, rowH, maxW) => drawCallingCard(g, id, x, y, rowH, maxW));
