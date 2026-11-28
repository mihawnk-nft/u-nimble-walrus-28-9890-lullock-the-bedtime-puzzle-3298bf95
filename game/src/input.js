// Keyboard and pointer input. Held keys give a turning direction; one-shot presses
// (begin, mute) are queued as bit flags and taken once by the loop, so a press between
// two frames is never lost and never counted twice. Dragging the dial turns it directly:
// the drag's speed is capped, so even a flick stays gentle.

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let left = false;
  let right = false;
  let actions = 0;
  /** The turning the pointer drag asks for right now: -1, 0 or 1, set by each move. */
  let dragDirection = 0;
  let dragging = false;
  let lastX = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
    dragDirection = 0;
  });
  target.addEventListener('pointerdown', (event) => {
    dragging = true;
    lastX = event.clientX;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    // Only a real move steers: a trembling hand does not spin the dial.
    dragDirection = Math.abs(dx) < 2 ? 0 : Math.sign(dx);
  });
  window.addEventListener('pointerup', () => {
    dragging = false;
    dragDirection = 0;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both; a drag wins over the keys. */
    direction() {
      if (dragDirection !== 0) return dragDirection;
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
