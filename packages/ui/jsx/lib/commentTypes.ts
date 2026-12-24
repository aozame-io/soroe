/** What comments on a file are made of. The app keeps them; `./commentArea.tsx` draws them. */
import type { MentionPerson } from './chatMentions';
import type { LoadProps } from './loadState';
import type { Quote } from './quotes';

/** One text in a thread: the comment itself, or a reply to it. */
export type CommentEntry = {
  id: string;
  /** Who wrote it. */
  name: string;
  /** Their picture. */
  src?: string;
  /** When: a `Date`, a time in milliseconds, or text that `Date` reads (ISO 8601). */
  date?: Date | number | string;
  /** Plain text. Addresses in it become links, and the `people` mentioned with `@` stand out. */
  text: string;
  /** It was changed after it was sent. */
  edited?: boolean;
  /** Written by the person at the screen, who can change and delete it. */
  mine?: boolean;
};

/**
 * Where in a file a comment is: plain data, to be saved as JSON. Each viewer has its own, such as a page or
 * a line. The words that were commented on are kept with it, so that they are found again in a newer file.
 */
export type CommentPlace = { quote?: Quote };

export type CommentThread<Place extends CommentPlace = CommentPlace> = {
  id: string;
  place: Place;
  /** The comment, and the replies to it in order. */
  entries: readonly CommentEntry[];
  /** Dealt with: it leaves the file and is kept under `Resolved`. */
  resolved?: boolean;
};

/**
 * The comments on a file, for the `comments` of a viewer. What is left out cannot be done: with `threads`
 * alone they can only be read. Each function may return a promise: until it is over the buttons wait, and if it
 * is rejected the viewer says so and keeps what was written.
 */
export type Comments<Place extends CommentPlace = CommentPlace> = LoadProps & {
  threads: readonly CommentThread<Place>[];
  /** Somebody commented on a place. Save it and add a thread. */
  onAdd?: (text: string, place: Place) => unknown;
  onReply?: (text: string, thread: CommentThread<Place>) => unknown;
  /** A thread was dealt with, or with `false` opened again. */
  onResolve?: (thread: CommentThread<Place>, resolved: boolean) => unknown;
  /** The person changed a text of their own. */
  onEdit?: (text: string, entry: CommentEntry, thread: CommentThread<Place>) => unknown;
  /** The person deleted a text of their own. Without its first text, a thread is best deleted whole. */
  onDelete?: (entry: CommentEntry, thread: CommentThread<Place>) => unknown;
  /** Who can be mentioned with `@`, those who wrote last first. */
  people?: readonly MentionPerson[];
};
