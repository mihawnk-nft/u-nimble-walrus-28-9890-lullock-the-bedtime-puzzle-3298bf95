// The closing breathing cue: what the renderer needs to know about where the breath is.
// A breath is a slow in (the circle grows, "breathe in…") and a slow out (it shrinks,
// "breathe out…"), paced at real resting-breath speed. Nothing here draws: it only turns
// the puzzle's breathe time into a phase and a size.

import { BREATH_COUNT, BREATH_IN_SECONDS, BREATH_OUT_SECONDS } from './config.js';

const PERIOD = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;

/** 'in' while the circle grows, 'out' while it shrinks; `size` 0 at empty, 1 at full. */
export function breathCue(breatheTime) {
  const breath = Math.floor(breatheTime / PERIOD);
  const within = breatheTime - breath * PERIOD;
  if (within < BREATH_IN_SECONDS) {
    const t = within / BREATH_IN_SECONDS;
    return { phase: 'in', size: smooth(t), breath, total: BREATH_COUNT };
  }
  const t = (within - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
  return { phase: 'out', size: 1 - smooth(t), breath, total: BREATH_COUNT };
}

/** Ease in-out: the circle never starts or stops abruptly. */
function smooth(t) {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped * clamped * (3 - 2 * clamped);
}
