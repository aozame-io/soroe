import { useDownloads, type DownloadsState, type DroppedFile } from '@soroe/ui/preact';

import { useEffect, useRef, useState } from '#jsx';

import { AOI, FIRST, type Stored } from './data';

const today = (): string => new Date().toISOString().slice(0, 10);

/** How often a file that is sent says how far it is, in milliseconds. */
const TICK = 150;

export type Storage = {
  files: readonly Stored[];
  /** Changes some of the files. Returns what brings back how they were. */
  change: (ids: readonly string[], what: Partial<Stored>) => () => void;
  /** Deletes for good. */
  remove: (ids: readonly string[]) => void;
  addFolder: (parent: string | null) => string;
  upload: (files: readonly DroppedFile[], parent: string | null) => void;
  /** The downloads, and what starts and stops them. */
  downloads: DownloadsState;
};

/** Stands where the requests of your app go: it keeps the files in the page and sends nothing. */
export function useStorage(first: readonly Stored[] = FIRST): Storage {
  const [files, setFiles] = useState(first);
  // Nothing is saved from here. Leave `onArrive` out, and the browser saves what arrived
  const downloads = useDownloads({ onArrive: () => undefined });
  const lastRef = useRef(0);
  const timersRef = useRef(new Set<ReturnType<typeof setInterval>>());
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => {
        clearInterval(timer);
      });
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
  const run = (onStep: (progress: number) => void): void => {
    let progress = 0;
    const timer = setInterval(() => {
      progress = Math.min(progress + 0.1, 1);
      if (progress === 1) {
        clearInterval(timer);
        timersRef.current.delete(timer);
      }
      onStep(progress);
    }, TICK);
    timersRef.current.add(timer);
  };
  return {
    files,
    change: (ids, what) => {
      const before = files.filter(({ id }) => ids.includes(id));
      ids.forEach((id) => {
        set(id, what);
      });
      return () => {
        before.forEach((file) => {
          set(file.id, file);
        });
      };
    },
    remove: (ids) => setFiles((all) => all.filter(({ id }) => !ids.includes(id))),
    addFolder: (parent) => add({ name: 'New folder', kind: 'folder', parent }),
    upload: (dropped, parent) => {
      dropped.forEach(({ file }) => {
        const id = add({ name: file.name, size: file.size, parent, busy: true, progress: 0 });
        run((progress) => {
          set(id, progress === 1 ? { busy: false, progress: undefined } : { progress });
        });
      });
    },
    downloads,
  };
}
