// STAR SALVAGE — tuning constants. One place for every number that shapes
// how the game feels, so balancing never means hunting through logic.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SHIP_RADIUS = 14;
export const SHIP_ACCEL = 950; // px per second squared
export const SHIP_MAX_SPEED = 360;
export const SHIP_DRAG = 1.6; // exponential damping per second

export const BULLET_SPEED = 640;
export const BULLET_RADIUS = 3;
export const BULLET_LIFE = 0.9; // seconds
export const FIRE_INTERVAL = 0.13; // seconds between bolts

// Asteroid sizes: radius, hits to break, score when destroyed, split target.
export const ASTEROID_TYPES = {
  large: { radius: 46, hits: 3, score: 50, split: 'medium', splitCount: 2 },
  medium: { radius: 28, hits: 2, score: 25, split: 'small', splitCount: 2 },
  small: { radius: 15, hits: 1, score: 10, split: null, splitCount: 0 },
};

export const POD_RADIUS = 13;
export const POD_SCORE = 100;

export const START_LIVES = 3;
export const INVULN_SECONDS = 2.0;
export const COMBO_WINDOW = 3.0; // seconds to keep the multiplier alive
export const COMBO_MAX = 8;
export const CLOSE_CALL_RADIUS = 62; // extra ring around an asteroid that pays
export const CLOSE_CALL_SCORE = 25;

export const WAVE_CLEAR_BONUS = 250; // times the wave number

export function podsForWave(wave) {
  return Math.min(5 + wave, 10);
}

export function asteroidsForWave(wave) {
  return Math.min(4 + 2 * wave, 26);
}
