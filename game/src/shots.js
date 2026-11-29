// EMBER CLASH — screenshot scenes behind ?shot=cover|special|block|ko.
// Each scene plays the real rules forward from a fresh match, steered by
// scripted inputs, and freezes on the exact frame the shot needs: a real
// state the game reaches through play, never a hand-drawn mock-up.
import { blankInput } from './input.js';
import { cpuInput, startMatch, SCREEN_FIGHT, stepWorld } from './world.js';
import { EVENT_KO } from './combat.js';

/** Drive both fighters with the CPU for a few seconds so the fight looks lived-in. */
function warmUp(world, audio, seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i += 1) {
    const a = world.fighters[0];
    const b = world.fighters[1];
    stepWorld(world, { p1: cpuInput(world, a, b), p2: cpuInput(world, b, a) }, audio);
    if (world.phase !== 'fight') break;
  }
}

/**
 * Stage the named scene and return the screen to draw. The world is left in
 * the staged state (hit-stop frozen, sparks in the air, banner up).
 */
export function stageShot(name, world, audio) {
  startMatch(world, false);
  // Skip the ROUND banner: jump straight into the fight phase.
  world.phase = 'fight';
  world.phaseTime = 0;
  world.banner = '';
  world.bannerTime = 0;

  if (name === 'ko') return stageKo(world, audio);
  if (name === 'special') return stageSpecial(world, audio);
  if (name === 'block') return stageBlock(world, audio);
  return stageCover(world, audio);
}

function stageCover(world, audio) {
  warmUp(world, audio, 7);
  const [a, b] = world.fighters;
  // Kora lands a heavy on Vex: walk her into range, then swing.
  for (let i = 0; i < 240; i += 1) {
    const dist = Math.abs(b.x - a.x);
    const p1 = blankInput();
    const p2 = blankInput();
    if (dist > 100) p1[a.x < b.x ? 'right' : 'left'] = true;
    else if (i % 60 === 30) p1.heavy = true;
    stepWorld(world, { p1, p2 }, audio);
    if (world.phase !== 'fight') break;
    if (world.hitStop > 0) {
      // Freeze on the impact frame: sparks out, hit-stop holding.
      return { screen: SCREEN_FIGHT };
    }
  }
  return { screen: SCREEN_FIGHT };
}

function stageSpecial(world, audio) {
  warmUp(world, audio, 5);
  const [a, b] = world.fighters;
  a.meter = 100;
  b.meter = 60;
  for (let i = 0; i < 300; i += 1) {
    const dist = Math.abs(b.x - a.x);
    const p1 = blankInput();
    const p2 = blankInput();
    if (dist > 150) p1[a.x < b.x ? 'right' : 'left'] = true;
    else if (i % 50 === 25) p1.special = true;
    stepWorld(world, { p1, p2 }, audio);
    if (world.phase !== 'fight') break;
    if (world.hitStop > 0 && a.move === 'special') {
      return { screen: SCREEN_FIGHT };
    }
  }
  return { screen: SCREEN_FIGHT };
}

function stageBlock(world, audio) {
  warmUp(world, audio, 4);
  const [a, b] = world.fighters;
  for (let i = 0; i < 300; i += 1) {
    const dist = Math.abs(b.x - a.x);
    const p1 = blankInput();
    const p2 = blankInput();
    if (dist > 90) p1[a.x < b.x ? 'right' : 'left'] = true;
    else if (i % 40 === 20) p1.jab = true;
    p2.block = true;
    stepWorld(world, { p1, p2 }, audio);
    if (world.phase !== 'fight') break;
    if (world.hitStop > 0 && b.state === 'blockstun') {
      return { screen: SCREEN_FIGHT };
    }
  }
  return { screen: SCREEN_FIGHT };
}

function stageKo(world, audio) {
  warmUp(world, audio, 6);
  const [a, b] = world.fighters;
  // Vex is one hit from defeat; Kora finishes her with a heavy.
  b.hp = 8;
  for (let i = 0; i < 300; i += 1) {
    const dist = Math.abs(b.x - a.x);
    const p1 = blankInput();
    const p2 = blankInput();
    if (dist > 100) p1[a.x < b.x ? 'right' : 'left'] = true;
    else if (i % 45 === 22) p1.heavy = true;
    stepWorld(world, { p1, p2 }, audio);
    if (world.phase === 'roundEnd') {
      // Let the KO slow-mo and banner settle for a few frames.
      for (let j = 0; j < 20; j += 1) stepWorld(world, { p1: blankInput(), p2: blankInput() }, audio);
      return { screen: SCREEN_FIGHT };
    }
  }
  return { screen: SCREEN_FIGHT };
}
