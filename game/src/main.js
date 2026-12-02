// STAR SALVAGE — entry point. Owns the canvas, the frame loop and the
// state machine (title, playing, paused, over). The world holds the rules,
// render.js holds the paint; this file only wires them to the screen and
// the player's hands. A ?shot=start|play|end URL renders one fixed frame
// for screenshots and never starts the loop.
import { VIEW_W, VIEW_H } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, startRun, update } from './world.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const seed = shot ? 1337 : (Date.now() % 2147483647);
const world = createWorld(seed);

// A read-only handle for automated tests: the page's own state, exposed so
// a test can watch the score move, a life drop and a restart without
// guessing from pixels. It changes nothing about the game itself.
window.__starSalvage = { world, input };

if (shot && applyShot(world, shot)) {
  // One fixed frame, no loop, no sound: the screenshot state.
  render(ctx, world);
} else {
  let last = performance.now();
  let paused = false;

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;

    if (input.wasPressed('KeyP') && world.state === 'playing') paused = !paused;

    if (!paused) {
      if (world.state === 'title') {
        if (input.anyPressed(['Enter', 'Space']) || input.mouse.clicked) {
          audio.unlock();
          startRun(world);
        }
      } else if (world.state === 'over') {
        if (input.anyPressed(['KeyR', 'Enter', 'Space']) || input.mouse.clicked) {
          audio.unlock();
          startRun(world);
        }
      } else if (world.state === 'playing') {
        update(world, input, dt, audio);
      }
      render(ctx, world);
    } else {
      ctx.fillStyle = 'rgba(3, 7, 18, 0.6)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 54px system-ui, "Segoe UI", sans-serif';
      ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
      ctx.font = '600 20px system-ui, "Segoe UI", sans-serif';
      ctx.fillText('PRESS P TO RESUME', VIEW_W / 2, VIEW_H / 2 + 34);
    }

    input.endFrame();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
