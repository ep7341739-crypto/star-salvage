// STAR SALVAGE — deterministic screenshot states. The game reads
// ?shot=start, ?shot=play or ?shot=end and stages one fixed scene from a
// fixed seed, so the same states render identically every time. Normal play
// never touches this file's numbers.
import { VIEW_W, VIEW_H } from './config.js';

function stagePlayScene(world) {
  // A busy mid-wave moment: score already earned, a combo running, one ship
  // lost, bolts in the air and cargo still to grab.
  world.state = 'playing';
  world.score = 2450;
  world.wave = 3;
  world.lives = 2;
  world.combo = 3;
  world.comboTimer = 2.4;
  world.podsLeft = 4;
  world.waveBanner = 0;
  world.ship.x = 430;
  world.ship.y = 400;
  world.ship.vx = 40;
  world.ship.vy = -30;
  world.ship.angle = -0.5;
  world.ship.thrusting = true;
  world.ship.invuln = 0;
  world.bullets = [
    { x: 560, y: 372, vx: 560, vy: -180, life: 0.7 },
    { x: 610, y: 356, vx: 560, vy: -180, life: 0.55 },
    { x: 500, y: 396, vx: 520, vy: -220, life: 0.8 },
  ];
  world.particles = [
    { x: 700, y: 300, vx: 40, vy: -20, life: 0.5, maxLife: 0.8, size: 4, color: '#ffd75e' },
    { x: 712, y: 312, vx: -30, vy: 50, life: 0.4, maxLife: 0.8, size: 3, color: '#ff9d5c' },
    { x: 690, y: 318, vx: 10, vy: 60, life: 0.6, maxLife: 0.8, size: 3, color: '#ffffff' },
    { x: 420, y: 420, vx: -20, vy: -40, life: 0.25, maxLife: 0.3, size: 2.5, color: '#5cc8ff' },
  ];
  world.floaters = [
    { x: 700, y: 280, text: '+300 CARGO', life: 0.9, maxLife: 1.15, color: '#ffd75e' },
  ];
  // Fixed rocks and pods, placed by hand so the frame reads at a glance.
  world.asteroids = [
    { kind: 'large', x: 880, y: 240, vx: -30, vy: 12, angle: 0.4, spin: 0.3, radius: 46, hits: 3, maxHits: 3, verts: [1, 0.85, 1.1, 0.9, 1.05, 0.8, 1.12, 0.95, 0.88], nearMiss: false },
    { kind: 'medium', x: 1020, y: 480, vx: -45, vy: -8, angle: 1.2, spin: -0.5, radius: 28, hits: 2, maxHits: 2, verts: [1, 0.9, 1.08, 0.82, 1.1, 0.9, 1.02, 0.85, 0.95], nearMiss: false },
    { kind: 'small', x: 240, y: 180, vx: 50, vy: 20, angle: 2.1, spin: 0.8, radius: 15, hits: 1, maxHits: 1, verts: [1, 0.85, 1.1, 0.9, 1.05, 0.8, 1.12, 0.95, 0.88], nearMiss: false },
    { kind: 'medium', x: 760, y: 560, vx: -20, vy: -30, angle: 0.2, spin: 0.4, radius: 28, hits: 1, maxHits: 2, verts: [1, 0.9, 1.08, 0.82, 1.1, 0.9, 1.02, 0.85, 0.95], nearMiss: false },
    { kind: 'large', x: 180, y: 560, vx: 25, vy: -15, angle: 0.9, spin: -0.3, radius: 46, hits: 3, maxHits: 3, verts: [1, 0.85, 1.1, 0.9, 1.05, 0.8, 1.12, 0.95, 0.88], nearMiss: false },
  ];
  world.pods = [
    { x: 700, y: 300, vx: 0, vy: 0, angle: 0.5, spin: 0.3, radius: 13, bob: 0.4 },
    { x: 980, y: 180, vx: 0, vy: 0, angle: 1.1, spin: -0.4, radius: 13, bob: 1.8 },
    { x: 340, y: 300, vx: 0, vy: 0, angle: 2.0, spin: 0.5, radius: 13, bob: 2.6 },
    { x: 560, y: 620, vx: 0, vy: 0, angle: 0.1, spin: 0.2, radius: 13, bob: 0.9 },
  ];
  world.time = 12.5;
}

// The staged scenes, keyed by the ?shot= value. Returns true when a shot
// state was applied, false for normal play.
export function applyShot(world, shot) {
  if (shot === 'start') {
    world.state = 'title';
    world.time = 4.0;
    return true;
  }
  if (shot === 'play') {
    stagePlayScene(world);
    return true;
  }
  if (shot === 'end') {
    world.state = 'over';
    world.finalScore = 12450;
    world.wave = 7;
    world.score = 12450;
    world.lives = 0;
    world.time = 31.0;
    return true;
  }
  return false;
}

// Where the ship sits on the title backdrop, so the cover is composed.
export function titleBackdrop() {
  return { x: VIEW_W / 2, y: VIEW_H / 2 + 60 };
}
