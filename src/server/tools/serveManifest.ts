/**
 * The dev server's `/manifests/*` and the `/services/*` files they point to: made when first asked
 * for, and again after any file changed (a component's props, a story's args). Also `/mcp`, the
 * MCP endpoint whose tools read the same files, and the texts of the sidebar's search (src/shared/search).
 */
import { readableBy } from '../../shared/request/hosts';
import { SEARCH_DIR, SEARCH_FILE, type SearchFile } from '../../shared/search/parts';
import type { StoryIndex } from '../../shared/types';
import type { ResolvedConfig } from '../config/resolvedConfig';
import { collectManifest, type Collected } from '../manifest/build';
import { buildManifests, type ManifestFiles } from '../manifest/files';
import { collectSearch } from '../manifest/searchBuild';
import { addonSearchFiles } from '../manifest/searchHook';
import { refusal } from '../request/mcpHttp';
import { openJson } from '../request/openJson';
import { mcpResponse } from './mcp';
import { toolSources } from './sources';
import type { Project } from './toolset';

export type ManifestRoutes = {
  /** The response for `pathname`, or undefined when it is not a manifest file or the MCP endpoint. */
  respond: (req: Request, pathname: string) => Promise<Response | undefined>;
  /** Files changed: the next request makes the manifests again. */
  invalidate: () => void;
};

/** A path as the files are named; one that is not valid encoding names none of them. */
function decoded(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

export function manifestRoutes(
  current: () => {
    config: ResolvedConfig;
    index: StoryIndex;
    /** Story files that could not be read. */
    errors?: string[] | undefined;
    ready?: Promise<unknown> | undefined;
    /** The name the server listens on (`--host`). */
    host?: string | undefined;
    /** Runs the tests of the MCP tools. */
    runTests?: Project['runTests'];
  },
): ManifestRoutes {
  let collected: Promise<Collected> | undefined;
  let search: Promise<SearchFile> | undefined;
  let searchFiles: ReturnType<typeof addonSearchFiles> | undefined;
  let files: Promise<ManifestFiles> | undefined;
  let sources: ReturnType<typeof toolSources> | undefined;
  const manifests = async (): Promise<ManifestFiles> => {
    // a rebuild of the index in progress: wait for it
    await current().ready;
    const { config, index } = current();
    collected ??= collectManifest(config, index);
    files ??= buildManifests(config, index, collected);
    return files;
  };
  const texts = async (): Promise<SearchFile> => {
    await current().ready;
    const { config, index } = current();
    collected ??= collectManifest(config, index);
    const found = collected;
    search ??= (async () => collectSearch(config, index, await found))();
    return search;
  };
  const ofAddons = async (): ReturnType<typeof addonSearchFiles> => {
    await current().ready;
    const { config, index } = current();
    searchFiles ??= addonSearchFiles(config, index, async () => {
      const { parts } = await texts();
      return parts;
    });
    return searchFiles;
  };
  return {
    async respond(req, pathname) {
      if (pathname === current().config.mcpEndpoint) {
        const refused = refusal(req, current().host);
        if (refused !== undefined) return refused;
        sources ??= toolSources(async () => {
          await current().ready;
          const { config, index, errors, runTests } = current();
          return { config, index, errors, runTests };
        }, manifests);
        return mcpResponse(req, sources);
      }
      const { config, host } = current();
      const readable = readableBy(req, { host, allowed: config.allowedHosts });
      if (pathname === `/${SEARCH_FILE}`) return openJson(JSON.stringify(await texts()), readable);
      if (pathname.startsWith(`/${SEARCH_DIR}/`)) {
        const path = decoded(pathname).slice(1);
        const made = await ofAddons();
        const file = made.get(path);
        // The type is that of the name: a worker is refused without one
        return (
          file &&
          new Response(file, {
            headers: { 'content-type': Bun.file(path).type, 'cache-control': 'no-store' },
          })
        );
      }
      if (!pathname.startsWith('/manifests/') && !pathname.startsWith('/services/'))
        return undefined;
      const all = await manifests();
      // the URL encodes an id that is not ASCII (`部品-button.json`)
      const text = all.get(decoded(pathname).slice(1));
      if (text === undefined) return undefined;
      return new Response(text, {
        headers: {
          'content-type': pathname.endsWith('.html')
            ? 'text/html; charset=utf-8'
            : 'application/json; charset=utf-8',
          'cache-control': 'no-store',
          // read by agents and by catalogs that compose this one
          ...readable,
        },
      });
    },
    invalidate() {
      collected = undefined;
      search = undefined;
      searchFiles = undefined;
      files = undefined;
      sources = undefined;
    },
  };
}
