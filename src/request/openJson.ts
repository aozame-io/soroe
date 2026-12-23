/**
 * JSON that another catalog may read to compose this one (`refs`). `readable` says which pages
 * (./hosts.ts `readableBy`).
 */
export function openJson(body: string, readable: Record<string, string>): Response {
  return new Response(body, {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...readable },
  });
}
