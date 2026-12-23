/** Reads what was dropped from the computer, with what is in its folders. */

export type DroppedFile = {
  file: File;
  /** Where it was in the folder that was dropped: `Photos/2026/sea.jpg`. Else its name. */
  path: string;
};

const fileOf = (entry: FileSystemFileEntry): Promise<File> =>
  new Promise((resolve, reject) => {
    entry.file(resolve, reject);
  });

async function inFolder(folder: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> {
  const reader = folder.createReader();
  const all: FileSystemEntry[] = [];
  // It hands over 100 at a time, and none when it is through
  for (;;) {
    // oxlint-disable-next-line no-await-in-loop -- the next part can be asked for only after this one
    const part = await new Promise<FileSystemEntry[]>((resolve, reject) => {
      reader.readEntries(resolve, reject);
    });
    if (part.length === 0) return all;
    all.push(...part);
  }
}

const isFile = (entry: FileSystemEntry): entry is FileSystemFileEntry => entry.isFile;
const isFolder = (entry: FileSystemEntry): entry is FileSystemDirectoryEntry => entry.isDirectory;

async function filesIn(entry: FileSystemEntry): Promise<DroppedFile[]> {
  if (isFile(entry))
    return [{ file: await fileOf(entry), path: entry.fullPath.replace(/^\//u, '') }];
  if (!isFolder(entry)) return [];
  const inside = await inFolder(entry);
  const files = await Promise.all(inside.map((one) => filesIn(one)));
  return files.flat();
}

/**
 * The files of a drop, those in dropped folders too. Call it in the event itself: the browser takes
 * the list away right after. What cannot be read, such as a file that is gone, is left out.
 */
export async function droppedFiles(data: DataTransfer | null): Promise<DroppedFile[]> {
  const found = [...(data?.items ?? [])]
    .filter(({ kind }) => kind === 'file')
    .map((item) => ({ entry: item.webkitGetAsEntry(), file: item.getAsFile() }));
  const plain = found.length === 0 ? [...(data?.files ?? [])] : [];
  const read = await Promise.all(
    found.map(async ({ entry, file }) => {
      // A file that is not from the disk, such as a picture from another page, has no entry
      if (entry === null) return file === null ? [] : [{ file, path: file.name }];
      try {
        return await filesIn(entry);
      } catch {
        return [];
      }
    }),
  );
  return [...read.flat(), ...plain.map((file) => ({ file, path: file.name }))];
}
