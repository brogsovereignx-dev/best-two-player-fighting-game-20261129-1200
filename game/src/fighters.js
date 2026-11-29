// EMBER CLASH — the two fighters: their names, colours, silhouettes and moves.
// KORA is an ember fox: low, quick, orange. VEX is a storm heron: tall, rangy,
// teal. Both are drawn from code (no images), with a distinct silhouette and a
// distinct special move each.
import { ARENA_LEFT, ARENA_RIGHT, FLOOR_Y, MAX_HEALTH, MAX_METER } from './config.js';

export const FIGHTER_DEFS = [
  {
    id: 'kora',
    name: 'KORA',
    title: 'Ember Fox',
    body: '#e8632c',
    dark: '#a83c14',
    light: '#ffb347',
    accent: '#ffd23f',
    trim: '#fff3e0',
    height: 148,
    width: 62,
    crouchHeight: 98,
    specialName: 'EMBER LUNGE',
    specialLine: 'A blazing dash that carries her fist through the guard.',
  },
  {
    id: 'vex',
    name: 'VEX',
    title: 'Storm Heron',
    body: '#1fa8a0',
    dark: '#0e5f5b',
    light: '#7fe7dc',
    accent: '#b8f5ff',
    trim: '#e8fbff',
    height: 168,
    width: 56,
    crouchHeight: 104,
    specialName: 'GALE DIVE',
    specialLine: 'A leaping slam that crashes down from above.',
  },
];

/** A fresh fighter at the start of a match. `slot` is 0 (left) or 1 (right). */
export function createFighter(def, slot) {
  return {
    def,
    slot,
    x: slot === 0 ? ARENA_LEFT + 170 : ARENA_RIGHT - 170,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing: slot === 0 ? 1 : -1,
    hp: MAX_HEALTH,
    meter: 0,
    roundsWon: 0,
    state: 'idle',
    stateTime: 0,
    move: null,
    moveFrame: 0,
    hasHit: false,
    blocking: false,
    crouching: false,
    onGround: true,
    flash: 0,
    combo: 0,
    comboTimer: 0,
    walkPhase: 0,
    // Special-move motion state (lunge velocity / dive arc).
    specialVx: 0,
    specialVy: 0,
  };
}

/** The fighter's current body height: shorter while crouching or blocking low. */
export function bodyHeight(f) {
  return f.crouching || f.state === 'crouch' ? f.def.crouchHeight : f.def.height;
}

/** Reset a fighter to the start of a round, keeping rounds won and meter. */
export function resetFighterForRound(f) {
  f.x = f.slot === 0 ? ARENA_LEFT + 170 : ARENA_RIGHT - 170;
  f.y = FLOOR_Y;
  f.vx = 0;
  f.vy = 0;
  f.facing = f.slot === 0 ? 1 : -1;
  f.hp = MAX_HEALTH;
  f.state = 'idle';
  f.stateTime = 0;
  f.move = null;
  f.moveFrame = 0;
  f.hasHit = false;
  f.blocking = false;
  f.crouching = false;
  f.onGround = true;
  f.flash = 0;
  f.combo = 0;
  f.comboTimer = 0;
  f.specialVx = 0;
  f.specialVy = 0;
}

/** Meter as a 0..1 fraction, for the bar under the health bar. */
export function meterFraction(f) {
  return Math.max(0, Math.min(1, f.meter / MAX_METER));
}
