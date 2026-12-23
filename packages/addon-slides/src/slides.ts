/** Which pages are decks, and where a page is cut into slides. */

/** A page is a deck by the name of its file: `Talk.slides.mdx`. */
export const isDeck = (importPath: string): boolean => importPath.endsWith('.slides.mdx');

/**
 * The slides of a page: its top-level elements, cut at each line (`---` in MDX, an `<hr>`). The lines
 * themselves belong to no slide, and a part without elements is no slide.
 */
export function slidesOf<T extends { tagName: string }>(elements: readonly T[]): T[][] {
  const slides: T[][] = [[]];
  for (const el of elements) {
    if (el.tagName.toUpperCase() === 'HR') slides.push([]);
    else slides.at(-1)?.push(el);
  }
  return slides.filter((s) => s.length > 0);
}

/** `wanted` as a slide that exists: a whole number from 0 to `count - 1`. */
export function clampSlide(wanted: number, count: number): number {
  if (!Number.isFinite(wanted)) return 0;
  return Math.max(0, Math.min(count - 1, Math.trunc(wanted)));
}

export type Move = 'next' | 'previous' | 'first' | 'last' | 'fullscreen';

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
    default: {
      return undefined;
    }
  }
}

/** The slide a move leads to. */
export function afterMove(move: Exclude<Move, 'fullscreen'>, now: number, count: number): number {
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
