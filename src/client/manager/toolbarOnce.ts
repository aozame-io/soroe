/**
 * One step, such as opening a story, changes several things that each ask for the toolbar. Drawing it
 * makes every addon's tools anew, so within `drawToolbarOnce` it is drawn a single time, at the end.
 */
let depth = 0;
let last: (() => void) | undefined;

/** Draws now, or at the end of the step that is under way. */
export function askForToolbar(draw: () => void): void {
  if (depth === 0) draw();
  else last = draw;
}

export function drawToolbarOnce(step: () => void): void {
  depth += 1;
  try {
    step();
  } finally {
    depth -= 1;
    if (depth === 0) {
      const draw = last;
      last = undefined;
      draw?.();
    }
  }
}
