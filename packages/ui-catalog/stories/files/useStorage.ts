import type { DroppedFile } from '@soroe/ui/preact';

import { useEffect, useRef, useState } from '#jsx';

import { AOI, FIRST, type Stored } from './data';

const today = (): string => new Date().toISOString().slice(0, 10);

/** How often a file that is sent says how far it is, in milliseconds. */
const TICK = 150;

/** What is on its way to the computer: one file, or some of them in one archive. */
export type Download = {
  name: string;
  /** From 0 to 1. */
  progress: number;
};

export type Storage = {
  files: readonly Stored[];
  /** Changes some of the files. Returns what brings back how they were. */
  change: (ids: readonly string[], what: Partial<Stored>) => () => void;
  /** Deletes for good. */
  remove: (ids: readonly string[]) => void;
  addFolder: (parent: string | null) => string;
  upload: (files: readonly DroppedFile[], parent: string | null) => void;
  /** The download that is under way. */
  downloading: Download | undefined;
  /** Starts one. `onDone` is called when all of it is there. */
  download: (name: string, onDone: () => void) => void;
  cancelDownload: () => void;
};

/** Stands where the requests of your app go: it keeps the files in the page and sends nothing. */
export function useStorage(first: readonly Stored[] = FIRST): Storage {
  const [files, setFiles] = useState(first);
  const [downloading, setDownloading] = useState<Download | undefined>(undefined);
  const downloadRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const lastRef = useRef(0);
  const timersRef = useRef(new Set<ReturnType<typeof setInterval>>());
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers) clearInterval(timer);
    };
  }, []);
  const add = (file: Pick<Stored, 'name' | 'parent'> & Partial<Stored>): string => {
    lastRef.current += 1;
    const id = `new-${String(lastRef.current)}`;
    const own = { id, owner: AOI.name, modified: today() };
    setFiles((all) => [...all, { ...own, ...file }]);
    return id;
  };
  const set = (id: string, what: Partial<Stored>): void =>
    setFiles((all) => all.map((file) => (file.id === id ? { ...file, ...what } : file)));
  /** Goes from 0 to 1, as the events of a real request do. */
  const run = (onStep: (progress: number) => void): ReturnType<typeof setInterval> => {
    let progress = 0;
    const timer = setInterval(() => {
      progress = Math.min(progress + 0.1, 1);
      if (progress === 1) stop(timer);
      onStep(progress);
    }, TICK);
    timersRef.current.add(timer);
    return timer;
  };
  const stop = (timer: ReturnType<typeof setInterval> | undefined): void => {
    if (timer === undefined) return;
    clearInterval(timer);
    timersRef.current.delete(timer);
  };
  return {
    files,
    change: (ids, what) => {
      const before = files.filter(({ id }) => ids.includes(id));
      for (const id of ids) set(id, what);
      return () => {
        for (const file of before) set(file.id, file);
      };
    },
    remove: (ids) => setFiles((all) => all.filter(({ id }) => !ids.includes(id))),
    addFolder: (parent) => add({ name: 'New folder', kind: 'folder', parent }),
    upload: (dropped, parent) => {
      for (const { file } of dropped) {
        const id = add({ name: file.name, size: file.size, parent, busy: true, progress: 0 });
        run((progress) => {
          set(id, progress === 1 ? { busy: false, progress: undefined } : { progress });
        });
      }
    },
    downloading,
    download: (name, onDone) => {
      stop(downloadRef.current);
      setDownloading({ name, progress: 0 });
      downloadRef.current = run((progress) => {
        setDownloading(progress === 1 ? undefined : { name, progress });
        if (progress === 1) onDone();
      });
    },
    cancelDownload: () => {
      stop(downloadRef.current);
      setDownloading(undefined);
    },
  };
}
