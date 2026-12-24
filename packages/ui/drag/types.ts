/** What an area is told, and what its parts share. */
import type { Point } from './boxes';
import type { DragDrop, DragMove } from './move';
import type { DragWords } from './say';

export type DragOptions = {
  /** Items come to another place in their list, or to another list. */
  onMove?: ((move: DragMove) => void) | undefined;
  /** Items come onto a `dropPlace`. */
  onDrop?: ((drop: DragDrop) => void) | undefined;
  /** The ids of the selected items: who drags one of them takes all along. */
  selected?: readonly string[] | undefined;
  /** Whether these items may go to the list or the place with this id. Left out, all may. */
  canDrop?: ((ids: string[], to: string) => boolean) | undefined;
  /**
   * What shows where it goes. With `room`, the others make way. With `line`, nothing moves before it
   * is let go: for tables and long texts.
   */
  look?: 'room' | 'line' | undefined;
  /** What is said to screen readers after a move, in the language of the app. */
  words?: DragWords | undefined;
  /** Says it. Left out, the area does it itself. */
  say?: ((text: string) => void) | undefined;
  /** How long things take to their place, in ms. Left out, 180, and 0 for who asked for less motion. */
  duration?: (() => number) | undefined;
};

/** Where an item can go from here, for a menu that does the same as dragging. */
export type DragChoices = {
  previous: boolean;
  next: boolean;
  /** Whether the items stand beside each other: then `next` is not down. */
  inRows: boolean;
  /** The other lists and the places, by their labels. */
  others: { id: string; label: string }[];
};
/** One step on, an end of the list, or the id of another list or a place. */
export type DragStep = 'previous' | 'next' | 'first' | 'last' | { to: string };

export type DragArea = {
  choices: (id: string) => DragChoices;
  /** Moves an item without a pointer. Returns whether there was somewhere to go. */
  move: (id: string, step: DragStep) => boolean;
  /** Takes everything away again. */
  stop: () => void;
};

export type Target = { list: HTMLElement; index: number } | { place: HTMLElement; at: Point };

/** What the parts of an area share. */
export type Shared = {
  root: HTMLElement;
  options: () => DragOptions;
  idsWith: (item: HTMLElement) => string[];
  /** The lists that an item may go to, its own among them. */
  listsFor: (item: HTMLElement, ids: readonly string[]) => HTMLElement[];
  allows: (ids: readonly string[], to: Element) => boolean;
  duration: () => number;
  /** Tells the app. Returns false where nothing would change. */
  commit: (item: HTMLElement, ids: string[], target: Target) => boolean;
};
