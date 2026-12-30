/**
 * `soroe mcp <url | folder>`: an MCP server over stdio for a catalog that is already built: one
 * published at a URL (any static host), or a build output on disk. Reads only the files the catalog
 * publishes (./published.ts), so it needs neither the project nor a browser. Also reads a
 * Storybook 11 build, whose manifests have the same shape.
 */
import { resolve, sep } from 'node:path';

import type { ManifestReader } from '../../shared/published/load';
import { VERSION } from '../build/version';
import { publishedMcp } from './published';

const TIMEOUT_MS = 30_000;

const USAGE = `Usage: soroe mcp <url | folder>

An MCP server over stdio for a built catalog: the docs tools (docs-list, docs-show,
docs-show-story), docs-search, and stories-preview for a URL.

  soroe mcp https://example.com/catalog/   a published catalog
  soroe mcp catalog-static                 a build output on disk

For Claude Code, for example:
  claude mcp add catalog -- bunx soroe mcp https://example.com/catalog/`;

const isUrl = (target: string): boolean => /^https?:\/\//iu.test(target);

function urlReader(base: string): ManifestReader {
  return async (path) => {
    // The catalog's own files name the paths (a manifest's `$ref`), and its server answers: neither
    // may send this machine to another address, such as one only it can reach
    const url = new URL(path, base);
    if (!url.href.startsWith(base)) return undefined;
    const res = await fetch(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: 'manual',
    });
    if (res.status === 404) return undefined;
    if (res.status >= 300 && res.status < 400)
      throw new Error(
        `Failed to fetch ${path}: the catalog redirects to ${res.headers.get('location') ?? 'another address'}. Redirects are not followed: pass the catalog's final address.`,
      );
    if (!res.ok)
      throw new Error(`Failed to fetch ${path}: ${String(res.status)} ${res.statusText}`);
    // a host's page for unknown paths
    const type = res.headers.get('content-type') ?? 'nothing';
    return type.includes('json') ? res.text() : undefined;
  };
}

function folderReader(root: string): ManifestReader {
  return async (path) => {
    const full = resolve(root, path);
    if (!full.startsWith(root + sep)) return undefined;
    const file = Bun.file(full);
    return (await file.exists()) ? file.text() : undefined;
  };
}

type Out = { write: (text: string) => unknown };
type Io = {
  /** The messages, one JSON-RPC message a line. */
  lines: AsyncIterable<string>;
  /** The answers; nothing else may be written there. */
  out: Out;
  err: Out;
};

const STDIO: Io = { lines: console, out: process.stdout, err: process.stderr };

/** Serves until the input ends; the exit code. */
export async function runMcp(args: string[], io: Io = STDIO): Promise<number> {
  const target = args.find((a) => !a.startsWith('-'));
  if (target === undefined || args.includes('-h') || args.includes('--help')) {
    io.err.write(`${USAGE}\n`);
    return target === undefined ? 1 : 0;
  }
  const url = isUrl(target) ? (target.endsWith('/') ? target : `${target}/`) : undefined;
  const read = url === undefined ? folderReader(resolve(target)) : urlReader(url);
  if ((await read('manifests/components.json').catch(() => undefined)) === undefined)
    // not fatal: the catalog may be published later, and each tool call says what it cannot read
    io.err.write(
      `soroe mcp: no manifests/components.json at ${target}. Is it a built catalog (soroe build, or Storybook 11)?\n`,
    );
  const { handler, sources } = publishedMcp({ read, url, version: VERSION });
  const pending: Promise<void>[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- the lines come one by one for as long as the client is there
  for await (const line of io.lines) {
    if (line.trim() === '') continue;
    // answered as they finish, so a slow call does not hold the next one back
    pending.push(
      (async () => {
        const reply = await handler.message(line, sources);
        if (reply !== undefined) io.out.write(`${JSON.stringify(reply)}\n`);
      })(),
    );
  }
  await Promise.all(pending);
  return 0;
}
