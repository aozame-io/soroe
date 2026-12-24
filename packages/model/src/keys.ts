/** The keys on the picture. */
import type { Camera } from './orbit';
import type { Stage } from './stage';

/** What is used of an event, which each framework types in its own way. */
export type KeyEvent = {
  key: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  preventDefault: () => void;
};

/** What a key does, in degrees or in parts of the picture; nothing for the keys of others. */
export function keyed(event: KeyEvent, stage: Stage, start: Camera): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  const [x, y] =
    {
      ArrowLeft: [-1, 0] as const,
      ArrowRight: [1, 0] as const,
      ArrowUp: [0, -1] as const,
      ArrowDown: [0, 1] as const,
    }[event.key] ?? ([0, 0] as const);
  if (x !== 0 || y !== 0) {
    // The model goes the way of the arrow, as with a hand
    if (event.shiftKey) stage.move(x / 10, y / 10);
    else stage.turn(-x * 15, y * 15);
    return true;
  }
  if (event.key === '+' || event.key === '=') stage.zoom(1.25);
  else if (event.key === '-') stage.zoom(1 / 1.25);
  else if (event.key === 'Home') stage.goTo(start);
  else return false;
  return true;
}
