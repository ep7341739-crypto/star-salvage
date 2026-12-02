// STAR SALVAGE — the world: ship, asteroids, cargo pods, bolts, particles
// and the rules that join them. No drawing happens here; render.js reads
// this state and paints it. Every number that tunes the game lives in
// config.js, every random choice comes from the world's seeded generator.
import {
  VIEW_W,
  VIEW_H,
  SHIP_RADIUS,
  SHIP_ACCEL,
  SHIP_MAX_SPEED,
  SHIP_DRAG,
  BULLET_SPEED,
  BULLET_RADIUS,
  BULLET_LIFE,
  FIRE_INTERVAL,
  ASTEROID_TYPES,
  POD_RADIUS,
  POD_SCORE,
  START_LIVES,
  INVULN_SECONDS,
  COMBO_WINDOW,
  COMBO_MAX,
  CLOSE_CALL_RADIUS,
  CLOSE_CALL_SCORE,
  WAVE_CLEAR_BONUS,
  podsForWave,
  asteroidsForWave,
} from './config.js';
import { makeRandom } from './random.js';

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function makeAsteroid(rng, kind, x, y) {
  const type = ASTEROID_TYPES[kind];
  const verts = [];
  const n = 9 + Math.floor(rng.next() * 3);
  for (let i = 0; i < n; i++) verts.push(0.78 + rng.next() * 0.38);
  const angle = rng.angle();
  const speed = rng.range(35, 85);
  return {
    kind,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    angle: rng.angle(),
    spin: rng.range(-1.2, 1.2),
    radius: type.radius,
    hits: type.hits,
    maxHits: type.hits,
    verts,
    nearMiss: false,
  };
}

function makePod(rng, ship) {
  let x = 0;
  let y = 0;
  do {
    x = rng.range(70, VIEW_W - 70);
    y = rng.range(90, VIEW_H - 70);
  } while (dist2(x, y, ship.x, ship.y) < 220 * 220);
  return {
    x,
    y,
    vx: rng.range(-14, 14),
    vy: rng.range(-14, 14),
    angle: rng.angle(),
    spin: rng.range(-0.8, 0.8),
    radius: POD_RADIUS,
    bob: rng.range(0, Math.PI * 2),
  };
}

function spawnExplosion(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng.angle();
    const s = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: world.rng.range(0.35, 0.8),
      maxLife: 0.8,
      size: world.rng.range(2, 5),
      color,
    });
  }
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, life: 1.15, maxLife: 1.15, color: color || '#ffffff' });
}

function award(world, base, x, y, label) {
  const points = base * world.combo;
  world.score += points;
  world.combo = Math.min(world.combo + 1, COMBO_MAX);
  world.comboTimer = COMBO_WINDOW;
  if (x !== undefined) addFloater(world, x, y, `+${points}${label ? ' ' + label : ''}`, '#ffd75e');
  return points;
}

export function createWorld(seed) {
  const rng = makeRandom(seed);
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = 46 - layer * 12;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng.range(0, VIEW_W),
        y: rng.range(0, VIEW_H),
        size: layer === 0 ? 1 : layer === 1 ? 1.6 : 2.4,
        layer,
        twinkle: rng.range(0, Math.PI * 2),
      });
    }
  }
  const world = {
    rng,
    stars,
    state: 'title',
    time: 0,
    score: 0,
    finalScore: 0,
    lives: START_LIVES,
    wave: 1,
    combo: 1,
    comboTimer: 0,
    shake: 0,
    fireTimer: 0,
    podsLeft: 0,
    waveBanner: 0,
    ship: {
      x: VIEW_W / 2,
      y: VIEW_H / 2 + 60,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: SHIP_RADIUS,
      invuln: 0,
      thrusting: false,
    },
    bullets: [],
    asteroids: [],
    pods: [],
    particles: [],
    floaters: [],
  };
  // A lively backdrop behind the title screen.
  for (let i = 0; i < 5; i++) {
    world.asteroids.push(makeAsteroid(rng, 'large', rng.range(0, VIEW_W), rng.range(0, VIEW_H)));
  }
  for (let i = 0; i < 3; i++) {
    world.pods.push(makePod(rng, world.ship));
  }
  return world;
}

function edgeSpawn(rng, margin) {
  const side = Math.floor(rng.next() * 4);
  if (side === 0) return { x: rng.range(0, VIEW_W), y: -margin };
  if (side === 1) return { x: VIEW_W + margin, y: rng.range(0, VIEW_H) };
  if (side === 2) return { x: rng.range(0, VIEW_W), y: VIEW_H + margin };
  return { x: -margin, y: rng.range(0, VIEW_H) };
}

