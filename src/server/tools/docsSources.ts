/**
 * Where the docs tools read from: this catalog (`local`), and each composed one (`refs`) through
 * the manifests it publishes, as Storybook 11 does. A composed catalog is read lazily: its list,
 * then only the files of the entry a tool shows.
 */
import { refHeaders, type Ref } from '../../shared/options/refs';
import {
  loadCatalog,
  type Catalog,
  type Component,
  type DocEntry,
} from '../../shared/published/load';
import type { ToolContext } from './toolset';

/** The source id of this catalog (`storybookId`'s default). */
export const LOCAL = 'local';
const TIMEOUT_MS = 30_000;

export type Entry = { kind: 'component'; component: Component } | { kind: 'doc'; doc: DocEntry };

export type DocsSource = {
  id: string;
  title: string;
  /** Every entry; the components' stories only when asked for. */
  list: (withStories: boolean) => Promise<Catalog>;
  find: (id: string) => Promise<Entry | undefined>;
};

/** A composed catalog behind a login: only its own MCP endpoint can be asked. */
class PrivateSourceError extends Error {
  readonly endpoint: string;
  constructor(ref: Ref) {
    const endpoint = `${ref.url}/mcp`;
    super(`# ${ref.title}\nid: ${ref.id}\n\n${privateNotice(endpoint)}`);
    this.endpoint = endpoint;
    this.name = 'PrivateSourceError';
  }
}

export const privateNotice = (endpoint: string): string =>
  `This composed catalog is private and cannot be read from here.\n\nUse its own MCP endpoint instead:\n${endpoint}`;

function findIn(catalog: Catalog, id: string): Entry | undefined {
  const component = catalog.components.find((c) => c.id === id);
  if (component !== undefined) return { kind: 'component', component };
  const doc =
    catalog.docs.find((d) => d.id === id) ??
    catalog.components.flatMap((c) => Object.values(c.docs ?? {})).find((d) => d.id === id);
  return doc === undefined ? undefined : { kind: 'doc', doc };
}

async function fetchManifest(ref: Ref, path: string): Promise<string> {
  const res = await fetch(`${ref.url}/${path}`, {
    headers: refHeaders(ref),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (res.status === 401) throw new PrivateSourceError(ref);
  if (!res.ok)
    throw new Error(
      `Failed to fetch ${path}: ${String(res.status)} ${res.statusText}${res.status === 404 ? '\nHint: the catalog at this URL may be built without manifests (`features.componentsManifest`).' : ''}`,
    );
  // a host's page for unknown paths
  const type = res.headers.get('content-type') ?? 'nothing';
  if (!type.includes('application/json'))
    throw new Error(`Failed to fetch ${path}: expected application/json, got ${type}`);
  return res.text();
}

function refSource(ref: Ref): DocsSource {
  // In a list, a file of stories that cannot be read only leaves out those stories
  const read = async (path: string): Promise<string | undefined> => {
    try {
      return await fetchManifest(ref, path);
    } catch (error) {
      if (path.startsWith('manifests/')) throw error;
      return undefined;
    }
  };
  return {
    id: ref.id,
    title: ref.title,
    list: (stories) => loadCatalog(read, { stories, docsOptional: true }),
    find: async (id) => {
      const want = { stories: false, entry: id, docsOptional: true };
      return findIn(await loadCatalog((path) => fetchManifest(ref, path), want), id);
    },
  };
}

/** This catalog first, then the composed ones in config order. */
export async function docsSources(ctx: ToolContext): Promise<DocsSource[]> {
  const refs = (await ctx.refs?.()) ?? [];
  const local: DocsSource = {
    id: LOCAL,
    title: 'Local',
    list: (stories) => ctx.catalog({ stories }),
    find: async (id) => findIn(await ctx.catalog({ stories: false, entry: id }), id),
  };
  return [local, ...refs.map((ref) => refSource(ref))];
}

export type Listing = { source: { id: string; title: string } } & (
  | { catalog: Catalog }
  | { error: string }
  | { privateAt: string }
);

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** Every source's entries; one that cannot be read says why instead. */
export function listAll(sources: DocsSource[], withStories: boolean): Promise<Listing[]> {
  return Promise.all(
    sources.map(async ({ id, title, list }): Promise<Listing> => {
      const source = { id, title };
      try {
        return { source, catalog: await list(withStories) };
      } catch (error) {
        return error instanceof PrivateSourceError
          ? { source, privateAt: error.endpoint }
          : { source, error: messageOf(error) };
      }
    }),
  );
}

export type Lookup =
  | { kind: 'found'; entry: Entry; elsewhere?: string }
  | { kind: 'missing' }
  /** The source does not exist, or cannot be read. */
  | { kind: 'failed'; message: string }
  | { kind: 'private'; message: string };

/**
 * An entry of the source `from`. When that one lacks it and exactly one other source has it, that
 * one's (`elsewhere` is its id).
 */
export async function lookUp(
  sources: DocsSource[],
  id: string,
  from: string,
  accept: (entry: Entry) => boolean,
  listTool: string,
): Promise<Lookup> {
  const source = sources.find((s) => s.id === from);
  if (source === undefined)
    return {
      kind: 'failed',
      message: `Catalog source not found: "${from}". Available sources: ${sources.map((s) => s.id).join(', ')}. Use the ${listTool} tool to see available sources.`,
    };
  try {
    const entry = await source.find(id);
    if (entry !== undefined && accept(entry)) return { kind: 'found', entry };
  } catch (error) {
    // this catalog's own errors are not about a source
    if (from === LOCAL) throw error;
    return {
      kind: error instanceof PrivateSourceError ? 'private' : 'failed',
      message: messageOf(error),
    };
  }
  const others = await Promise.all(
    sources
      .filter((s) => s !== source)
      .map(async (s) => ({ at: s.id, entry: await s.find(id).catch(() => undefined) })),
  );
  const hits = others.flatMap(({ at, entry }) =>
    entry !== undefined && accept(entry) ? [{ entry, elsewhere: at }] : [],
  );
  const [hit] = hits;
  return hit === undefined || hits.length > 1 ? { kind: 'missing' } : { kind: 'found', ...hit };
}
