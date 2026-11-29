// EMBER CLASH — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. Screens: title (with a CPU
// demo fight behind it), fight, paused and match end.
//
// ?seed=N fixes the ember drift. ?shot=cover|special|block|ko (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createAudio } from './audio.js';
import { createWorld, SCREEN_FIGHT, SCREEN_PAUSED, SCREEN_TITLE, startMatch, stepWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_CPU, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput(canvas);

// Test hooks: the screenshot driver and play-tests read these.
window.__game = world;
window.__shotReady = false;

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world, audio);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let cpuMode = false;
  let accumulator = 0;
  let last = performance.now();

  function startFight(cpu) {
    cpuMode = cpu;
    audio.unlock();
    startMatch(world, cpu);
    screen = SCREEN_FIGHT;
    announce(cpu ? 'Kora versus the CPU. First to 2 rounds.' : 'Two players. First to 2 rounds.');
  }

  function backToTitle() {
    world.phase = 'title';
    world.demo = true;
    world.round = 1;
    world.timer = 60;
    world.banner = '';
    world.bannerTime = 0;
    for (const f of world.fighters) {
      f.hp = 100;
      f.meter = 0;
      f.roundsWon = 0;
      f.state = 'idle';
      f.stateTime = 0;
      f.move = null;
      f.x = f.slot === 0 ? 240 : 1040;
      f.y = 606;
      f.vx = 0;
      f.vy = 0;
      f.onGround = true;
    }
    screen = SCREEN_TITLE;
    announce('Ember Clash. Press Enter or click to fight.');
  }

  function handleActions() {
    const { value, click } = input.takeActions();
    if (value & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (value & ACTION_CPU && screen === SCREEN_TITLE) {
      startFight(true);
      return;
    }
    if (value & ACTION_PAUSE) {
      if (screen === SCREEN_FIGHT) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_FIGHT;
        announce('Fighting.');
      }
      return;
    }
    if (value & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE) startFight(false);
      else if (world.phase === 'matchEnd') backToTitle();
    }
    void click;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_FIGHT) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_FIGHT)) {
        const inputs = input.takeStep();
        stepWorld(world, inputs, audio);
        accumulator -= STEP;
        if (world.phase === 'matchEnd') break;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_FIGHT) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Clash. Press Enter or click to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
