/**
 * Stair smoothing for the first-person eye (src/client/game/stepsmooth.ts), on the Jungle steps
 * players reported: the body stays grounded down every 0.4 m step (the shared ground snap), and
 * the eye glides over the steps instead of jumping a whole step in one frame. Ramps, jumps and
 * teleports pass straight through.
 */
import { describe, expect, it } from 'vitest';
import { StepSmoother } from '../src/client/game/stepsmooth';
import { MOVE, PLAYER } from '../src/shared/constants';
import { getMapData } from '../src/shared/defs/maps';
import { Buttons } from '../src/shared/input';
import { buildCollisionWorld } from '../src/shared/maps/types';
import { createMoveState, stepMove } from '../src/shared/movement';

const world = buildCollisionWorld(getMapData('jungle'));
const FRAME = 1 / 60;

/** Walk forward from a reported spot, then stand for half a second; per frame: the body's feet and the smoothed eye. */
function walk(x: number, z: number, yaw: number, frames: number, buttons = Buttons.FORWARD) {
  const s = createMoveState(x, world.groundBelow(x, z, 2, 2)!, z);
  s.onGround = true;
  const smooth = new StepSmoother();
  const out: { y: number; eye: number; grounded: boolean }[] = [];
  for (let i = 0; i < frames + 30; i++) {
    stepMove(world, s, i < frames ? buttons : 0, yaw, FRAME);
    const off = smooth.update(s.x, s.y, s.z, s.onGround, FRAME);
    out.push({ y: s.y, eye: s.y + PLAYER.eye + off, grounded: s.onGround });
  }
  return out;
}

const maxJump = (ys: number[]) => ys.slice(1).reduce((m, y, i) => Math.max(m, Math.abs(y - ys[i]!)), 0);

describe('stair smoothing on the Jungle steps', () => {
  // Note 1: the stepped bank at (-34.46, 8.26) walked along yaw -1.06 (down three 0.4 m steps and up again).
  // Note 2: the steps at (-8.09, -2.17) walked along yaw -1.86 (down three).
  for (const [name, x, z, yaw] of [['note 1', -34.46, 8.26, -1.06], ['note 2', -8.09, -2.17, -1.86]] as const) {
    for (const sprint of [false, true]) {
      it(`${name}${sprint ? ' sprinting' : ''}: grounded all the way, and the eye moves under 10 cm a frame (the body moves 0.4 m)`, () => {
        const w = walk(x, z, yaw, 150, Buttons.FORWARD | (sprint ? Buttons.SPRINT : 0));
        expect(w.every((f) => f.grounded)).toBe(true);
        const body = maxJump(w.map((f) => f.y));
        const eye = maxJump(w.map((f) => f.eye));
        expect(body).toBeGreaterThan(0.39);
        expect(eye).toBeLessThan(0.1);
        // Standing still, the eye settles back where the body is.
        expect(w.at(-1)!.eye).toBeCloseTo(w.at(-1)!.y + PLAYER.eye, 2);
      });
    }
  }

  it('a ramp passes straight through (no lag), so does a jump and a teleport', () => {
    const s = new StepSmoother();
    // 45° ramp at walking pace.
    for (let i = 0; i <= 30; i++) expect(s.update(i * MOVE.walk * FRAME, i * MOVE.walk * FRAME, 0, true, FRAME)).toBe(0);
    // Airborne: a rise isn't absorbed.
    s.reset();
    s.update(0, 0, 0, true, FRAME);
    expect(s.update(0, 0.3, 0, false, FRAME)).toBe(0);
    // A teleport (respawn, snapped correction) isn't either.
    s.reset();
    s.update(0, 0, 0, true, FRAME);
    expect(s.update(0, 5, 0, true, FRAME)).toBe(0);
  });

  it('a step up starts the eye at its old height and eases it up within ~0.4 s', () => {
    const s = new StepSmoother();
    s.update(0, 0, 0, true, FRAME);
    const first = s.update(0.08, 0.4, 0, true, FRAME);
    expect(first).toBeLessThan(-0.3);
    let off = first;
    for (let i = 0; i < 24; i++) off = s.update(0.08 * (i + 2), 0.4, 0, true, FRAME);
    expect(Math.abs(off)).toBeLessThan(0.01);
  });
});
