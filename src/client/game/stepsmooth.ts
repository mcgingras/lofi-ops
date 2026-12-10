/**
 * Stair smoothing for the first-person eye. Movement puts the body on a step (up to
 * PLAYER.stepHeight, up or down) within one tick, so a camera glued to the body jumps by the
 * whole step. While the body stays grounded, a vertical change steeper than a 45° ramp is taken
 * into `offset` (the eye stays where it was) and eased back to zero, so steps glide like stairs.
 * Ramps, jumps, falls and mantles pass straight through. Visual only: the body, hits and the
 * server never see it. Pure (no DOM).
 */
import { PLAYER } from '../../shared/constants';

/** Rate (1/s) the offset eases away: a step mostly settles in a quarter second. */
const EASE = 10;
/** A grounded rise or drop larger than this (m) per metre moved sideways is a step, not a ramp. */
const RAMP_SLOPE = 1;
/** Slack (m) on that test so ramps at the limit and float noise never count as steps. */
const RAMP_SLACK = 0.03;
/** Bigger changes in one frame (a teleport, a respawn, a snapped correction) are shown as is. */
const MAX_STEP = PLAYER.stepHeight * 2 + 0.1;
/** Cap (m) on how far the eye trails the body (a steep flight taken at a run). */
const MAX_OFFSET = PLAYER.stepHeight * 2;

export class StepSmoother {
  /** Added to the eye height: negative just after a step up, positive just after a step down. */
  offset = 0;
  private last: { x: number; y: number; z: number; grounded: boolean } | null = null;

  /** Forget the history (spawn, teleport). */
  reset(): void {
    this.offset = 0;
    this.last = null;
  }

  /** Feed this frame's drawn feet position; returns the eye offset to add. */
  update(x: number, y: number, z: number, grounded: boolean, dt: number): number {
    const l = this.last;
    if (l) {
      const dy = y - l.y;
      const ady = Math.abs(dy);
      if (ady > MAX_STEP) this.offset = 0;
      else if (grounded && l.grounded && ady > RAMP_SLOPE * Math.hypot(x - l.x, z - l.z) + RAMP_SLACK) this.offset -= dy;
    }
    this.offset *= Math.exp(-EASE * Math.max(0, dt));
    this.offset = Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, this.offset));
    this.last = { x, y, z, grounded };
    return this.offset;
  }
}
