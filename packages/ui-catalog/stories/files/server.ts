/** Stands in for the server that has the files: it sends as many bytes as a file has, and they are all 0. */
import type { DownloadSource } from '@soroe/ui/preact';

import type { Stored } from './data';

const PIECES = 10;
/** How long each piece takes, in milliseconds. */
const PIECE_MS = 150;

/** One file, or several in one archive. In your app, their address: `/files/report`. */
export function sourceOf(files: readonly Stored[]): DownloadSource {
  const total = files.reduce((sum, { size = 0 }) => sum + size, 0);
  const piece = new Uint8Array(Math.ceil(total / PIECES));
  return (signal) => {
    let sent = 0;
    const body = new ReadableStream<Uint8Array<ArrayBuffer>>({
      async pull(controller) {
        await new Promise((resolve) => {
          setTimeout(resolve, PIECE_MS);
        });
        if (signal.aborted) {
          controller.error(signal.reason);
          return;
        }
        controller.enqueue(piece);
        sent += 1;
        if (sent === PIECES) controller.close();
      },
    });
    const size = String(piece.byteLength * PIECES);
    return Promise.resolve(new Response(body, { headers: { 'content-length': size } }));
  };
}
