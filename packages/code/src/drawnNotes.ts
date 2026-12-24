import type { ReactNode } from '#jsx';

/** The comments as the lines draw them. What is behind it is fetched only by an app that has comments. */
export type DrawnNotes<Scroller extends HTMLElement> = {
  /** Whether a line is chosen, commented on right now, or pointed at with the keyboard. */
  isActive: (key: string) => boolean;
  /** The keys of lines that have to be drawn: those with a mark, and the one to show. */
  wanted: ReadonlySet<string>;
  /** The marks at a line. Without a key, the room for them. */
  pins: (key?: string) => ReactNode;
  /** The button for the list, in the bar. */
  toggle: ReactNode;
  /** Puts the list beside what scrolls. */
  around: (scroller: ReactNode) => ReactNode;
  /** For what scrolls: there the lines are looked for. */
  scrollRef: { current: Scroller | null };
};
