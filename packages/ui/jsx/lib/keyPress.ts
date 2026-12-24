/**
 * How a key on the screen is pressed. A finger that lifts on the key presses it, so that two thumbs
 * can type fast: the browser sends no `click` while another finger is still down. A `click` without
 * a pointer (Enter, Space, a screen reader) presses it too. A key that repeats acts at once, and
 * again and again while it is held.
 */

/** How long a key is held before it repeats, and how long between two repeats, in ms. */
export const REPEAT_AFTER = 400;
export const REPEAT_EVERY = 60;
/**
 * A `click` from a pointer this soon after a pointer has pressed a key belongs to that press. Of any
 * key: where the press shows other keys, the click lands on the one that came under the finger.
 */
const SAME_PRESS = 700;
let pointerPressedAt = -SAME_PRESS;

export type Press = {
  act: () => void;
  /** Acts on the way down, and goes on while it is held. */
  repeat: boolean;
  /** Leaves the focus where it is, such as in the field that is typed into. */
  keepFocus: boolean;
};

/** What is used of the events, which each framework types in its own way. */
type Down = { button: number; pointerId: number; preventDefault: () => void };
type Up = { pointerId: number; clientX: number; clientY: number; currentTarget: unknown };

export type Pressing = {
  onPointerDown: (e: Down) => void;
  onMouseDown: (e: { preventDefault: () => void }) => void;
  onPointerUp: (e: Up) => void;
  onPointerCancel: () => void;
  onClick: (e: { detail: number }) => void;
};

/** Whether the pointer is still on the key: a finger stays the key's own until it lifts, wherever it goes. */
function isOn(e: Up): boolean {
  if (!(e.currentTarget instanceof Element)) return false;
  const box = e.currentTarget.getBoundingClientRect();
  return (
    e.clientX >= box.left &&
    e.clientX <= box.right &&
    e.clientY >= box.top &&
    e.clientY <= box.bottom
  );
}

/** The press that is going on, which a key keeps while it is drawn again. */
export type Hold = {
  pointer: number | undefined;
  timer: ReturnType<typeof setTimeout> | undefined;
  /** What a repeat does: what the key did when it went down. */
  act: () => void;
};

export const newHold = (): Hold => ({
  pointer: undefined,
  timer: undefined,
  act: () => undefined,
});

/** Ends a repeat that is going on, as when the key goes away. */
export function stopHold(hold: Hold): void {
  clearTimeout(hold.timer);
  hold.timer = undefined;
  hold.pointer = undefined;
}

/**
 * The listeners of one key, made each time it is drawn: a key that is pressed right after it
 * changed does the new thing.
 */
export function pressing(hold: Hold, now: Press): Pressing {
  const again = (): void => {
    hold.act();
    hold.timer = setTimeout(again, REPEAT_EVERY);
  };
  return {
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      if (now.keepFocus) e.preventDefault();
      stopHold(hold);
      // A new press: the click that follows is its own, whatever the press before did
      pointerPressedAt = -SAME_PRESS;
      hold.pointer = e.pointerId;
      if (!now.repeat) return;
      pointerPressedAt = Date.now();
      hold.act = now.act;
      now.act();
      hold.timer = setTimeout(again, REPEAT_AFTER);
    },
    // The focus moves at `mousedown`, which some browsers send although `pointerdown` was refused
    onMouseDown: (e) => {
      if (now.keepFocus) e.preventDefault();
    },
    onPointerUp: (e) => {
      if (e.pointerId !== hold.pointer) return;
      stopHold(hold);
      if (now.repeat) {
        pointerPressedAt = Date.now();
      } else if (isOn(e)) {
        pointerPressedAt = Date.now();
        now.act();
      }
    },
    onPointerCancel: () => stopHold(hold),
    // Enter and Space click without a pointer (`detail` 0): those always press
    onClick: (e) => {
      if (e.detail !== 0 && Date.now() - pointerPressedAt < SAME_PRESS) return;
      now.act();
    },
  };
}
