/**
 * `soroe build --mcp <host>`: writes into the output the function that answers `/mcp` on that
 * host from the catalog's own files (../published.ts), ready to deploy with the folder.
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { BuildError } from '../../compile/bundler/buildError';
import { ownPath } from '../../shared/ownPaths';
import type { ResolvedConfig } from '../config/resolvedConfig';
import { VERSION } from './version';

export const MCP_HOSTS = ['cloudflare'] as const;
export type McpHost = (typeof MCP_HOSTS)[number];

export const isMcpHost = (value: unknown): value is McpHost => MCP_HOSTS.some((h) => h === value);

/** Cloudflare's names: the Worker script, the paths that reach it (Pages), what is not a static file (Workers). */
const WORKER = '_worker.js';
const ROUTES = '_routes.json';
const IGNORE = '.assetsignore';

/**
 * The entry of the function. Written before any bundle starts: Bun caches a folder's listing for
 * the whole process (see buildStatic).
 */
export async function writeMcpEntry(config: ResolvedConfig): Promise<string> {
  const entry = join(config.cacheDir, 'mcp', 'cloudflare.ts');
  await mkdir(join(config.cacheDir, 'mcp'), { recursive: true });
  const worker = JSON.stringify(ownPath('#internal/server/tools/edge/cloudflare'));
  await Bun.write(
    entry,
    `import { cloudflareWorker } from ${worker};\nexport default cloudflareWorker(${JSON.stringify(VERSION)});\n`,
  );
  return entry;
}

/** The files of the function, by their path in the output. */
export async function mcpFunction(entry: string): Promise<[path: string, data: string][]> {
  const result = await Bun.build({
    entrypoints: [entry],
    target: 'browser',
    format: 'esm',
    minify: true,
  });
  const [script] = result.outputs;
  if (script === undefined) throw new BuildError(['--mcp cloudflare: the function has no output']);
  return [
    [WORKER, await script.text()],
    // Pages: only /mcp runs the function; every other request stays a free static one
    [ROUTES, `${JSON.stringify({ version: 1, include: ['/mcp'], exclude: [] }, null, 2)}\n`],
    // Workers with static assets: these two are not files to serve
    [IGNORE, `${WORKER}\n${ROUTES}\n`],
  ];
}
