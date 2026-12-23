/**
 * What docgen looked at outside its own arguments while it read a package component: every file it
 * read or looked for, and every import it resolved. A result kept on disk (packageCache.ts) is used
 * again only when all of these give the same answer as then, so it cannot be out of date.
 *
 * Results kept in memory hand on what was seen when they were made (`observing` and `seenAgain`):
 * the second component that needs a type depends on the same files as the first one that read it.
 */

/** `text`: a file's text; `types`: a package import's declaration file; `alias`: a path alias. */
export type SeenKind = 'text' | 'types' | 'alias';

/**
 * What one run saw. `own`: `kind`, a NUL and what was asked → the answer (a path, null for "not
 * there"). `files`: the files it read or looked for. `parts`: what the earlier runs saw whose results it used; they are pointed
 * to, not copied, since a type deep in a package is used by hundreds of components.
 */
export type Seen = { own: Map<string, string | null>; files: Set<FileRead>; parts: Set<Seen> };

/**
 * A file as it was read (no text: it is not there). The reads themselves are noted (`files`) and
 * turned into answers only when they are written down: a barrel file is read once per component.
 */
export type FileRead = { path: string; text: string | undefined };

export const seenKey = (kind: SeenKind, asked: string): string => `${kind}\0${asked}`;

/** The runs that are being watched now, the outermost first. */
const watching: Seen[] = [];

/** Notes an answer for the run that is being watched (the runs around it point to it). */
export function observe(kind: SeenKind, asked: string, answer: string | null): void {
  watching.at(-1)?.own.set(seenKey(kind, asked), answer);
}

/** Notes a file that was read or looked for. */
export function observeFile(read: FileRead): void {
  watching.at(-1)?.files.add(read);
}

/** Notes again what an earlier run saw, when its result is used instead of running it. */
export function seenAgain(earlier: Seen | undefined): void {
  if (earlier !== undefined) watching.at(-1)?.parts.add(earlier);
}

/** Runs `run` and returns what it saw with its result. */
export function observing<T>(run: () => T): { value: T; seen: Seen } {
  const seen: Seen = { own: new Map(), files: new Set(), parts: new Set() };
  watching.at(-1)?.parts.add(seen);
  watching.push(seen);
  try {
    return { value: run(), seen };
  } finally {
    watching.pop();
  }
}

/** A text as an answer: its SHA-256, so that two texts never answer the same. */
export const textAnswer = (text: string | undefined): string | null =>
  text === undefined ? null : new Bun.CryptoHasher('sha256').update(text).digest('base64');
