/** Downloads as state: for `DownloadList` and `DownloadStatus`, or for an app that draws its own. */
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { useLocale, useWords } from './context';
import type { Download } from './downloadList';
import { formatBytes } from './files';
import { readFile, saveFile, type ReadProgress } from './readFile';

/** Where a file comes from: its address, or what fetches it. Pass the `signal` on, or it cannot be stopped. */
export type DownloadSource = string | URL | ((signal: AbortSignal) => Promise<Response>);

export type DownloadsOptions = {
  /** What to do with a file that arrived. Left out, the browser saves it. */
  onArrive?: (file: Blob, name: string) => void;
  /** Why a file did not arrive, for the user. It is given the `Response` when the server refused. */
  describeError?: (reason: unknown) => ReactNode;
};

export type DownloadsState = {
  /** For `items` of `DownloadList`. */
  items: readonly Download[];
  /** Starts one. The name is what it is saved as. */
  start: (source: DownloadSource, name: string) => void;
  /** Stops one and takes it away. */
  cancel: (item: { id: string }) => void;
  /** Starts one again that did not arrive. */
  retry: (item: { id: string }) => void;
  /** Takes one away that is over. */
  remove: (item: { id: string }) => void;
};

type Job = { source: DownloadSource; name: string; stop: AbortController };

/**
 * Fetches files and keeps how far each is. A file is held in memory until it is there, so for one of
 * several hundred megabytes give the user a link instead: the browser has its own bar for it. Use it
 * high up in the app: downloads stop when the component that uses it goes away.
 */
export function useDownloads(options: DownloadsOptions = {}): DownloadsState {
  const [items, setItems] = useState<readonly Download[]>([]);
  const jobsRef = useRef<Map<string, Job>>(new Map());
  const countRef = useRef(0);
  const locale = useLocale(undefined);
  const { downloadFailed } = useWords();
  const nowRef = useRef({ options, locale, downloadFailed });
  useEffect(() => {
    nowRef.current = { options, locale, downloadFailed };
  });
  useEffect(() => {
    const jobs = jobsRef.current;
    return () => {
      jobs.forEach(({ stop }) => {
        stop.abort();
      });
      jobs.clear();
    };
  }, []);

  const put = (item: Download): void =>
    setItems((all) =>
      all.some(({ id }) => id === item.id)
        ? all.map((one) => (one.id === item.id ? item : one))
        : [...all, item],
    );

  const run = async (id: string, source: DownloadSource, name: string): Promise<void> => {
    const stop = new AbortController();
    const { signal } = stop;
    jobsRef.current.set(id, { source, name, stop });
    put({ id, name, busy: true });
    const tell = ({ received, total }: ReadProgress): void => {
      if (signal.aborted) return;
      const detail = formatBytes(total ?? received, nowRef.current.locale);
      const progress = total === undefined ? {} : { progress: received / total };
      put({ id, name, busy: true, detail, ...progress });
    };
    try {
      const response = await (typeof source === 'function'
        ? source(signal)
        : fetch(source, { signal }));
      // oxlint-disable-next-line typescript/only-throw-error -- `describeError` reads its status
      if (!response.ok) throw response;
      const file = await readFile(response, tell);
      if (signal.aborted) return;
      (nowRef.current.options.onArrive ?? saveFile)(file, name);
      put({ id, name, detail: formatBytes(file.size, nowRef.current.locale), done: true });
    } catch (error) {
      if (signal.aborted) return;
      const { options: now, downloadFailed: failed } = nowRef.current;
      put({ id, name, error: now.describeError?.(error) ?? failed });
    }
  };

  const remove = ({ id }: { id: string }): void => {
    jobsRef.current.get(id)?.stop.abort();
    jobsRef.current.delete(id);
    setItems((all) => all.filter((item) => item.id !== id));
  };
  return {
    items,
    start: (source, name) => {
      countRef.current += 1;
      void run(String(countRef.current), source, name);
    },
    cancel: remove,
    retry: ({ id }) => {
      const job = jobsRef.current.get(id);
      if (job !== undefined) void run(id, job.source, job.name);
    },
    remove,
  };
}