export function startWave(world) {
  world.pods = [];
  world.asteroids = [];
  for (let i = 0; i < podsForWave(world.wave); i++) {
    world.pods.push(makePod(world.rng, world.ship));
  }
  const count = asteroidsForWave(world.wave);
  for (let i = 0; i < count; i++) {
    const kind = i < Math.ceil(count * 0.3) ? 'large' : world.rng.next() < 0.5 ? 'medium' : 'small';
    const p = edgeSpawn(world.rng, 60);
    const a = makeAsteroid(world.rng, kind, p.x, p.y);
    const speedScale = 1 + (world.wave - 1) * 0.06;
    a.vx *= speedScale;
    a.vy *= speedScale;
    world.asteroids.push(a);
  }
  world.podsLeft = world.pods.length;
  world.waveBanner = 2.2;
}

export function startRun(world) {
  world.score = 0;
  world.lives = START_LIVES;
  world.wave = 1;
  world.combo = 1;
  world.comboTimer = 0;
  world.shake = 0;
  world.bullets = [];
  world.particles = [];
  world.floaters = [];
  world.ship.x = VIEW_W / 2;
  world.ship.y = VIEW_H / 2 + 60;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.angle = -Math.PI / 2;
  world.ship.invuln = 0;
  startWave(world);
  world.state = 'playing';
}

function wrap(body, margin) {
  if (body.x < -margin) body.x += VIEW_W + margin * 2;
  if (body.x > VIEW_W + margin) body.x -= VIEW_W + margin * 2;
  if (body.y < -margin) body.y += VIEW_H + margin * 2;
  if (body.y > VIEW_H + margin) body.y -= VIEW_H + margin * 2;
}

function destroyAsteroid(world, index, audio) {
  const a = world.asteroids[index];
  const type = ASTEROID_TYPES[a.kind];
  world.asteroids.splice(index, 1);
  spawnExplosion(world, a.x, a.y, '#c9a37e', a.kind === 'large' ? 26 : 14, a.kind === 'large' ? 260 : 190);
  audio.explosion(a.kind === 'large');
  award(world, type.score, a.x, a.y);
  if (type.split) {
    for (let i = 0; i < type.splitCount; i++) {
      const child = makeAsteroid(world.rng, type.split, a.x, a.y);
      const ang = world.rng.angle();
      const sp = world.rng.range(70, 130);
      child.vx = Math.cos(ang) * sp;
      child.vy = Math.sin(ang) * sp;
      world.asteroids.push(child);
    }
  }
}

function loseLife(world, audio) {
  world.lives -= 1;
  world.combo = 1;
  world.comboTimer = 0;
  world.shake = 16;
  spawnExplosion(world, world.ship.x, world.ship.y, '#7fe3ff', 34, 300);
  spawnExplosion(world, world.ship.x, world.ship.y, '#ff9d5c', 22, 220);
  audio.hit();
  if (world.lives <= 0) {
    world.finalScore = world.score;
    world.state = 'over';
    audio.gameOver();
  } else {
    world.ship.invuln = INVULN_SECONDS;
    world.ship.x = VIEW_W / 2;
    world.ship.y = VIEW_H / 2 + 60;
    world.ship.vx = 0;
    world.ship.vy = 0;
  }
}

