// EMBER CLASH — combat: hitboxes, damage, blocking, hit-stop, sparks and
// floating damage numbers. Pure functions over the two fighters plus a
// particle list the renderer draws.
import { CHIP, METER_ON_HIT, METER_ON_TAKEN, MOVES } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_WHIF = 8;

/** A spark burst at (x, y): coloured streaks flying out from the impact. */
export function spawnSparks(particles, x, y, colour, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const v = speed * (0.4 + Math.random() * 0.8);
    particles.push({
      kind: 'spark', x, y,
      vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 60,
      life: 0.28 + Math.random() * 0.18, maxLife: 0.46, colour,
      size: 2 + Math.random() * 3,
    });
  }
}

/** A floating damage number that rises and fades. */
export function spawnDamageNumber(particles, x, y, text, colour) {
  particles.push({ kind: 'text', x, y, vx: 0, vy: -70, life: 0.8, maxLife: 0.8, text, colour, size: 26 });
}

/** Dust kicked up when a fighter lands or dashes. */
export function spawnDust(particles, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    particles.push({
      kind: 'dust', x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 6,
      vx: (Math.random() - 0.5) * 120, vy: -20 - Math.random() * 50,
      life: 0.4 + Math.random() * 0.2, maxLife: 0.6, colour: '#c9b18a', size: 4 + Math.random() * 4,
    });
  }
}

/**
 * Test the attacker's active hitbox against the defender's body this step.
 * Returns an event bitmask. Hit-stop frames and shake are written onto `world`.
 */
export function resolveAttack(world, attacker, defender) {
  const move = MOVES[attacker.move];
  if (!move || attacker.hasHit) return 0;
  const reach = move.reach;
  const front = attacker.x + attacker.facing * (attacker.def.width / 2);
  const hitX = front + attacker.facing * (reach / 2);
  const hitHalf = reach / 2;
  const defTop = defender.y - (defender.crouching ? defender.def.crouchHeight : defender.def.height);
  const atkTop = attacker.y - move.height;
  const overlapX = Math.abs(hitX - defender.x) < hitHalf + defender.def.width / 2 + 6;
  const overlapY = atkTop < defender.y && attacker.y > defTop;
  if (!overlapX || !overlapY) return 0;

  attacker.hasHit = true;
  const blocked = defender.blocking && defender.onGround && defender.state !== 'hit' && defender.state !== 'ko';
  const damage = blocked ? CHIP[attacker.move] : move.damage;
  defender.hp = Math.max(0, defender.hp - damage);
  const impactX = defender.x - defender.facing * (defender.def.width / 2 + 4);
  const impactY = defender.y - defender.def.height * 0.62;

  if (blocked) {
    defender.meter = Math.min(100, defender.meter + METER_ON_TAKEN[attacker.move]);
    attacker.meter = Math.min(100, attacker.meter + METER_ON_HIT[attacker.move] / 2);
    defender.state = 'blockstun';
    defender.stateTime = 0;
    defender.blockstun = move.blockstun;
    spawnSparks(world.particles, impactX, impactY, '#bfe9ff', 8, 260);
    world.hitStop = 2;
    return EVENT_BLOCK;
  }

  attacker.meter = Math.min(100, attacker.meter + METER_ON_HIT[attacker.move]);
  defender.meter = Math.min(100, defender.meter + METER_ON_TAKEN[attacker.move]);
  defender.state = 'hit';
  defender.stateTime = 0;
  defender.hitstun = move.hitstun;
  defender.vx = attacker.facing * move.push;
  if (!defender.onGround) defender.vy = -220;
  defender.flash = 0.12;
  attacker.combo += 1;
  attacker.comboTimer = 1.6;
  const colour = attacker.move === 'special' ? attacker.def.accent : '#ffe08a';
  spawnSparks(world.particles, impactX, impactY, colour, attacker.move === 'special' ? 22 : 14, attacker.move === 'special' ? 520 : 380);
  spawnDamageNumber(world.particles, impactX, impactY - 30, String(damage), attacker.move === 'special' ? attacker.def.accent : '#ffffff');
  world.hitStop = attacker.move === 'jab' ? 4 : attacker.move === 'heavy' ? 6 : 8;
  world.shake = attacker.move === 'jab' ? 3 : attacker.move === 'heavy' ? 7 : 10;
  if (defender.hp <= 0) return EVENT_HIT | EVENT_KO;
  return EVENT_HIT;
}

/** Advance particles and fade flashes; called every step. */
export function stepParticles(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'spark') p.vy += 900 * dt;
    if (p.kind === 'dust') p.vy += 160 * dt;
  }
}
