/**
 * The toolbar and the panel follow the canvas. What they show depends on the story, of which nothing is
 * known until the preview says it: drawn at once, they would lose their tools and tabs for a moment each
 * time that another story is opened, and the canvas would change its size under the story before.
 */
import { QUIET_MS } from './canvasWait';

type Hold = { panel: boolean; end: () => void; timer: ReturnType<typeof setTimeout> };

let hold: Hold | undefined;
let isKnown = true;

/** Another story was asked for. `panel`: whether the panel is on the screen now. `end` draws the parts. */
export function holdParts(panel: boolean, end: () => void): void {
  const shown = hold?.panel ?? panel;
  clearTimeout(hold?.timer);
  isKnown = false;
  hold = { panel: shown, end, timer: setTimeout(letPartsGo, QUIET_MS) };
}

/** The toolbar and the content of the panel wait. */
export const arePartsHeld = (): boolean => !isKnown;

/** Whether the panel stays on the screen, or away, whatever the new story asks for. */
export const heldPanel = (): boolean | undefined => hold?.panel;

/** The preview said what the story is: it can be drawn beside the canvas, which keeps its size. */
export function partsKnown(): void {
  isKnown = true;
}

/** The canvas shows the story, or it takes long. */
export function letPartsGo(): void {
  const held = hold;
  if (held === undefined) return;
  clearTimeout(held.timer);
  hold = undefined;
  isKnown = true;
  held.end();
}
