/** Keeps the comments of a story, as an app would with its server. */
import type { CommentEntry, CommentPlace, Comments, CommentThread } from '@soroe/ui/preact';

import { useState } from '#jsx';

/** The person at the screen, and those they can mention. */
const ME = 'Aoi Tanaka';
const PEOPLE = [
  { name: 'Ada Lovelace', detail: 'Development' },
  { name: 'Grace Hopper', detail: 'Design' },
];

/** The time of the stories stands still, so that their pictures stay the same. */
const NOW = '2026-12-24T09:00:00Z';

let made = 0;
const entryOf = (text: string): CommentEntry => {
  made += 1;
  return { id: `new-${made}`, name: ME, mine: true, date: NOW, text };
};

/** The threads in memory, and what changes them. */
export function useKept<Place extends CommentPlace>(
  first: readonly CommentThread<Place>[],
): Comments<Place> {
  const [threads, setThreads] = useState(first);
  const change = (id: string, next: Partial<CommentThread<Place>>): void =>
    setThreads((all) => all.map((one) => (one.id === id ? { ...one, ...next } : one)));
  return {
    threads,
    people: PEOPLE,
    onAdd: (text, place) => {
      const entry = entryOf(text);
      setThreads((all) => [...all, { id: `thread-${entry.id}`, place, entries: [entry] }]);
    },
    onReply: (text, { id, entries }) => change(id, { entries: [...entries, entryOf(text)] }),
    onResolve: ({ id }, resolved) => change(id, { resolved }),
    onEdit: (text, { id }, thread) =>
      change(thread.id, {
        entries: thread.entries.map((one) =>
          one.id === id ? { ...one, text, edited: true } : one,
        ),
      }),
    onDelete: ({ id }, thread) => {
      // The first text is what the replies are about: the thread goes with it
      if (thread.entries[0]?.id === id)
        setThreads((all) => all.filter((one) => one.id !== thread.id));
      else change(thread.id, { entries: thread.entries.filter((one) => one.id !== id) });
    },
  };
}
