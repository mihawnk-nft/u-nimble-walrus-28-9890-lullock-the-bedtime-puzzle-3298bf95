// The puzzle's rules and state, with no drawing and no browser in it: one rotating moon
// dial carrying six shards, each with a home notch on the outer ring. The player turns the
// dial slowly; a shard settles into its home only while the dial drifts gently, so hurrying
// never helps. When every shard is home the session moves to its breathing close.
// step() advances one fixed step and returns what happened as bit flags, so the caller can
// react (a chime, a line for a screen reader) without the world knowing about screens.

import {
  BREATH_COUNT,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
  DIAL_EASE,
  DIAL_MAX_SPEED,
  SETTLE_MAX_SPEED,
  SETTLE_TOLERANCE,
  SHARD_COUNT,
  SHARD_HOMES,
} from './config.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATHE = 'breathe';
export const PHASE_DONE = 'done';

export const EVENT_SETTLE = 1;
export const EVENT_BREATHE = 2;
export const EVENT_DONE = 4;

/** Shortest signed distance from angle `from` to angle `to`, in (-PI, PI]. */
export function angleDelta(from, to) {
  let delta = (to - from) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta <= -Math.PI) delta += Math.PI * 2;
  return delta;
}

const SLOT = (Math.PI * 2) / SHARD_COUNT;

export function createPuzzle() {
  const shards = [];
  for (let index = 0; index < SHARD_COUNT; index += 1) {
    shards.push({
      index,
      /** Where the shard sits on the dial, as a fixed offset from the dial's angle. */
      offset: index * SLOT,
      /** Where it belongs: its home notch on the outer ring. */
      home: SHARD_HOMES[index] * SLOT,
      settled: false,
    });
  }
  const state = {
    phase: PHASE_TITLE,
    /** The dial's rotation, radians. */
    angle: 0,
    /** The dial's current turning speed, radians per second. */
    speed: 0,
    shards,
    settledCount: 0,
    /** Seconds since the breathing cue began. */
    breatheTime: 0,
    /** Seconds the session has run (never shown: there is no timer in this game). */
    elapsed: 0,
  };

  function reset() {
    state.phase = PHASE_TITLE;
    state.angle = 0;
    state.speed = 0;
    state.settledCount = 0;
    state.breatheTime = 0;
    state.elapsed = 0;
    for (const shard of shards) shard.settled = false;
  }

  function begin() {
    if (state.phase === PHASE_TITLE) state.phase = PHASE_PLAY;
  }

  /** The breath the cue is on (0-based), and how far through it, 0 to 1. */
  function breathProgress() {
    const period = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
    const breath = Math.floor(state.breatheTime / period);
    const within = state.breatheTime - breath * period;
    return { breath, within, period };
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (turn left, rest, turn right). While the
   * session is on its title the dial drifts on its own, a slow idle sway, so the opening
   * screen is alive without the player having to do anything.
   */
  function step(dt, direction) {
    let events = 0;
    state.elapsed += dt;

    if (state.phase === PHASE_TITLE) {
      // Idle sway: a slow, barely-there drift that shows the dial can turn.
      state.speed += (Math.sin(state.elapsed * 0.25) * 0.05 - state.speed) * Math.min(1, DIAL_EASE * dt);
      state.angle += state.speed * dt;
      return events;
    }

    if (state.phase === PHASE_PLAY) {
      const wanted = direction * DIAL_MAX_SPEED;
      state.speed += (wanted - state.speed) * Math.min(1, DIAL_EASE * dt);
      state.angle += state.speed * dt;
      if (Math.abs(state.speed) <= SETTLE_MAX_SPEED) {
        for (const shard of shards) {
          if (shard.settled) continue;
          const at = state.angle + shard.offset;
          if (Math.abs(angleDelta(at, shard.home)) <= SETTLE_TOLERANCE) {
            shard.settled = true;
            state.settledCount += 1;
            events |= EVENT_SETTLE;
          }
        }
      }
      if (state.settledCount === SHARD_COUNT) {
        state.phase = PHASE_BREATHE;
        state.breatheTime = 0;
        state.speed = 0;
        events |= EVENT_BREATHE;
      }
      return events;
    }

    if (state.phase === PHASE_BREATHE) {
      state.breatheTime += dt;
      if (breathProgress().breath >= BREATH_COUNT) {
        state.phase = PHASE_DONE;
        events |= EVENT_DONE;
      }
      return events;
    }

    return events;
  }

  reset();
  return { state, reset, begin, step, breathProgress };
}
