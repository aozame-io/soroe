// Minimal static file server for built catalogs (no compression, like a plain CDN origin).
// Counts what it serves so the load benchmark doesn't depend on browser-side accounting:
//   GET /__bench/reset, GET /__bench/stats -> { requests, bytes }
// usage: bun serve.ts <dir> <port>
import { join, normalize } from 'node:path';

const [dir, port] = process.argv.slice(2);
if (!dir || !port) throw new Error('usage: serve.ts <dir> <port>');
let requests = 0;
let bytes = 0;
Bun.serve({
  port: Number(port),
  async fetch(req) {
    let path = normalize(decodeURIComponent(new URL(req.url).pathname));
    if (path === '/__bench/reset') {
      requests = 0;
      bytes = 0;
      return new Response('ok');
    }
    if (path === '/__bench/stats') return Response.json({ requests, bytes });
    if (path.endsWith('/')) path += 'index.html';
    const file = Bun.file(join(dir, path));
    requests++;
    if (!(await file.exists())) return new Response('not found', { status: 404 });
    bytes += file.size;
    return new Response(file);
  },
});
