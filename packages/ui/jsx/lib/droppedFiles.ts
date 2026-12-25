/** Reads what was dropped from the computer, with what is in its folders. */

export type DroppedFile = {
  file: File;
  /** Where it was in the folder that was dropped: `Photos/2026/sea.jpg`. Else its name. */
  path: string;
};

/** None when it cannot be read, so that one such file does not take the others with it. */
const fileOf = (entry: FileSystemFileEntry): Promise<File | undefined> =>
  new Promise((resolve) => {
    entry.file(resolve, () => resolve(undefined));
  });

/** What is in a folder. When it stops being readable on the way, what it gave until then. */
async function inFolder(folder: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> {
  const reader = folder.createReader();
  const all: FileSystemEntry[] = [];
  // It hands over 100 at a time, and none when it is through
  // oxlint-disable-next-line no-restricted-syntax -- the next part can be asked for only after this one
  for (;;) {
    // oxlint-disable-next-line no-await-in-loop -- as above
    const part = await new Promise<FileSystemEntry[]>((resolve) => {
      reader.readEntries(resolve, () => resolve([]));
    });
    if (part.length === 0) return all;
    all.push(...part);
  }
}

const isFile = (entry: FileSystemEntry): entry is FileSystemFileEntry => entry.isFile;
const isFolder = (entry: FileSystemEntry): entry is FileSystemDirectoryEntry => entry.isDirectory;

async function filesIn(entry: FileSystemEntry): Promise<DroppedFile[]> {
  if (isFile(entry)) {
    const file = await fileOf(entry);
    return file === undefined ? [] : [{ file, path: entry.fullPath.replace(/^\//u, '') }];
  }
  if (!isFolder(entry)) return [];
  const inside = await inFolder(entry);
  const files = await Promise.all(inside.map((one) => filesIn(one)));
  return files.flat();
}

/**
 * The files of a drop, those in dropped folders too. Call it in the event itself: the browser takes
 * the list away right after. What cannot be read in a dropped folder is left out.
 */
export async function droppedFiles(data: DataTransfer | null): Promise<DroppedFile[]> {
  const found = [...(data?.items ?? [])]
    .filter(({ kind }) => kind === 'file')
    .map((item) => ({ entry: item.webkitGetAsEntry(), file: item.getAsFile() }));
  const plain = found.length === 0 ? [...(data?.files ?? [])] : [];
  const read = await Promise.all(
    found.map(async ({ entry, file }) => {
      if (entry !== null && isFolder(entry)) {
        const files = await filesIn(entry);
        return files;
      }
      // Not by its entry: a picture from another page has none, or one that Safari cannot read
      return file === null ? [] : [{ file, path: file.name }];
    }),
  );
  return [...read.flat(), ...plain.map((file) => ({ file, path: file.name }))];
}
