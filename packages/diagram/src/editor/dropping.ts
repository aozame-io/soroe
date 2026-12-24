/** Files that are let go over the drawing. */
type Spot = { readonly clientX: number; readonly clientY: number };
export type DropOptions = {
  /** Files are over that place, or with `undefined` no more. `false` when they cannot be let go there. */
  over: (at: Spot | undefined) => boolean;
  drop: (files: readonly File[], at: Spot) => void;
  signal: AbortSignal;
};

export function holdFiles(host: HTMLElement, { over, drop, signal }: DropOptions): void {
  const hold = (event: DragEvent): void => {
    if (event.dataTransfer?.types.includes('Files') !== true || !over(event)) return;
    // Else the browser would leave the page and open the file
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };
  host.addEventListener('dragenter', hold, { signal });
  host.addEventListener('dragover', hold, { signal });
  host.addEventListener(
    'dragleave',
    () => {
      over(undefined);
    },
    { signal },
  );
  host.addEventListener(
    'drop',
    (event) => {
      const files = [...(event.dataTransfer?.files ?? [])];
      if (files.length === 0 || !over(event)) return;
      event.preventDefault();
      over(undefined);
      drop(files, event);
    },
    { signal },
  );
}
