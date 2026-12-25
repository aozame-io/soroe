/** Fetching a file while telling how far it is, and handing it to the browser to save. */

export type ReadProgress = {
  /** How many bytes have come. */
  received: number;
  /** How many there are. `undefined` when the server does not say, or packs them on the way (gzip). */
  total: number | undefined;
};

/** Often enough for a bar to move, and seldom enough not to draw the page for every piece. */
const TELL_MS = 100;

function sizeOf({ headers }: Response): number | undefined {
  // The size of a packed answer is not that of the bytes that come out of it
  if ((headers.get('content-encoding') ?? 'identity') !== 'identity') return undefined;
  const size = Number(headers.get('content-length') ?? 0);
  return Number.isSafeInteger(size) && size > 0 ? size : undefined;
}

/** Reads the whole answer of a `fetch`, and tells how much of it has come. */
export async function readFile(
  response: Response,
  onProgress?: (progress: ReadProgress) => void,
): Promise<Blob> {
  const type = response.headers.get('content-type') ?? '';
  if (response.body === null) return new Blob([], { type });
  const size = sizeOf(response);
  const pieces: Uint8Array<ArrayBuffer>[] = [];
  let received = 0;
  let later: ReturnType<typeof setTimeout> | undefined;
  const tell = (): void => {
    clearTimeout(later);
    later = undefined;
    // More than was said: the size was that of a packed answer, from a server that hides it
    const total = size !== undefined && received <= size ? size : undefined;
    onProgress?.({ received, total });
  };
  tell();
  const reader = response.body.getReader();
  try {
    // oxlint-disable-next-line no-restricted-syntax -- each piece comes after the one before
    for (;;) {
      // oxlint-disable-next-line eslint/no-await-in-loop -- each piece comes after the one before
      const { done, value } = await reader.read();
      if (done) break;
      pieces.push(value);
      received += value.byteLength;
      // A timer, so that the last piece before a pause is told too
      later ??= setTimeout(tell, TELL_MS);
    }
  } finally {
    clearTimeout(later);
  }
  tell();
  return new Blob(pieces, { type });
}

/** Hands a file to the browser, which puts it where its downloads go. */
export function saveFile(file: Blob, name: string): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // The browser reads it after this turn: the address has to live until then
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
