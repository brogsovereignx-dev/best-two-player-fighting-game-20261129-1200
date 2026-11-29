// EMBER CLASH — the world: match state, rounds, timer, fighter physics,
// the simple CPU autopilot, and the slow-motion KO. One fixed 1/60 s step.
import {
  ARENA_LEFT, ARENA_RIGHT, BANNER_FIGHT, BANNER_KO, BANNER_ROUND, FLOOR_Y,
  GRAVITY, JUMP_SPEED, MAX_METER, MOVES, ROUND_TIME, ROUNDS_TO_WIN, SPECIAL_COST, STEP, WALK_SPEED,
} from './config.js';
import { createFighter, FIGHTER_DEFS, resetFighterForRound } from './fighters.js';
import { resolveAttack, spawnDust, spawnSparks, stepParticles, EVENT_BLOCK, EVENT_HIT, EVENT_KO } from './combat.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSED = 'paused';
export const EVENT_ROUND_END = 16;
export const EVENT_MATCH_END = 32;

export function createWorld(seed) {
  const world = {
    seed,
    fighters: [createFighter(FIGHTER_DEFS[0], 0), createFighter(FIGHTER_DEFS[1], 1)],
    particles: [],
    embers: [],
    screen: SCREEN_TITLE,
    phase: 'title', // title | intro | fight | roundEnd | matchEnd
    phaseTime: 0,
    round: 1,
    timer: ROUND_TIME,
    timerAcc: 0,
    hitStop: 0,
    shake: 0,
    slowMo: 0,
    banner: '',
    bannerTime: 0,
    winner: null,
    cpuOpponent: false,
    demo: true, // attract mode: two CPUs fight behind the title
    time: 0,
  };
  seedEmbers(world);
  return world;
}

function seedEmbers(world) {
  let s = world.seed || 1;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  world.embers = [];
  for (let i = 0; i < 26; i += 1) {
    world.embers.push({
      x: next() * 1280, y: next() * 720, size: 1 + next() * 2.5,
      speed: 12 + next() * 26, drift: (next() - 0.5) * 14, phase: next() * Math.PI * 2,
    });
  }
}

/** Start a fresh match (both fighters, round 1). */
export function startMatch(world, cpuOpponent) {
  world.cpuOpponent = cpuOpponent;
  world.demo = false;
  world.round = 1;
  world.winner = null;
  for (const f of world.fighters) {
    f.roundsWon = 0;
    f.meter = 0;
    resetFighterForRound(f);
  }
  world.particles = [];
  startRound(world);
}

/** Begin a round: reset positions, show the ROUND banner. */
export function startRound(world) {
  for (const f of world.fighters) resetFighterForRound(f);
  world.timer = ROUND_TIME;
  world.timerAcc = 0;
  world.hitStop = 0;
  world.shake = 0;
  world.slowMo = 0;
  world.phase = 'intro';
  world.phaseTime = 0;
  world.banner = `ROUND ${world.round}`;
  world.bannerTime = BANNER_ROUND;
}

function endRound(world, reason) {
  const [a, b] = world.fighters;
  const roundWinner = a.hp > 0 && b.hp <= 0 ? a : b.hp > 0 && a.hp <= 0 ? b : a.hp === b.hp ? null : a.hp > b.hp ? a : b;
  world.phase = 'roundEnd';
  world.phaseTime = 0;
  world.banner = reason === 'time' ? 'TIME UP!' : 'K.O.!';
  world.bannerTime = BANNER_KO;
  world.slowMo = reason === 'time' ? 0 : 1.1;
  if (roundWinner) {
    roundWinner.roundsWon += 1;
    roundWinner.state = 'win';
    roundWinner.stateTime = 0;
    const loser = roundWinner === a ? b : a;
    if (loser.hp <= 0) {
      loser.state = 'ko';
      loser.stateTime = 0;
    }
    world.winner = roundWinner;
  } else {
    world.winner = null;
  }
  return EVENT_ROUND_END;
}

function endMatch(world) {
  world.phase = 'matchEnd';
  world.phaseTime = 0;
  world.banner = world.winner ? `${world.winner.def.name} WINS!` : 'DRAW!';
  world.bannerTime = 0;
  return EVENT_MATCH_END;
}

/** Face each fighter toward the other while both are grounded and free. */
function faceEachOther(a, b) {
  if (a.onGround && (a.state === 'idle' || a.state === 'walk' || a.state === 'block')) a.facing = b.x >= a.x ? 1 : -1;
  if (b.onGround && (b.state === 'idle' || b.state === 'walk' || b.state === 'block')) b.facing = a.x >= b.x ? 1 : -1;
}

