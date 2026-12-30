/** ビルドしたカタログを、空いているポートで配る。 */
import { join } from 'node:path';

export function serveFolder(dir: string): Bun.Server<undefined> {
  return Bun.serve({
    port: 0,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      const file = Bun.file(join(dir, pathname.endsWith('/') ? `${pathname}index.html` : pathname));
      return (await file.exists()) ? new Response(file) : new Response(null, { status: 404 });
    },
  });
}
