// EMBER CLASH — keyboard (both players) and mouse input.
// Player 1: A/D move, W jump, S block, F jab, G heavy, H special.
// Player 2: Arrow keys move/jump/block, Comma jab, Period heavy, Slash special.
// Enter or a mouse click confirms on the title and winner screens; C toggles
// CPU opponent for player 2; M toggles sound; P pauses.
export const ACTION_CONFIRM = 1;
export const ACTION_CPU = 2;
export const ACTION_MUTE = 4;
export const ACTION_PAUSE = 8;

/** One player's held/pressed state for a single step. */
export function blankInput() {
  return { left: false, right: false, jump: false, block: false, crouch: false, jab: false, heavy: false, special: false };
}

const P1_KEYS = {
  KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'block',
  KeyF: 'jab', KeyG: 'heavy', KeyH: 'special',
};
const P2_KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'block',
  Comma: 'jab', Period: 'heavy', Slash: 'special',
};

export function createInput(canvas) {
  const held = { p1: blankInput(), p2: blankInput() };
  const pressed = { p1: blankInput(), p2: blankInput() };
  let actions = 0;
  let click = false;

  function apply(code, down) {
    if (code === 'Enter' || code === 'Space') {
      if (down) actions |= ACTION_CONFIRM;
      return;
    }
    if (code === 'KeyC' && down) actions |= ACTION_CPU;
    if (code === 'KeyM' && down) actions |= ACTION_MUTE;
    if (code === 'KeyP' && down) actions |= ACTION_PAUSE;
    const p1 = P1_KEYS[code];
    if (p1) {
      held.p1[p1] = down;
      if (down) pressed.p1[p1] = true;
      return;
    }
    const p2 = P2_KEYS[code];
    if (p2) {
      held.p2[p2] = down;
      if (down) pressed.p2[p2] = true;
    }
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    apply(event.code, true);
  });
  window.addEventListener('keyup', (event) => apply(event.code, false));
  canvas.addEventListener('pointerdown', () => {
    click = true;
    actions |= ACTION_CONFIRM;
  });

  return {
    /** Held + just-pressed inputs for both players, then clear the pressed edges. */
    takeStep() {
      const p1 = { ...held.p1, jab: pressed.p1.jab, heavy: pressed.p1.heavy, special: pressed.p1.special, jump: pressed.p1.jump };
      const p2 = { ...held.p2, jab: pressed.p2.jab, heavy: pressed.p2.heavy, special: pressed.p2.special, jump: pressed.p2.jump };
      pressed.p1 = blankInput();
      pressed.p2 = blankInput();
      // S doubles as crouch: holding S while not attacking crouches.
      p1.crouch = held.p1.block && !held.p1.left && !held.p1.right;
      p2.crouch = held.p2.block && !held.p2.left && !held.p2.right;
      return { p1, p2 };
    },
    /** One-shot actions (confirm / CPU toggle / mute / pause) since the last read. */
    takeActions() {
      const value = actions;
      actions = 0;
      const wasClick = click;
      click = false;
      return { value, click: wasClick };
    },
  };
}
