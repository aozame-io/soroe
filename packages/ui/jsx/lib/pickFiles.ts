/** A file that is dropped on a part or pasted into it, where a button of the part chooses one too. */

/** What is used of the events, which each framework types in its own way. */
export type StopEvent = { preventDefault: () => void };
type DropEvent = StopEvent & {
  currentTarget: unknown;
  relatedTarget: EventTarget | null;
  dataTransfer: DataTransfer | null;
};
type PasteEvent = StopEvent & { clipboardData: DataTransfer | null };

export type Picking = {
  /** Gets the first file. */
  take: (file: File) => void;
  /** Nothing can be dropped now. */
  isOff: () => boolean;
  /** A file is held over the part, or no longer. */
  setIsOver: (isOver: boolean) => void;
};

const hasFiles = (e: DropEvent): boolean => e.dataTransfer?.types.includes('Files') === true;

/** The listeners for the element that files are dropped on and pasted into. */
export function pickFiles({ take, isOff, setIsOver }: Picking) {
  return {
    onDragOver: (e: DropEvent): void => {
      if (isOff() || !hasFiles(e)) return;
      e.preventDefault(); // else the browser does not let it be dropped
      setIsOver(true);
    },
    onDragLeave: (e: DropEvent): void => {
      const isInside =
        e.currentTarget instanceof Node &&
        e.relatedTarget instanceof Node &&
        e.currentTarget.contains(e.relatedTarget);
      if (!isInside) setIsOver(false);
    },
    onDrop: (e: DropEvent): void => {
      if (!hasFiles(e)) return;
      e.preventDefault(); // else the browser leaves the page to open the file
      setIsOver(false);
      const [file] = e.dataTransfer?.files ?? [];
      if (file !== undefined && !isOff()) take(file);
    },
    onPaste: (e: PasteEvent): void => {
      const [file] = e.clipboardData?.files ?? [];
      if (file === undefined || isOff()) return;
      // Not also into a field that has the focus
      e.preventDefault();
      take(file);
    },
  };
}
