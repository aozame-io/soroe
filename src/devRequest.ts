/** Requests that make the dev server act on the user's machine (open an editor, write a file). */

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  return origin === null || origin === new URL(req.url).origin;
}

/**
 * Whether a request is JSON from the catalog's own page: a cross-site page cannot send
 * `content-type: application/json` without a CORS preflight, which these endpoints never allow.
 */
export function isOwnJsonRequest(req: Request): boolean {
  return (req.headers.get('content-type') ?? '').startsWith('application/json') && sameOrigin(req);
}
