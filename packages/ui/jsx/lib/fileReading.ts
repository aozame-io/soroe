/** Finding the viewer for a file, and reading what is in it. */
import type { ReactNode } from '#jsx';

import { endingAt, type FileItem } from './files';
import { readFile, type ReadProgress } from './readFile';
import type { DownloadSource } from './useDownloads';

/** Where the content of a file comes from: as for `useDownloads`, or the file itself. */
export type FileSource = DownloadSource | Blob;

type ViewerOf<Read extends string, Content> = {
  /**
   * What it opens, in small letters: ends of names without the dot (`csv`), and whole names
   * (`dockerfile`, `.gitignore`).
   */
  endings: readonly string[];
  /** What `view` is given: `text`, or `bytes`. */
  read: Read;
  /**
   * Draws the file. It has a box with a height: fill it (`height: 100%`) and scroll inside. What cannot
   * be read, it says itself, with a `LoadError`.
   */
  view: (content: Content, file: FileItem) => ReactNode;
  /** A larger file is not opened. 10 MB when left out. */
  maxBytes?: number;
};

/** What shows one sort of file. A package with a viewer exports one, and an app lists them. */
export type FileViewer = ViewerOf<'text', string> | ViewerOf<'bytes', Uint8Array<ArrayBuffer>>;

export const MAX_BYTES = 10_000_000;

/** The first viewer that opens a file of this name. */
export function viewerFor(
  name: string,
  viewers: readonly FileViewer[] | undefined,
): FileViewer | undefined {
  const whole = name.toLowerCase();
  const ending = whole.slice(endingAt(whole) + 1);
  return viewers?.find(({ endings }) => endings.includes(ending) || endings.includes(whole));
}

/** Thrown for a file with more bytes than its viewer takes. */
export class TooLargeError extends Error {
  override name = 'TooLargeError';
}

/** All bytes of a file. It stops as soon as there are more than `maxBytes`. */
export async function bytesOf(
  source: FileSource,
  maxBytes: number,
  signal: AbortSignal,
  onProgress: (progress: ReadProgress) => void,
): Promise<Uint8Array<ArrayBuffer>> {
  const tooLarge = new AbortController();
  const either = AbortSignal.any([signal, tooLarge.signal]);
  const load = async (): Promise<Blob> => {
    if (source instanceof Blob) return source;
    const response = await (typeof source === 'function'
      ? source(either)
      : fetch(source, { signal: either }));
    if (!response.ok) throw new Error(`The server answered ${String(response.status)}`);
    return readFile(response, (progress) => {
      if ((progress.total ?? progress.received) > maxBytes) tooLarge.abort();
      else if (!either.aborted) onProgress(progress);
    });
  };
  try {
    const file = await load();
    if (tooLarge.signal.aborted || file.size > maxBytes) throw new TooLargeError();
    return new Uint8Array(await file.arrayBuffer());
  } catch (error) {
    throw tooLarge.signal.aborted ? new TooLargeError() : error;
  }
}

/** What a text that is not UTF-8 is most likely written in, by the language of the user. */
const OLDER: Readonly<Record<string, string>> = {
  ja: 'shift_jis',
  ko: 'euc-kr',
  zh: 'gb18030',
  ru: 'windows-1251',
};

/**
 * The text in the bytes of a file. UTF-8, and UTF-16 when it is marked, are told from the bytes. Else
 * it is taken for the older encoding of the language, as a CSV from Excel in Japanese has.
 */
export function decodeText(bytes: Uint8Array<ArrayBuffer>, locale = 'en'): string {
  const [first, second] = bytes;
  if (first === 0xff && second === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (first === 0xfe && second === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    const language = locale.toLowerCase().split(/[-_]/u)[0] ?? '';
    const isTraditional = /^zh[-_](?:hant|tw|hk|mo)/iu.test(locale);
    const older = isTraditional ? 'big5' : (OLDER[language] ?? 'windows-1252');
    return new TextDecoder(older).decode(bytes);
  }
}
