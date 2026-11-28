// The screenshot scenes behind ?shot=start|dim|breathe. Each one plays the real rules
// forward from a fresh puzzle for a fixed number of steps, steered by a simple autopilot
// that turns the dial gently toward the nearest unsettled shard's home, so the frame is
// what a short session really looks like and the same seed always gives the same frame.

import { STEP } from './config.js';
import { EVENT_BREATHE, PHASE_BREATHE, PHASE_DONE, PHASE_PLAY, angleDelta } from './puzzle.js';
import { SCREEN_BREATHE, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { BREATH_IN_SECONDS } from './config.js';

const START_SECONDS = 4;
const DIM_TARGET_SETTLED = 4;
const SAMPLE = STEP;

/** Which way to turn so the nearest unsettled shard reaches its home soonest. */
function autopilotDirection(state) {
  let best = null;
  let bestDistance = Infinity;
  for (const shard of state.shards) {
    if (shard.settled) continue;
    const at = state.angle + shard.offset;
    const distance = Math.abs(angleDelta(at, shard.home));
    if (distance < bestDistance) {
      bestDistance = distance;
      best = angleDelta(at, shard.home);
    }
  }
  if (best === null) return 0;
  // Inside the settle window already: hold still and let it settle.
  if (bestDistance < 0.05) return 0;
  return Math.sign(best);
}

/** Step the puzzle until `settled` shards are home (or the step budget runs out). */
function settleUpTo(puzzle, settled, maxSeconds) {
  const maxSteps = Math.floor(maxSeconds / SAMPLE);
  for (let index = 0; index < maxSteps; index += 1) {
    if (puzzle.state.settledCount >= settled) return;
    puzzle.step(SAMPLE, autopilotDirection(puzzle.state));
  }
}

/**
 * Set `puzzle` to the named scene (start, dim or breathe; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, puzzle) {
  puzzle.reset();
  if (name !== 'dim' && name !== 'breathe') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) puzzle.step(STEP, 0);
    return { screen: SCREEN_TITLE };
  }
  puzzle.begin();
  settleUpTo(puzzle, DIM_TARGET_SETTLED, 240);
  if (name === 'dim') return { screen: SCREEN_PLAY };
  // Breathe: settle the last two shards, then run the cue to the middle of its first inhale.
  settleUpTo(puzzle, 6, 240);
  if (puzzle.state.phase === PHASE_BREATHE) {
    const target = BREATH_IN_SECONDS / 2;
    for (let index = 0; index < target / STEP; index += 1) puzzle.step(STEP, 0);
    return { screen: SCREEN_BREATHE };
  }
  return { screen: puzzle.state.phase === PHASE_DONE ? SCREEN_DONE : SCREEN_PLAY };
}
