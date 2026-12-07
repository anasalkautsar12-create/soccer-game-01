// Senja Cup — the game loop and the match's state machine.
// One job: wire input, world, rendering and sound together, and expose a
// small test hook (window.__game) the play-tester drives.
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawWorld } from './render.js';
import { applyShot } from './shots.js';
import { createWorld, startMatch, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1');

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
let paused = false;
let lastTime = performance.now();
let elapsed = 0;
let frames = 0;
let fps = 0;
let fpsMark = performance.now();

function drainEvents() {
  for (const event of world.events) {
    if (event.type === 'pass') audio.pass();
    else if (event.type === 'shoot') audio.kick(event.power);
    else if (event.type === 'tackle') audio.kick(0.3);
    else if (event.type === 'bounce') audio.bounce();
    else if (event.type === 'goal') audio.goalCheer();
    else if (event.type === 'whistle') audio.whistle(event.times || 1);
  }
  world.events.length = 0;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;

  if (input.wasPressed('mute')) {
    const muted = audio.toggleMute();
    document.getElementById('mute-state').textContent = muted ? 'Suara: mati (M)' : 'Suara: hidup (M)';
  }

  if (world.phase === 'title') {
    if (input.wasPressed('start')) {
      audio.unlock();
      audio.click();
      startMatch(world);
    }
  } else if (input.wasPressed('pause')) {
    paused = !paused;
    world.phase = paused ? 'paused' : 'play';
  } else if (world.phase === 'fulltime' && (input.wasPressed('restart') || input.wasPressed('start'))) {
    audio.click();
    startMatch(world);
  } else if (world.phase === 'play' || world.phase === 'countdown' || world.phase === 'goal') {
    updateWorld(world, input, dt);
  }

  drainEvents();
  drawWorld(ctx, world, elapsed);
  input.endFrame();
  frames += 1;
  if (now - fpsMark >= 1000) {
    fps = Math.round((frames * 1000) / (now - fpsMark));
    frames = 0;
    fpsMark = now;
  }
  requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: pose the scene, render it once, and stop the clock so
  // the capture is the same every time it is taken.
  applyShot(world, shotName, seed);
  drawWorld(ctx, world, 1.2);
  document.getElementById('hint').textContent = `Senja Cup — screenshot: ${shotName}`;
} else {
  requestAnimationFrame(frame);
}

// Test hook: the play-tester reads state and drives keys through this.
window.__game = {
  world,
  input,
  start: () => startMatch(world),
  phase: () => world.phase,
  score: () => ({ ...world.score }),
  clock: () => world.clock,
  ball: () => ({ x: world.ball.x, y: world.ball.y, owner: world.ball.owner ? world.ball.owner.team : null }),
  fps: () => fps,
};
