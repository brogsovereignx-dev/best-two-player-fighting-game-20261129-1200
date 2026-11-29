// EMBER CLASH — Rooftop Duel. Shared constants and move data.
// A two-player fighting game: two fighters on one screen, health bars, a timer,
// rounds, distinct moves with their own reach and recovery, blocking and a meter.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const FLOOR_Y = 606;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = VIEW_WIDTH - 70;
export const GRAVITY = 2600;
export const WALK_SPEED = 270;
export const JUMP_SPEED = 980;
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const ROUNDS_TO_WIN = 2;

// How long each announcement banner stays on screen, in seconds.
export const BANNER_ROUND = 1.5;
export const BANNER_FIGHT = 0.7;
export const BANNER_KO = 2.2;

// One move's frame data: startup (frames before the hit lands), active frames,
// recovery frames after it, reach in pixels, damage, and how far the victim is
// pushed back. Frames are 1/60 s steps.
export const MOVES = {
  jab: { startup: 4, active: 3, recovery: 9, reach: 82, damage: 5, push: 90, hitstun: 13, blockstun: 8, height: 118 },
  heavy: { startup: 11, active: 4, recovery: 18, reach: 108, damage: 11, push: 220, hitstun: 19, blockstun: 12, height: 118 },
  special: { startup: 10, active: 12, recovery: 22, reach: 168, damage: 15, push: 320, hitstun: 24, blockstun: 16, height: 118 },
};

// Chip damage taken while blocking a hit, and the meter gained on landing or taking a hit.
export const CHIP = { jab: 1, heavy: 2, special: 3 };
export const METER_ON_HIT = { jab: 8, heavy: 14, special: 18 };
export const METER_ON_TAKEN = { jab: 5, heavy: 8, special: 10 };
