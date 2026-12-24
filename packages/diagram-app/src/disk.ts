/** Files on the reader's computer: chosen, read, and written back to where they came from. */
import { DRAWIO, OPENS, SAVES } from './format';
import { platform, type FileHandle } from './platform';

/** A file that can be written back, and when it was last changed as far as we know. */
export type Place = { readonly handle: FileHandle; readonly changed: number };
export type OpenedFile = {
  readonly name: string;
  readonly text: string;
  /** Missing where the browser only gives a copy. */
  readonly place: Place | undefined;
};

/** The reader closed the window without choosing. */
const gaveUp = (error: unknown): boolean =>
  error instanceof DOMException && error.name === 'AbortError';

async function chosen(ask: () => Promise<FileHandle | undefined>): Promise<FileHandle | undefined> {
  try {
    return await ask();
  } catch (error) {
    if (gaveUp(error)) return undefined;
    throw error;
  }
}

export async function readHandle(handle: FileHandle): Promise<OpenedFile> {
  const file = await handle.getFile();
  return {
    name: file.name,
    text: await file.text(),
    place: { handle, changed: file.lastModified },
  };
}

async function copyOf(file: File): Promise<OpenedFile> {
  return { name: file.name, text: await file.text(), place: undefined };
}

/** Where there is no window that gives the file itself, a field gives a copy of it. */
function pickCopy(): Promise<OpenedFile | undefined> {
  const { promise, resolve } = Promise.withResolvers<OpenedFile | undefined>();
  const field = document.createElement('input');
  field.type = 'file';
  field.accept = Object.values(OPENS).flat().join(',');
  field.addEventListener('cancel', () => resolve(undefined));
  field.addEventListener('change', () => {
    const [file] = field.files ?? [];
    resolve(file === undefined ? undefined : copyOf(file));
  });
  field.click();
  return promise;
}

export async function pickFile(description: string): Promise<OpenedFile | undefined> {
  const { showOpenFilePicker } = platform();
  if (showOpenFilePicker === undefined) return pickCopy();
  const handle = await chosen(async () => {
    const [first] = await showOpenFilePicker({ types: [{ description, accept: OPENS }] });
    return first;
  });
  return handle === undefined ? undefined : readHandle(handle);
}

/** Asks where to save. `none` when the browser cannot: the file is then a download. */
export async function pickPlace(
  name: string,
  description: string,
): Promise<FileHandle | 'none' | undefined> {
  const { showSaveFilePicker } = platform();
  if (showSaveFilePicker === undefined) return 'none';
  const types = [{ description, accept: SAVES }];
  const place = await chosen(() => showSaveFilePicker({ suggestedName: name, types }));
  return place;
}

/** Another program, or another window of this app, has written the file since we read it. */
export async function changedElsewhere({ handle, changed }: Place): Promise<boolean> {
  try {
    const now = await handle.getFile();
    return now.lastModified !== changed;
  } catch {
    // Moved or deleted: there is nothing left to lose, and writing says whether it still can
    return false;
  }
}

export async function writeHandle(handle: FileHandle, text: string): Promise<Place> {
  const allowed = (await handle.requestPermission?.({ mode: 'readwrite' })) ?? 'granted';
  if (allowed !== 'granted') throw new DOMException('not allowed to write', 'NotAllowedError');
  // The browser writes beside the file and takes its place on `close`: a half-written file is never left
  const file = await handle.createWritable();
  await file.write(text);
  await file.close();
  const written = await handle.getFile();
  return { handle, changed: written.lastModified };
}

export function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: DRAWIO }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Safari wants a moment before the address goes
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}
