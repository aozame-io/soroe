/**
 * Checks that Storybook's own MCP library reads Soroe's manifests: builds catalogs, installs
 * `@storybook/mcp` (pinned below) into a temporary folder, and asks its `docs-list`, `docs-show`
 * and `docs-show-story` tools about every component, story and docs page. Fails when the library
 * rejects a manifest, misses an entry, or shows a component without props or a story without code,
 * and when `soroe tools docs …` prints anything else than the library for the same call.
 *
 * Needs the network (npm). Not part of `mise run check`.
 *
 * usage: bun scripts/manifestMcp.ts [catalog dir...]   (default: the example apps and examples/react)
 */
/* oxlint-disable no-await-in-loop -- カタログもツールの呼び出しも順に行う（MCP のセッションは 1 本で、どこで落ちたか読めるように） */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

import { isRecord } from '../src/guards';
import { buildStatic } from '../src/static';
import { docsToolset } from '../src/tools/docs';
import { loadCatalog } from '../src/tools/load';
import type { ToolContext } from '../src/tools/toolset';

/** The Storybook release whose manifests Soroe writes (docs/STORYBOOK-PARITY.md). */
const STORYBOOK_MCP = '@storybook/mcp@11.0.7';

type Handler = (req: Request) => Promise<Response>;
type CreateHandler = (options: {
  manifestProvider: (req: Request | undefined, path: string) => Promise<string>;
}) => Promise<Handler>;

const isCreateHandler = (f: unknown): f is CreateHandler => typeof f === 'function';

const keys = (value: unknown, key: string): string[] => {
  const inner = isRecord(value) ? value[key] : undefined;
  return isRecord(inner) ? Object.keys(inner) : [];
};

/** An MCP session with the handler: `tool(name, args)` returns the text of the tool's result. */
async function session(handler: Handler): Promise<(name: string, args: object) => Promise<string>> {
  let id = 0;
  let sessionId: string | undefined;
  const call = async (method: string, params: object): Promise<string> => {
    id += 1;
    const res = await handler(
      new Request('http://localhost/mcp', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
          ...(sessionId === undefined ? {} : { 'mcp-session-id': sessionId }),
        },
        body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
      }),
    );
    sessionId = res.headers.get('mcp-session-id') ?? sessionId;
    const body = await res.text();
    const msg: unknown = JSON.parse(/^data: (?<json>.*)$/mu.exec(body)?.groups?.['json'] ?? body);
    const result = isRecord(msg) ? msg['result'] : undefined;
    if (!isRecord(result)) throw new Error(`${method}: ${body.slice(0, 200)}`);
    const content: unknown[] = Array.isArray(result['content']) ? result['content'] : [];
    const text = content.map((c) => (isRecord(c) ? String(c['text']) : '')).join('\n');
    if (result['isError'] === true) throw new Error(text);
    return text;
  };
  await call('initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'soroe-manifest-check', version: '0' },
  });
  return (name, args) => call('tools/call', { name, arguments: args });
}

const failed = (e: unknown): string => `ERROR ${String(e)}`;

/** Soroe's docs tools on a build, naming tools as MCP does (`docs-show`), to compare outputs. */
function ownTools(
  outDir: string,
): (name: string, args: Record<string, unknown>) => Promise<string> {
  const catalog = loadCatalog(async (path) => {
    const file = Bun.file(join(outDir, path));
    return (await file.exists()) ? file.text() : undefined;
  });
  const ctx: ToolContext = {
    catalog: () => catalog,
    ref: (set, tool) => `${set}-${tool}`,
    call: (set, tool, args) => `${set}-${tool} ${JSON.stringify(args)}`,
  };
  return async (name, args) => {
    const tool = docsToolset.tools.find((t) => `docs-${t.name}` === name);
    if (tool === undefined) throw new Error(`no soroe tool ${name}`);
    const result = await tool.run(args, ctx);
    // The MCP session throws a tool's error result too (`isError`)
    if (!result.ok) throw new Error(result.markdown);
    return result.markdown;
  };
}

/** The first line where two outputs differ, or undefined when they are the same. */
function difference(theirs: string, ours: string): string | undefined {
  if (theirs === ours) return undefined;
  const a = theirs.split('\n');
  const b = ours.split('\n');
  const at = a.findIndex((line, i) => line !== b[i]);
  const line = at === -1 ? a.length : at;
  return `line ${String(line + 1)}: ${JSON.stringify(a[line])} vs soroe ${JSON.stringify(b[line])}`;
}

