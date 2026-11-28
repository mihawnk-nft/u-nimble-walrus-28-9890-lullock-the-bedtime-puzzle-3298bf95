// How bright the scene is, and how loud the sound is, as the session winds down.
// Both move only one way — darker and quieter — and both ease toward their target, so the
// player never feels a step: the room simply grows dimmer, the hum simply grows softer.

import { DIM_AT_BREATH, DIM_AT_SETTLED, DIM_EASE, SHARD_COUNT } from './config.js';
import { PHASE_BREATHE, PHASE_DONE } from './puzzle.js';

/** The brightness the session should sit at right now, 1 at the start, lower as shards settle. */
export function targetBrightness(state) {
  if (state.phase === PHASE_BREATHE || state.phase === PHASE_DONE) return DIM_AT_BREATH;
  const settled = state.settledCount / SHARD_COUNT;
  return 1 - (1 - DIM_AT_SETTLED) * settled;
}

/** The sound level the session should sit at, 1 at the start, a whisper by the end. */
export function targetQuiet(state) {
  if (state.phase === PHASE_BREATHE || state.phase === PHASE_DONE) return 0.12;
  return 1 - 0.85 * (state.settledCount / SHARD_COUNT);
}

export function createDimness() {
  let brightness = 1;
  let quiet = 1;
  /** Ease both values toward where the session says they should be. No sudden jumps. */
  function step(dt, state) {
    const ease = Math.min(1, DIM_EASE * dt);
    brightness += (targetBrightness(state) - brightness) * ease;
    quiet += (targetQuiet(state) - quiet) * ease;
  }
  return {
    step,
    brightness() {
      return brightness;
    },
    quiet() {
      return quiet;
    },
  };
}