function startAttack(f, moveId, audio) {
  const move = MOVES[moveId];
  f.state = 'attack';
  f.stateTime = 0;
  f.move = moveId;
  f.moveFrame = 0;
  f.hasHit = false;
  f.vx = 0;
  if (moveId === 'special') {
    if (f.def.id === 'kora') {
      f.specialVx = f.facing * 620;
      f.specialVy = 0;
    } else {
      // VEX's Gale Dive: leap up and forward, then slam down.
      f.specialVx = f.facing * 380;
      f.specialVy = -760;
      f.vy = -760;
      f.onGround = false;
    }
    audio.special();
  } else if (moveId === 'heavy') audio.whiff();
  else audio.whiff();
}

/** Step one fighter through its state for this frame. Returns event bits. */
function stepFighter(world, f, other, input, audio) {
  let events = 0;
  f.stateTime += STEP;
  if (f.flash > 0) f.flash -= STEP;
  if (f.comboTimer > 0) {
    f.comboTimer -= STEP;
    if (f.comboTimer <= 0) f.combo = 0;
  }

  const free = f.state === 'idle' || f.state === 'walk' || f.state === 'crouch' || f.state === 'block';
  const grounded = f.onGround;

  if (f.state === 'hit' || f.state === 'blockstun') {
    const stun = f.state === 'hit' ? f.hitstun : f.blockstun;
    if (f.stateTime * 60 >= stun) {
      f.state = 'idle';
      f.stateTime = 0;
      f.vx = 0;
    }
  } else if (f.state === 'attack') {
    const move = MOVES[f.move];
    f.moveFrame += 1;
    const total = move.startup + move.active + move.recovery;
    if (f.move === 'special' && f.def.id === 'kora' && f.moveFrame > move.startup && f.moveFrame <= move.startup + move.active) {
      f.x += f.specialVx * STEP;
      if (Math.random() < 0.7) spawnSparks(world.particles, f.x - f.facing * 20, f.y - 70, '#ff7a2c', 1, 120);
    }
    if (f.move === 'special' && f.def.id === 'vex' && !f.onGround) {
      f.vy += GRAVITY * STEP;
      f.y += f.vy * STEP;
      f.x += f.specialVx * STEP;
      if (f.y >= FLOOR_Y) {
        f.y = FLOOR_Y;
        f.onGround = true;
        f.vy = 0;
        spawnDust(world.particles, f.x, FLOOR_Y, 10);
        world.shake = Math.max(world.shake, 6);
      }
    }
    if (f.moveFrame > move.startup && f.moveFrame <= move.startup + move.active) {
      events |= resolveAttack(world, f, other);
    }
    if (f.moveFrame >= total) {
      f.state = 'idle';
      f.stateTime = 0;
      f.move = null;
      f.vx = 0;
    }
  } else if (free) {
    f.blocking = Boolean(input.block) && grounded;
    f.crouching = Boolean(input.crouch) && grounded;
    if (f.blocking) {
      f.state = 'block';
      f.vx = 0;
    } else if (f.crouching) {
      f.state = 'crouch';
      f.vx = 0;
    } else {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (dir !== 0) {
        f.state = 'walk';
        f.vx = dir * WALK_SPEED;
        f.walkPhase += STEP * 10;
      } else {
        f.state = 'idle';
        f.vx = 0;
      }
      if (input.jump && grounded) {
        f.vy = -JUMP_SPEED;
        f.onGround = false;
        f.state = 'jump';
        f.stateTime = 0;
        audio.jump();
      }
    }
    if (grounded && !f.blocking) {
      if (input.special && f.meter >= SPECIAL_COST) {
        f.meter -= SPECIAL_COST;
        startAttack(f, 'special', audio);
      } else if (input.jab) startAttack(f, 'jab', audio);
      else if (input.heavy) startAttack(f, 'heavy', audio);
    }
  }

  // Physics: gravity, floor, arena walls, and keep the fighters from passing through each other.
  if (!f.onGround) {
    f.vy += GRAVITY * STEP;
    f.y += f.vy * STEP;
    if (f.y >= FLOOR_Y) {
      f.y = FLOOR_Y;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') { f.state = 'idle'; f.stateTime = 0; }
      spawnDust(world.particles, f.x, FLOOR_Y, 4);
      audio.land();
    }
  }
  if (f.state !== 'attack' || f.move !== 'special') f.x += f.vx * STEP;
  f.x = Math.max(ARENA_LEFT + 20, Math.min(ARENA_RIGHT - 20, f.x));
  return events;
}

/** Keep the two fighters from overlapping: push the lighter one apart. */
function separateFighters(a, b) {
  const minGap = (a.def.width + b.def.width) / 2 + 8;
  const gap = b.x - a.x;
  if (Math.abs(gap) >= minGap || a.y < FLOOR_Y - 40 || b.y < FLOOR_Y - 40) return;
  const push = (minGap - Math.abs(gap)) / 2;
  const dir = gap >= 0 ? 1 : -1;
  a.x -= dir * push;
  b.x += dir * push;
  a.x = Math.max(ARENA_LEFT + 20, Math.min(ARENA_RIGHT - 20, a.x));
  b.x = Math.max(ARENA_LEFT + 20, Math.min(ARENA_RIGHT - 20, b.x));
}

