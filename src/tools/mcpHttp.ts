/**
 * The HTTP side of the dev server's MCP endpoint, like Storybook 11's `@storybook/addon-mcp`: its
 * path (the addon's `endpoint` option), which requests it takes, and the page a browser gets.
 */
import type { AddonEntry } from '../define';
import type { Tool } from './toolset';

const DEFAULT_ENDPOINT = '/mcp';

/** `options.endpoint` of a listed `@storybook/addon-mcp`: a literal pathname such as `/tools/mcp`. */
export function mcpEndpoint(addons: readonly AddonEntry[]): string {
  const entry = addons.find((a) => typeof a !== 'string' && a.name === '@storybook/addon-mcp');
  const endpoint = typeof entry === 'string' ? undefined : entry?.options?.['endpoint'];
  if (endpoint === undefined) return DEFAULT_ENDPOINT;
  if (
    typeof endpoint !== 'string' ||
    endpoint === '/' ||
    URL.parse(endpoint, 'http://localhost')?.pathname !== endpoint
  )
    throw new Error(
      `@storybook/addon-mcp: \`endpoint\` must be a URL pathname such as "/tools/mcp", got ${JSON.stringify(endpoint)}`,
    );
  return endpoint;
}

const isAddress = (host: string): boolean => host.startsWith('[') || /^[\d.]+$/u.test(host);
const isLoopback = (host: string): boolean =>
  host === 'localhost' ||
  host.endsWith('.localhost') ||
  host === '[::1]' ||
  (isAddress(host) && host.startsWith('127.'));

/**
 * Why a request is refused. The tools run tests and write files, so another website open in the
 * user's browser must not reach them: its `Origin` is refused, and so is a body type a page can
 * send without asking the server first.
 */
export function refusal(req: Request, host: string | undefined): Response | undefined {
  const origin = req.headers.get('origin');
  if (origin !== null) {
    const from = URL.parse(origin)?.hostname ?? '';
    // the catalog's own page, when it is open by address or by the name given to `--host`
    const own = (isAddress(from) && from === new URL(req.url).hostname) || from === host;
    if (from === '' || !(isLoopback(from) || own))
      return new Response('Invalid origin', { status: 403 });
  }
  if (req.method !== 'POST') return undefined;
  const type = req.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (type === 'application/json') return undefined;
  return new Response('Unsupported Media Type: Content-Type must be application/json', {
    status: 415,
  });
}

export const wantsPage = (req: Request): boolean =>
  req.method === 'GET' && (req.headers.get('accept') ?? '').includes('text/html');

/** Not `Bun.escapeHTML`: the page is also made where there is no Bun (a Worker). */
const escapeHtml = (s: string): string =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** What a person sees who opens the endpoint in a browser: how to connect an agent, and the tools. */
export function landingPage(url: string, tools: { name: string; tool: Tool }[]): Response {
  const rows = tools.map(
    ({ name, tool }) => `<tr><td><code>${name}</code></td><td>${tool.title}</td></tr>`,
  );
  const address = escapeHtml(url);
  return new Response(
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>MCP server</title>
    <style>
      :root { color-scheme: light dark; }
      body { font: 15px/1.6 system-ui, sans-serif; max-width: 44rem; margin: 3rem auto; padding: 0 1rem; }
      pre { padding: .75rem 1rem; border: 1px solid #8886; border-radius: 6px; overflow-x: auto; }
      td { padding: .25rem 1.5rem .25rem 0; vertical-align: top; }
    </style>
  </head>
  <body>
    <h1>MCP server</h1>
    <p>AI agents connect to this address. For Claude Code, for example:</p>
    <pre><code>claude mcp add --transport http soroe ${address}</code></pre>
    <h2>Tools</h2>
    <table>${rows.join('')}</table>
  </body>
</html>
`,
    { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  );
}
