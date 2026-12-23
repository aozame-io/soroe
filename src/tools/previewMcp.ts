/** `/mcp` of `soroe preview`: the MCP server of the build it serves, as a host's function would answer. */
import { resolve, sep } from 'node:path';

import { VERSION } from '../build/builder';
import { refusal } from '../request/mcpHttp';
import { publishedMcp } from './published';

export function previewMcp(
  req: Request,
  root: string,
  host: string | undefined,
): Promise<Response> {
  // a build on this machine may not be public: pages of other websites are refused, as in dev
  const refused = refusal(req, host);
  if (refused !== undefined) return Promise.resolve(refused);
  const { handler, sources } = publishedMcp({
    version: VERSION,
    url: new URL('/', req.url).href,
    read: async (path) => {
      const full = resolve(root, path);
      if (!full.startsWith(root + sep)) return undefined;
      const file = Bun.file(full);
      return (await file.exists()) ? file.text() : undefined;
    },
  });
  return handler.respond(req, sources);
}