async function check(
  create: CreateHandler,
  outDir: string,
): Promise<{ problems: string[]; counted: string }> {
  const read = async (path: string): Promise<unknown> => {
    const data: unknown = await Bun.file(join(outDir, path)).json();
    return data;
  };
  const handler = await create({
    manifestProvider: (_req, path) => Bun.file(join(outDir, path)).text(),
  });
  const mcp = await session(handler);
  const own = ownTools(outDir);
  const problems: string[] = [];
  const tool = async (name: string, args: Record<string, unknown>): Promise<string> => {
    const theirs = await mcp(name, args).catch(failed);
    const ours = await own(name, args).catch(failed);
    const diff = difference(theirs, ours);
    if (diff !== undefined)
      problems.push(`soroe tools ${name} ${JSON.stringify(args)} differs, ${diff}`);
    return theirs;
  };
  const components = keys(await read('manifests/components.json'), 'components');
  const docs = keys(await read('manifests/docs.json'), 'docs');
  let stories = 0;
  await tool('docs-list', {});
  await tool('docs-show', { id: 'button' });
  await tool('docs-show-story', { storyId: 'nothing--here' });
  const list = await tool('docs-list', { withStoryIds: true });
  for (const id of [...components, ...docs]) {
    if (!list.includes(`(${id})`)) problems.push(`docs-list leaves out ${id}`);
  }
  for (const id of components) {
    const shown = await tool('docs-show', { id }).catch(failed);
    if (shown.startsWith('ERROR') || shown.includes('not found')) {
      problems.push(`docs-show ${id}: ${shown.slice(0, 200)}`);
      continue;
    }
    if (!shown.includes('## Props')) problems.push(`docs-show ${id}: no props`);
    const storyIds = [...shown.matchAll(/^Story ID: (?<id>\S+)$/gmu)].map(
      (m) => m.groups?.['id'] ?? '',
    );
    stories += storyIds.length;
    for (const storyId of storyIds) {
      const story = await tool('docs-show-story', { storyId }).catch(failed);
      if (story.startsWith('ERROR') || !story.includes('```'))
        problems.push(`docs-show-story ${storyId}: ${story.slice(0, 200)}`);
    }
  }
  for (const id of docs) {
    const page = await tool('docs-show', { id }).catch(failed);
    if (page.startsWith('ERROR') || page.includes('not found'))
      problems.push(`docs-show ${id}: ${page.slice(0, 200)}`);
  }
  const counted = `${String(components.length)} components, ${String(stories)} stories, ${String(docs.length)} docs pages`;
  return { problems, counted };
}

const repo = resolve(import.meta.dir, '..');
const catalogs =
  process.argv.length > 2
    ? process.argv.slice(2).map((d) => resolve(d))
    : ['examples/apps/react', 'examples/apps/vue', 'examples/apps/preact', 'examples/react'].map(
        (d) => join(repo, d),
      );

const work = await mkdtemp(join(tmpdir(), 'soroe-mcp-'));
try {
  await Bun.write(join(work, 'package.json'), '{ "private": true, "type": "module" }');
  const add = Bun.spawn(['bun', 'add', STORYBOOK_MCP], { cwd: work, stdout: 'ignore' });
  if ((await add.exited) !== 0) throw new Error(`bun add ${STORYBOOK_MCP} failed`);
  const mod: unknown = await import(join(work, 'node_modules/@storybook/mcp/dist/index.js'));
  const create = isRecord(mod) ? mod['createStorybookMcpHandler'] : undefined;
  if (!isCreateHandler(create))
    throw new Error(`${STORYBOOK_MCP} has no createStorybookMcpHandler`);

  let failures = 0;
  for (const dir of catalogs) {
    const outDir = join(work, 'out', relative(repo, dir).replaceAll('/', '_'));
    await buildStatic({ cwd: dir, outDir, quiet: true });
    const { problems, counted } = await check(create, outDir);
    failures += problems.length;
    const label = relative(repo, dir) || dir;
    console.error(
      problems.length === 0
        ? `✓ ${label} (${counted})`
        : `✗ ${label}\n${problems.map((p) => `  - ${p}`).join('\n')}`,
    );
  }
  if (failures > 0) process.exitCode = 1;
} finally {
  await rm(work, { recursive: true, force: true });
}
