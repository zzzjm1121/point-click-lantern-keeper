// Pointer and keyboard input. The pointer is the game: where it rests decides the
// hotspot glow, the hover label and the cursor, and a click is handed to the world as a
// room coordinate. Keys are the small extras: Esc pauses, R restarts, M mutes.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const RESTART = new Set(['KeyR']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas, toLogical) {
  let actions = 0;
  let hover = { x: -1, y: -1, inside: false };
  let click = null;
  let muted = false;

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) muted = !muted;
    } else return;
    event.preventDefault();
  });

  function logicalPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return toLogical(event.clientX - rect.left, event.clientY - rect.top);
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = logicalPoint(event);
    hover = { x: point.x, y: point.y, inside: true };
  });
  canvas.addEventListener('pointerleave', () => {
    hover = { x: -1, y: -1, inside: false };
  });
  canvas.addEventListener('pointerdown', (event) => {
    click = logicalPoint(event);
    actions |= ACTION_CONFIRM;
  });

  return {
    /** The pointer's room position, or inside === false when it has left the canvas. */
    hover() {
      return hover;
    },
    /** The last click's room position, or null; reading it consumes it. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** True once right after M is pressed; the loop reads it to flip the mute. */
    takeMuteToggle() {
      const taken = muted;
      muted = false;
      return taken;
    },
  };
}
