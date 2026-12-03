// Chainspell entry point: owns the screen state machine and the clock,
// wires input and sound to the world, and handles the ?shot= staging the
// screenshot scenes use.

import { SoundBank } from './audio.js';
import { bindInput } from './input.js';
import { makeRandom } from './random.js';
import { Renderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_OVER, World } from './world.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '20261203') || 20261203;
const shotName = params.get('shot');

const root = document.getElementById('app');
const status = document.getElementById('status');
const world = new World(makeRandom(seed));
const sound = new SoundBank();
let screen = SCREEN_TITLE;

const renderer = new Renderer(root, (index) => {
  if (screen !== SCREEN_PLAY) return;
  sound.unlock();
  world.tapTile(index);
  sound.tap();
  draw();
});

function setStatus(text) {
  if (status) status.textContent = text;
}

function draw() {
  renderer.draw(world, screen);
  renderer.showScreen(screen);
  setStatus(world.message);
}

function startRun() {
  sound.unlock();
  world.reset();
  screen = SCREEN_PLAY;
  draw();
}

function endRun() {
  screen = SCREEN_OVER;
  sound.gameOver();
  draw();
}

function submit() {
  if (screen !== SCREEN_PLAY) return;
  const verdict = world.submitWord();
  if (verdict.ok) sound.found(world.multiplier);
  else sound.rejected();
  if (world.over) endRun();
  else draw();
}

renderer.startBtn.addEventListener('click', startRun);
renderer.againBtn.addEventListener('click', startRun);
renderer.submitBtn.addEventListener('click', submit);
renderer.clearBtn.addEventListener('click', () => {
  world.clearSelection();
  draw();
});

bindInput({
  onLetter(letter) {
    if (screen !== SCREEN_PLAY) return;
    sound.unlock();
    world.typeLetter(letter);
    sound.tap();
    draw();
  },
  onSubmit: submit,
  onBackspace() {
    if (screen !== SCREEN_PLAY) return;
    world.backspace();
    draw();
  },
  onClear() {
    if (screen !== SCREEN_PLAY) return;
    world.clearSelection();
    draw();
  },
  onSpace() {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startRun();
  },
  onMute() {
    const muted = sound.toggleMute();
    world.message = muted ? 'Sound off.' : 'Sound on.';
    draw();
  },
});

// The clock: a tenth of a second at a time keeps the time bar smooth.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  draw();
} else {
  screen = SCREEN_TITLE;
  draw();
  setInterval(() => {
    if (screen !== SCREEN_PLAY || document.hidden) return;
    if (world.tick(0.1) === EVENT_OVER) endRun();
    else draw();
  }, 100);
}
