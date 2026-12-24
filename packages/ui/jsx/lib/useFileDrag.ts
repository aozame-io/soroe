/** Moves files into folders with the pointer, and takes files from outside. For FileBrowser. */
import { useEffect, useRef, useState } from '#jsx';

import { edgeScroll } from '../../drag/edges';
import { droppedFiles, type DroppedFile } from './droppedFiles';
import { kindOf, type FileItem } from './files';
import { followDrag } from './reorder';

/** `over` for the whole list, in place of the id of a folder in it. No id is empty. */
export const WHOLE = '';

/** What is used of the events, which each framework types in its own way. */
export type PressEvent = {
  button: number;
  clientX: number;
  clientY: number;
  pointerType: string;
  target: EventTarget | null;
};
export type DropEvent = {
  preventDefault: () => void;
  target: EventTarget | null;
  currentTarget: unknown;
  relatedTarget: EventTarget | null;
  dataTransfer: DataTransfer | null;
};

type Options<T extends FileItem> = {
  items: readonly T[];
  /** What a drag that starts on a file takes along. */
  takenWith: (item: T) => readonly T[];
  onMove: ((items: T[], folder: T) => void) | undefined;
  onFiles: ((files: DroppedFile[], folder: T | undefined) => void) | undefined;
};

const idAt = (el: Element | null): string | undefined =>
  el?.closest<HTMLElement>('[data-file]')?.dataset['file'];

export function useFileDrag<T extends FileItem>({ items, takenWith, onMove, onFiles }: Options<T>) {
  const [dragged, setDragged] = useState<readonly T[]>([]);
  const [over, setOver] = useState<string | undefined>(undefined);
  const signRef = useRef<HTMLSpanElement>(null);
  const pointRef = useRef({ x: 0, y: 0 });
  /** The browser also clicks a file that is let go over itself. */
  const isDraggedRef = useRef(false);
  const stopRef = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stopRef.current?.(), []);

  const placeSign = (): void => {
    const { x, y } = pointRef.current;
    if (signRef.current === null) return;
    // Beside the pointer, so that it hides nothing below it
    signRef.current.style.left = `${String(x + 12)}px`;
    signRef.current.style.top = `${String(y + 12)}px`;
  };
  // The first move draws the sign, and only then can it be placed
  useEffect(placeSign, [dragged]);

  const folderOf = (id: string | undefined, taken: readonly T[]): T | undefined =>
    items.find(
      (item) =>
        item.id === id &&
        kindOf(item) === 'folder' &&
        item.busy !== true &&
        !taken.some((one) => one.id === id),
    );
  const start = (e: PressEvent, item: T): void => {
    isDraggedRef.current = false;
    // A finger scrolls: for it, moving is an action in the menu
    if (onMove === undefined || e.button !== 0 || e.pointerType === 'touch') return;
    const taken = takenWith(item).filter(({ busy }) => busy !== true);
    if (taken.length === 0) return;
    const under = (x: number, y: number): T | undefined =>
      folderOf(idAt(document.elementFromPoint(x, y)), taken);
    // Near an edge the list scrolls: the folder may be further down
    const update = (): void => {
      const { x, y } = pointRef.current;
      setOver(under(x, y)?.id);
      scroll.at({ x, y }, document.elementFromPoint(x, y));
    };
    const scroll = edgeScroll(update);
    stopRef.current = followDrag(
      e.clientY,
      {
        move: (y, x) => {
          pointRef.current = { x, y };
          if (!isDraggedRef.current) setDragged(taken);
          isDraggedRef.current = true;
          placeSign();
          update();
        },
        drop: (y, x) => {
          const folder = under(x, y);
          if (folder !== undefined) onMove([...taken], folder);
        },
        stop: () => {
          stopRef.current = undefined;
          scroll.stop();
          setDragged([]);
          setOver(undefined);
          // The click of this press comes right after; a later one is a press of its own
          setTimeout(() => {
            isDraggedRef.current = false;
          });
        },
      },
      e.clientX,
    );
  };

  const isFromOutside = (e: DropEvent): boolean =>
    onFiles !== undefined && e.dataTransfer?.types.includes('Files') === true;
  const landing = (e: DropEvent): T | undefined =>
    folderOf(e.target instanceof Element ? idAt(e.target) : undefined, []);
  const take = async (data: DataTransfer | null, folder: T | undefined): Promise<void> => {
    const files = await droppedFiles(data);
    if (files.length > 0) onFiles?.(files, folder);
  };
  return {
    dragged,
    over,
    signRef,
    start,
    /** Whether the click that comes now only ends a drag. */
    isEnding: (): boolean => isDraggedRef.current,
    outside: {
      onDragOver: (e: DropEvent): void => {
        if (!isFromOutside(e)) return;
        e.preventDefault(); // else the browser does not let it be dropped
        setOver(landing(e)?.id ?? WHOLE);
      },
      onDragLeave: (e: DropEvent): void => {
        const isInside =
          e.currentTarget instanceof Node &&
          e.relatedTarget instanceof Node &&
          e.currentTarget.contains(e.relatedTarget);
        if (!isInside) setOver(undefined);
      },
      onDrop: (e: DropEvent): void => {
        if (!isFromOutside(e)) return;
        e.preventDefault(); // else the browser leaves the page to open the file
        setOver(undefined);
        const folder = landing(e);
        void take(e.dataTransfer, folder);
      },
    },
  };
}
