/**
 * Text for an HTML page that the server writes (the manifest page, the MCP page, the visual report):
 * safe between tags and inside a double-quoted attribute. Not `Bun.escapeHTML`: some of these pages
 * are also made where there is no Bun (a Worker).
 */
export const escapeHtml = (s: string): string =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
