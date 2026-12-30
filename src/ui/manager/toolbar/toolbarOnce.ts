/**
 * One step, such as opening a story, changes several things that each ask for the toolbar. Drawing it
 * makes every addon's tools anew, so within `drawToolbarOnce` it is drawn a single time, at the end.
 *
 * A tool may ask for the toolbar while it is being drawn: the dark mode addon sets the theme of the
 * story when it first draws its button. That drawing waits for the one under way. Inside it, the
 * toolbar would be drawn into itself and every tool would stand there twice.
 */
let depth = 0;
let drawing = false;
let last: (() => void) | undefined;

function run(draw: () => void): void {
  let next: (() => void) | undefined = draw;
  // oxlint-disable-next-line no-restricted-syntax -- drawing can ask for another drawing, so how many there are is not known
  while (next !== undefined) {
    last = undefined;
    drawing = true;
    try {
      next();
    } finally {
      drawing = false;
    }
    next = last;
  }
}

/** Draws now, or at the end of the step or of the drawing that is under way. */
export function askForToolbar(draw: () => void): void {
  if (depth === 0 && !drawing) run(draw);
  else last = draw;
}

export function drawToolbarOnce(step: () => void): void {
  depth += 1;
  try {
    step();
  } finally {
    depth -= 1;
    if (depth === 0 && !drawing) {
      const draw = last;
      last = undefined;
      if (draw !== undefined) run(draw);
    }
  }
}
