// Drawing only: the puzzle's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. The scene is drawn bright, then a night veil is laid over it at the session's
// dimness — so the light falls evenly and the text, drawn after the veil, stays readable
// even at the darkest. Soft shapes throughout: circles, arcs and rounded petals, nothing
// with a hard edge or a sharp colour.

import { FIELD, FONT, PALETTE, SHARD_COUNT } from './config.js';
import { BREATH_IN_SECONDS, BREATH_OUT_SECONDS } from './config.js';
import { breathCue } from './breathing.js';
import { PHASE_BREATHE, PHASE_DONE, PHASE_PLAY, PHASE_TITLE } from './puzzle.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHE = 'breathe';
export const SCREEN_DONE = 'done';

const CENTRE = { x: FIELD.width / 2, y: 412 };
const MOON_RADIUS = 118;
const DIAL_RADIUS = 196;
const RING_RADIUS = 252;
const SHARD_LENGTH = 62;
const SHARD_WIDTH = 34;
const SLOT = (Math.PI * 2) / SHARD_COUNT;
const STAR_COUNT = 90;

function lerpColor(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

export function createRenderer(canvas, random) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const stars = [];
  for (let index = 0; index < STAR_COUNT; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * (FIELD.height * 0.62),
      radius: 0.8 + random() * 1.4,
      twinkle: random() * Math.PI * 2,
      speed: 0.3 + random() * 0.7,
    });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight ?? 400}-${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ?? 400} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawSky(brightness, elapsed) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Stars come out as the room darkens: brighter when the scene is dim.
    const starAlpha = 0.25 + 0.55 * (1 - brightness);
    for (const star of stars) {
      const twinkle = 0.7 + 0.3 * Math.sin(elapsed * star.speed + star.twinkle);
      context.fillStyle = PALETTE.star;
      context.globalAlpha = starAlpha * twinkle;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(brightness) {
    const glow = context.createRadialGradient(CENTRE.x, CENTRE.y, MOON_RADIUS * 0.4, CENTRE.x, CENTRE.y, MOON_RADIUS * 2.1);
    glow.addColorStop(0, PALETTE.moonGlow);
    glow.addColorStop(1, 'rgba(232,217,184,0)');
    context.globalAlpha = 0.16 + 0.1 * brightness;
    context.fillStyle = glow;
    context.fillRect(CENTRE.x - MOON_RADIUS * 2.2, CENTRE.y - MOON_RADIUS * 2.2, MOON_RADIUS * 4.4, MOON_RADIUS * 4.4);
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y, MOON_RADIUS, 0, Math.PI * 2);
    context.fill();
    // Two quiet craters, barely there.
    context.fillStyle = 'rgba(190,175,140,0.5)';
    context.beginPath();
    context.arc(CENTRE.x - 34, CENTRE.y - 22, 16, 0, Math.PI * 2);
    context.arc(CENTRE.x + 28, CENTRE.y + 30, 11, 0, Math.PI * 2);
    context.fill();
  }

  /** One shard: a soft petal pointing out from the dial at `angle`, in its own colour. */
  function drawShard(angle, colour, glow) {
    const x = CENTRE.x + Math.cos(angle) * DIAL_RADIUS;
    const y = CENTRE.y + Math.sin(angle) * DIAL_RADIUS;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    if (glow) {
      context.shadowColor = PALETTE.shardSettledGlow;
      context.shadowBlur = 22;
    }
    context.fillStyle = colour;
    context.beginPath();
    context.moveTo(-SHARD_LENGTH / 2, 0);
    context.quadraticCurveTo(0, -SHARD_WIDTH, SHARD_LENGTH / 2, 0);
    context.quadraticCurveTo(0, SHARD_WIDTH, -SHARD_LENGTH / 2, 0);
    context.fill();
    context.restore();
    // A small bright heart in the petal, so the piece reads at a glance.
    context.fillStyle = 'rgba(255,250,235,0.75)';
    context.beginPath();
    context.arc(x, y, 5, 0, Math.PI * 2);
    context.fill();
  }

  function drawDial(state) {
    // The outer ring and its six home notches: small crescents the shards belong in.
    context.strokeStyle = PALETTE.ring;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y, RING_RADIUS, 0, Math.PI * 2);
    context.stroke();
    for (let index = 0; index < SHARD_COUNT; index += 1) {
      const angle = index * SLOT;
      const x = CENTRE.x + Math.cos(angle) * RING_RADIUS;
      const y = CENTRE.y + Math.sin(angle) * RING_RADIUS;
      context.strokeStyle = PALETTE.notch;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(x, y, 13, angle - 0.9, angle + 0.9);
      context.stroke();
    }
    // The dial itself: a faint disc the shards ride on.
    context.fillStyle = 'rgba(90,96,130,0.25)';
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y, DIAL_RADIUS - SHARD_LENGTH / 2 - 8, 0, Math.PI * 2);
    context.fill();
    // Settled shards sit at their homes, glowing softly, outside the turning dial.
    for (const shard of state.shards) {
      if (shard.settled) drawShard(shard.home, PALETTE.shard[shard.index], true);
    }
    // The rest ride the dial.
    for (const shard of state.shards) {
      if (!shard.settled) drawShard(state.angle + shard.offset, PALETTE.shard[shard.index], false);
    }
  }

  /** Six small dots under the dial: how many shards are home. A quiet progress, not a score. */
  function drawSettledDots(state) {
    const y = CENTRE.y + RING_RADIUS + 42;
    const gap = 26;
    const startX = CENTRE.x - ((SHARD_COUNT - 1) * gap) / 2;
    for (let index = 0; index < SHARD_COUNT; index += 1) {
      context.fillStyle = index < state.settledCount ? PALETTE.moon : 'rgba(139,144,173,0.55)';
      context.beginPath();
      context.arc(startX + index * gap, y, 6, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHint(screen) {
    if (screen === SCREEN_PLAY) {
      text('Turn slowly — ← → or drag · each shard settles when it finds its home', FIELD.width / 2, 52, 21, PALETTE.muted, 'center');
    } else if (screen === SCREEN_TITLE) {
      text('Turn slowly — ← → or drag · M mutes the hum', FIELD.width / 2, 52, 21, PALETTE.muted, 'center');
    }
  }

  function drawTitle() {
    context.fillStyle = 'rgba(20,26,46,0.72)';
    const panel = { width: 640, height: 170 };
    const x = (FIELD.width - panel.width) / 2;
    const y = 60;
    context.beginPath();
    context.roundRect(x, y, panel.width, panel.height, 24);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    context.stroke();
    text('Lullock', FIELD.width / 2, y + 70, 58, PALETTE.text, 'center', 300);
    text('the bedtime puzzle that dims you to sleep', FIELD.width / 2, y + 110, 24, PALETTE.muted, 'center');
    text('Press Space or click to begin', FIELD.width / 2, y + 152, 24, PALETTE.moon, 'center');
  }

  function drawBreathing(state) {
    const cue = breathCue(state.breatheTime);
    const radius = 62 + cue.size * 118;
    const glow = context.createRadialGradient(CENTRE.x, CENTRE.y, radius * 0.3, CENTRE.x, CENTRE.y, radius * 1.25);
    glow.addColorStop(0, 'rgba(203,185,143,0.35)');
    glow.addColorStop(1, 'rgba(203,185,143,0)');
    context.fillStyle = glow;
    context.fillRect(CENTRE.x - radius * 1.3, CENTRE.y - radius * 1.3, radius * 2.6, radius * 2.6);
    context.fillStyle = PALETTE.breathCircle;
    context.globalAlpha = 0.85;
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y, radius, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.fillStyle = 'rgba(20,26,46,0.9)';
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y, radius * 0.55, 0, Math.PI * 2);
    context.fill();
    text(cue.phase === 'in' ? 'breathe in…' : 'breathe out…', FIELD.width / 2, 128, 44, PALETTE.text, 'center', 300);
    // Three small breaths: which one the player is on.
    const gap = 26;
    const startX = FIELD.width / 2 - ((cue.total - 1) * gap) / 2;
    for (let index = 0; index < cue.total; index += 1) {
      context.fillStyle = index < cue.breath ? PALETTE.moon : index === cue.breath ? PALETTE.breathCircle : 'rgba(139,144,173,0.55)';
      context.beginPath();
      context.arc(startX + index * gap, 668, 6, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawDone() {
    text('Sleep well.', FIELD.width / 2, 128, 52, PALETTE.text, 'center', 300);
    text('All six shards are home. The light is low, the room is quiet.', FIELD.width / 2, 176, 23, PALETTE.muted, 'center');
    text('Press Space to play again', FIELD.width / 2, 668, 22, PALETTE.moon, 'center');
  }

  /** Paint one frame: sky, moon, dial, then the night veil, then the text that must stay readable. */
  function draw(state, screen, brightness, elapsed) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(brightness, elapsed);
    drawMoon(brightness);
    // The dial stays visible through the breathing close: all six shards home, glowing.
    drawDial(state);
    drawSettledDots(state);
    // The night veil: darkness laid evenly over the scene, never over the words.
    context.fillStyle = `rgba(8,10,22,${(1 - brightness) * 0.72})`;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawHint(screen);
    if (screen === SCREEN_TITLE) drawTitle();
    else if (screen === SCREEN_BREATHE) drawBreathing(state);
    else if (screen === SCREEN_DONE) drawDone();
    else if (screen === SCREEN_PLAY && state.settledCount > 0 && state.settledCount < SHARD_COUNT) {
      text('A shard settled home. Keep turning, slowly.', FIELD.width / 2, 668, 22, PALETTE.moon, 'center');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