/** The CPU: walk in, strike in range, block sometimes, jump rarely. */
export function cpuInput(world, me, foe) {
  const input = { left: false, right: false, jump: false, block: false, crouch: false, jab: false, heavy: false, special: false };
  if (me.state === 'hit' || me.state === 'ko' || me.state === 'blockstun') return input;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';
  const r = Math.random();
  if (foe.state === 'attack' && dist < 200 && r < 0.45) {
    input.block = true;
    return input;
  }
  if (dist > 120) {
    input[toward] = true;
    if (r < 0.03) input.jump = true;
  } else {
    if (me.meter >= SPECIAL_COST && r < 0.25) input.special = true;
    else if (r < 0.16) input.heavy = true;
    else if (r < 0.5) input.jab = true;
    else if (r < 0.58) input[away] = true;
    else if (r < 0.62) input.block = true;
  }
  return input;
}

/**
 * Advance the world one fixed step. `inputs` is { p1, p2 } from input.js.
 * Returns event bits for sound (hit / block / KO / round end / match end).
 */
export function stepWorld(world, inputs, audio) {
  let events = 0;
  world.time += STEP;
  if (world.bannerTime > 0) world.bannerTime -= STEP;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - STEP * 40);
  stepParticles(world, STEP);
  for (const e of world.embers) {
    e.y -= e.speed * STEP;
    e.x += Math.sin(world.time + e.phase) * e.drift * STEP;
    if (e.y < -10) { e.y = 730; e.x = Math.random() * 1280; }
  }

  if (world.phase === 'title' && world.demo) {
    // Attract mode: the two CPUs spar behind the title screen.
    const [a, b] = world.fighters;
    faceEachOther(a, b);
    events |= stepFighter(world, a, b, cpuInput(world, a, b), audio);
    events |= stepFighter(world, b, a, cpuInput(world, b, a), audio);
    separateFighters(a, b);
    if (a.hp <= 0 || b.hp <= 0) {
      for (const f of world.fighters) resetFighterForRound(f);
    }
    return events;
  }

  if (world.phase === 'intro') {
    world.phaseTime += STEP;
    if (world.phaseTime >= BANNER_ROUND) {
      world.phase = 'fight';
      world.phaseTime = 0;
      world.banner = 'FIGHT!';
      world.bannerTime = BANNER_FIGHT;
      audio.bell();
    }
    return events;
  }

  if (world.phase === 'roundEnd' || world.phase === 'matchEnd') {
    // The KO slow-mo: the round-end clock runs at a third of its speed while
    // slowMo lasts, then the banner and the winner settle at full speed.
    if (world.slowMo > 0) {
      world.slowMo -= STEP;
      world.phaseTime += STEP * 0.3;
    } else {
      world.phaseTime += STEP;
    }
    const [a, b] = world.fighters;
    for (const f of world.fighters) {
      f.stateTime += STEP;
      if (f.flash > 0) f.flash -= STEP;
      if (f.state === 'ko') f.y = FLOOR_Y;
    }
    if (world.phase === 'roundEnd' && world.phaseTime >= BANNER_KO) {
      if (world.winner && world.winner.roundsWon >= ROUNDS_TO_WIN) {
        events |= endMatch(world);
      } else {
        world.round += 1;
        startRound(world);
      }
    }
    return events;
  }

  if (world.phase !== 'fight') return events;

  // Hit-stop freezes the fighters (but not the particles) for a few frames.
  if (world.hitStop > 0) {
    world.hitStop -= 1;
    return events;
  }

  world.timerAcc += STEP;
  if (world.timerAcc >= 1) {
    world.timerAcc -= 1;
    world.timer -= 1;
    if (world.timer <= 0) {
      world.timer = 0;
      events |= endRound(world, 'time');
      audio.ko();
      return events;
    }
  }

  const [a, b] = world.fighters;
  faceEachOther(a, b);
  // Player 1 is always the human; player 2 is CPU only in CPU mode.
  const p1Input = inputs.p1;
  const p2Input = world.cpuOpponent ? cpuInput(world, b, a) : inputs.p2;
  events |= stepFighter(world, a, b, p1Input, audio);
  events |= stepFighter(world, b, a, p2Input, audio);
  separateFighters(a, b);

  if (a.hp <= 0 || b.hp <= 0) {
    events |= endRound(world, 'ko');
    audio.ko();
  }
  return events;
}

/** The match winner for the winner screen, or null. */
export function matchWinner(world) {
  return world.winner;
}
