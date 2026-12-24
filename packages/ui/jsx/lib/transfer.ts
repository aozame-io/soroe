/** What `UploadList`, `DownloadList` and `DownloadStatus` share: a file on its way, and its end. */
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

/** A file: only chosen, on its way (`busy`), arrived (`done`), or not arrived (`error`). */
export type Transfer = {
  id: string;
  /** The name of the file. */
  name: string;
  /** More about it, such as the size. */
  detail?: ReactNode;
  /** A small picture of it. Without one, the sign of a file shows. */
  src?: string;
  /** It is on its way. */
  busy?: boolean;
  /** How much of it has arrived, from 0 to 1. Left out, a ring turns in place of the bar. */
  progress?: number;
  /** It has arrived: a check says so. Left out, nothing is said of a file that has not started. */
  done?: boolean;
  /** Why it did not arrive, for the user: `The connection was lost.` */
  error?: ReactNode;
};

/** What is said of a file. The words of the two ways differ. */
export type TransferWords = {
  going: (name: string) => string;
  arrived: (name: string) => string;
  /** What stands in the row of one that arrived. */
  done: string;
  stop: (name: string) => string;
};

export type TransferCalls<T extends Transfer> = {
  onCancel: ((item: T) => void) | undefined;
  onRetry: ((item: T) => void) | undefined;
  onRemove: ((item: T) => void) | undefined;
};

/** The files that came to their end since the last time: they are said once, all together. */
export function useEnded<T extends Transfer>(items: readonly T[]): readonly T[] {
  const wereBusyRef = useRef<ReadonlySet<string>>(new Set());
  const [ended, setEnded] = useState<readonly string[]>([]);
  useEffect(() => {
    const wereBusy = wereBusyRef.current;
    wereBusyRef.current = new Set(items.filter(({ busy }) => busy === true).map(({ id }) => id));
    const now = items.filter(({ id, busy }) => busy !== true && wereBusy.has(id));
    if (now.length > 0) setEnded(now.map(({ id }) => id));
  }, [items]);
  return items.filter(({ id, busy }) => busy !== true && ended.includes(id));
}