export function update(world, input, dt, audio) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 34);

  // Particles and floating texts always animate, even on menus.
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 1.4 * dt;
    p.vy *= 1 - 1.4 * dt;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.y -= 34 * dt;
    f.life -= dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.angle += a.spin * dt;
    wrap(a, 70);
  }
  for (const p of world.pods) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.angle += p.spin * dt;
    p.bob += dt * 2.4;
    wrap(p, 30);
  }
  if (world.waveBanner > 0) world.waveBanner -= dt;

  if (world.state !== 'playing') return;

  const ship = world.ship;
  if (ship.invuln > 0) ship.invuln -= dt;

  // Steering: thrust where the keys point, aim where the mouse points.
  const mv = input.moveVector();
  ship.thrusting = mv.x !== 0 || mv.y !== 0;
  ship.vx += mv.x * SHIP_ACCEL * dt;
  ship.vy += mv.y * SHIP_ACCEL * dt;
  const damp = Math.exp(-SHIP_DRAG * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < ship.radius) {
    ship.x = ship.radius;
    ship.vx = Math.abs(ship.vx) * 0.4;
  }
  if (ship.x > VIEW_W - ship.radius) {
    ship.x = VIEW_W - ship.radius;
    ship.vx = -Math.abs(ship.vx) * 0.4;
  }
  if (ship.y < ship.radius + 44) {
    ship.y = ship.radius + 44;
    ship.vy = Math.abs(ship.vy) * 0.4;
  }
  if (ship.y > VIEW_H - ship.radius) {
    ship.y = VIEW_H - ship.radius;
    ship.vy = -Math.abs(ship.vy) * 0.4;
  }
  ship.angle = Math.atan2(input.mouse.y - ship.y, input.mouse.x - ship.x);
  if (ship.thrusting) {
    const back = ship.angle + Math.PI;
    world.particles.push({
      x: ship.x + Math.cos(back) * 16,
      y: ship.y + Math.sin(back) * 16,
      vx: Math.cos(back) * 60 + (world.rng.next() - 0.5) * 40,
      vy: Math.sin(back) * 60 + (world.rng.next() - 0.5) * 40,
      life: 0.3,
      maxLife: 0.3,
      size: 2.5,
      color: '#5cc8ff',
    });
  }

  // Firing.
  world.fireTimer -= dt;
  if (input.firing() && world.fireTimer <= 0) {
    world.fireTimer = FIRE_INTERVAL;
    world.bullets.push({
      x: ship.x + Math.cos(ship.angle) * (ship.radius + 6),
      y: ship.y + Math.sin(ship.angle) * (ship.radius + 6),
      vx: Math.cos(ship.angle) * BULLET_SPEED + ship.vx * 0.4,
      vy: Math.sin(ship.angle) * BULLET_SPEED + ship.vy * 0.4,
      life: BULLET_LIFE,
    });
    audio.shoot();
  }

  // Bolts fly and expire.
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > VIEW_W + 20 || b.y < -20 || b.y > VIEW_H + 20) {
      world.bullets.splice(i, 1);
    }
  }

  // Bolts against rocks.
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    let spent = false;
    for (let j = world.asteroids.length - 1; j >= 0; j--) {
      const a = world.asteroids[j];
      const rr = a.radius + BULLET_RADIUS;
      if (dist2(b.x, b.y, a.x, a.y) < rr * rr) {
        world.bullets.splice(i, 1);
        spent = true;
        a.hits -= 1;
        spawnExplosion(world, b.x, b.y, '#ffe9a8', 5, 120);
        if (a.hits <= 0) destroyAsteroid(world, j, audio);
        break;
      }
    }
    if (spent) continue;
  }

  // Cargo pickup.
  for (let i = world.pods.length - 1; i >= 0; i--) {
    const p = world.pods[i];
    const rr = p.radius + ship.radius + 4;
    if (dist2(p.x, p.y, ship.x, ship.y) < rr * rr) {
      world.pods.splice(i, 1);
      world.podsLeft -= 1;
      spawnExplosion(world, p.x, p.y, '#ffd75e', 16, 150);
      audio.pickup(world.combo);
      award(world, POD_SCORE, p.x, p.y, 'CARGO');
      if (world.podsLeft <= 0) {
        const bonus = WAVE_CLEAR_BONUS * world.wave;
        world.score += bonus;
        addFloater(world, VIEW_W / 2, VIEW_H / 2 - 40, `WAVE ${world.wave} CLEAR  +${bonus}`, '#7dff9e');
        audio.waveClear();
        world.wave += 1;
        startWave(world);
        // startWave replaces world.pods with a fresh set: stop this loop
        // here, or it would walk the new wave's pods at the old index.
        break;
      }
    }
  }

  // Rocks against the ship, and the close call that pays for nerve.
  if (ship.invuln <= 0) {
    for (const a of world.asteroids) {
      const rr = a.radius + ship.radius;
      const d2 = dist2(a.x, a.y, ship.x, ship.y);
      if (d2 < rr * rr) {
        loseLife(world, audio);
        break;
      }
      const ring = rr + CLOSE_CALL_RADIUS;
      if (d2 < ring * ring) {
        if (!a.nearMiss) {
          a.nearMiss = true;
          award(world, CLOSE_CALL_SCORE, ship.x, ship.y - 26, 'CLOSE CALL');
        }
      } else if (d2 > (ring + 50) * (ring + 50)) {
        a.nearMiss = false;
      }
    }
  }

  // The multiplier only lives while the pilot keeps scoring.
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 1;
  }
}
