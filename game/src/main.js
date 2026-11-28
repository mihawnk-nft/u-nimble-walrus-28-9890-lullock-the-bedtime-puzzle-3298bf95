// Boot and the one loop: input is read every frame, the puzzle advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The session moves through four screens: title, play, breathing cue, done.
//
// ?seed=N fixes the night sky. ?shot=start|dim|breathe (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createPuzzle, EVENT_BREATHE, EVENT_DONE, EVENT_SETTLE, PHASE_BREATHE, PHASE_DONE, PHASE_PLAY, PHASE_TITLE } from './puzzle.js';
import { createDimness } from './dimness.js';
import { createLullabySound } from './audio.js';
import { ACTION_CONFIRM, ACTION_MUTE, createInput } from './input.js';
import { createRenderer, SCREEN_BREATHE, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const puzzle = createPuzzle();
const dimness = createDimness();
const sound = createLullabySound();
const renderer = createRenderer(canvas, createRandom(seed));

function runShot(name) {
  const scene = stageShot(name, puzzle);
  // Ease the dimness to where the staged scene sits, so the frame shows the true light.
  for (let index = 0; index < 600; index += 1) dimness.step(STEP, puzzle.state);
  let painted = 0;
  function paint() {
    renderer.draw(puzzle.state, scene.screen, dimness.brightness(), puzzle.state.elapsed);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function beginSession() {
    sound.ensure();
    puzzle.begin();
    screen = SCREEN_PLAY;
    announce('Playing. Turn the dial slowly until each shard finds its home.');
  }

  function playAgain() {
    puzzle.reset();
    screen = SCREEN_TITLE;
    announce('Lullock. Press Space or click to begin.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      sound.ensure();
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      sound.ensure();
      if (screen === SCREEN_TITLE) beginSession();
      else if (screen === SCREEN_DONE) playAgain();
    }
  }

  function step() {
    const events = puzzle.step(STEP, input.direction());
    dimness.step(STEP, puzzle.state);
    sound.setQuiet(dimness.quiet());
    if (events & EVENT_SETTLE) {
      sound.chime();
      announce(`A shard settled home. ${puzzle.state.settledCount} of 6 home.`);
    }
    if (events & EVENT_BREATHE) {
      screen = SCREEN_BREATHE;
      announce('All six shards are home. Breathe in… and out…');
    } else if (events & EVENT_DONE) {
      screen = SCREEN_DONE;
      announce('Sleep well.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    const current = puzzle.state.phase === PHASE_TITLE
      ? SCREEN_TITLE
      : puzzle.state.phase === PHASE_PLAY
        ? SCREEN_PLAY
        : puzzle.state.phase === PHASE_BREATHE
          ? SCREEN_BREATHE
          : puzzle.state.phase === PHASE_DONE
            ? SCREEN_DONE
            : screen;
    screen = current;
    renderer.draw(puzzle.state, screen, dimness.brightness(), puzzle.state.elapsed);
  }

  // Leaving the tab simply lets the session wait: nothing here can be lost by waiting.
  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
