// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// The palette is calm and low-contrast on purpose: dusty pastels on deep indigo, readable
// even when the session has dimmed to its darkest.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many moon shards make one session's puzzle. */
export const SHARD_COUNT = 6;

/** The dial's top speed, radians per second: deliberately slow, a tired hand's pace. */
export const DIAL_MAX_SPEED = 0.38;
/** How quickly the dial eases toward the speed the player asks for: no jumps, ever. */
export const DIAL_EASE = 2.2;
/** A shard only settles while the dial drifts slower than this: the dial never turns
 * faster than this, so a shard always settles when it reaches its home — turning gently
 * is built in, not a trick the player has to discover. */
export const SETTLE_MAX_SPEED = 0.38;
/** How close, in radians, a shard must be to its home notch to settle. */
export const SETTLE_TOLERANCE = 0.09;

/** Where each shard belongs, as a slot index around the ring (a fixed gentle shuffle). */
export const SHARD_HOMES = [2, 5, 0, 4, 1, 3];

/** One slow breath: seconds in, seconds out. Three breaths close the session. */
export const BREATH_IN_SECONDS = 4.5;
export const BREATH_OUT_SECONDS = 4.5;
export const BREATH_COUNT = 3;

/** Brightness of the scene: 1 at the start, this low when every shard has settled. */
export const DIM_AT_SETTLED = 0.38;
/** Brightness while the breathing cue runs: the darkest the session ever gets. */
export const DIM_AT_BREATH = 0.24;
/** How fast the light eases toward its target: slow enough that no step is ever felt. */
export const DIM_EASE = 0.35;

export const PALETTE = {
  backdrop: '#141a2e',
  skyTop: '#1d2440',
  skyBottom: '#12172a',
  moon: '#f2e7d0',
  moonGlow: '#e8d9b8',
  ring: '#6f7390',
  notch: '#8b90ad',
  text: '#ece5d3',
  muted: '#a49db4',
  panel: '#1e2440',
  panelEdge: '#3a4066',
  shard: ['#d9a7a0', '#a8b89a', '#b3a6cc', '#d9c49a', '#9ab8cc', '#d9b08c'],
  shardSettledGlow: '#f2e7d0',
  star: '#d8d4e8',
  breathCircle: '#cbb98f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
