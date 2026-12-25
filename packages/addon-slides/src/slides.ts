/** Which pages are decks, and where a page is cut into slides. */

/** A page is a deck by the name of its file: `Talk.slides.mdx`. */
export const isDeck = (importPath: string): boolean => importPath.endsWith('.slides.mdx');

/**
 * The slides of a page: its top-level elements, cut at each line (`---` in MDX, an `<hr>`). The lines
 * themselves belong to no slide, and a part without elements is no slide.
 */
export function slidesOf<T extends { tagName: string }>(elements: readonly T[]): T[][] {
  const slides: T[][] = [[]];
  elements.forEach((el) => {
    if (el.tagName.toUpperCase() === 'HR') slides.push([]);
    else slides.at(-1)?.push(el);
  });
  return slides.filter((s) => s.length > 0);
}

/** `wanted` as a slide that exists: a whole number from 0 to `count - 1`. */
export function clampSlide(wanted: number, count: number): number {
  if (!Number.isFinite(wanted)) return 0;
  return Math.max(0, Math.min(count - 1, Math.trunc(wanted)));
}

export type Move = 'next' | 'previous' | 'first' | 'last' | 'fullscreen' | 'notes';

/** The moves that lead to another slide. */
export type Go = Exclude<Move, 'fullscreen' | 'notes'>;

type Key = {
  key: string;
  shiftKey?: boolean;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
};

/** What a key does on a deck. `onControl`: the focus is on something that takes Space and Enter itself. */
export function moveOf(e: Key, onControl: boolean): Move | undefined {
  if (e.altKey === true || e.ctrlKey === true || e.metaKey === true) return undefined;
  switch (e.key) {
    case 'ArrowRight':
    case 'ArrowDown':
    case 'PageDown': {
      return 'next';
    }
    case 'ArrowLeft':
    case 'ArrowUp':
    case 'PageUp': {
      return 'previous';
    }
    case 'Home': {
      return 'first';
    }
    case 'End': {
      return 'last';
    }
    case ' ': {
      if (onControl) return undefined;
      return e.shiftKey === true ? 'previous' : 'next';
    }
    case 'f':
    case 'F': {
      return 'fullscreen';
    }
    case 'n':
    case 'N': {
      return 'notes';
    }
    default: {
      return undefined;
    }
  }
}

/** The slide a move leads to. */
export function afterMove(move: Go, now: number, count: number): number {
  const to = { next: now + 1, previous: now - 1, first: 0, last: count - 1 }[move];
  return clampSlide(to, count);
}

/** How much a slide of `stage` is made smaller or larger to fit into `room`, both in pixels. */
export function fit(
  room: { width: number; height: number },
  stage: { width: number; height: number },
): number {
  const scale = Math.min(room.width / stage.width, room.height / stage.height);
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
}

/** Where a deck is: the slide, and how many of its steps show. */
export type Place = { slide: number; step: number };

/**
 * Where a move leads when slides have steps (parts that come one by one). `steps[i]` is the number of
 * steps of slide `i`. Forward, a slide first shows its next step; back, it first takes its last one away.
 * A slide that is come back to shows all of its steps, and so does a slide that is jumped to.
 */
export function afterStep(move: Go, at: Place, steps: readonly number[]): Place {
  const all = (slide: number): Place => ({ slide, step: steps[slide] ?? 0 });
  const have = steps[at.slide] ?? 0;
  if (move === 'next') {
    if (at.step < have) return { slide: at.slide, step: at.step + 1 };
    const slide = afterMove('next', at.slide, steps.length);
    return slide === at.slide ? at : { slide, step: 0 };
  }
  if (move === 'previous') {
    if (at.step > 0) return { slide: at.slide, step: Math.min(at.step, have) - 1 };
    const slide = afterMove('previous', at.slide, steps.length);
    return slide === at.slide ? at : all(slide);
  }
  return all(afterMove(move, at.slide, steps.length));
}

/** The name of a theme as it may stand in an attribute: letters, digits, `-` and `_`. Anything else is no theme. */
export function themeName(value: unknown): string | undefined {
  return typeof value === 'string' && /^[\w-]+$/u.test(value) ? value : undefined;
}

const two = (n: number): string => String(n).padStart(2, '0');

/** The time since a talk began: `7:05`, and `1:02:03` from an hour on. */
export function elapsed(ms: number): string {
  const total = Math.max(0, Math.floor((Number.isFinite(ms) ? ms : 0) / 1000));
  const [h, m, sec] = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
  return h > 0 ? `${String(h)}:${two(m)}:${two(sec)}` : `${String(m)}:${two(sec)}`;
}
