/**
 * An MCP server for a built catalog, from the files it publishes alone (the manifests, the story
 * index, the search texts): no sources, no browser. Runs wherever those files can be read: next
 * to them in a Worker (./edge/cloudflare.ts), in `soroe preview`, or on the agent's machine
 * with only the catalog's URL (./stdio.ts). Must run without Bun and import nothing of the build.
 */
import { loadCatalog, type ManifestReader } from '../../shared/published/load';
import { COMPONENTS_MANIFEST } from '../../shared/published/paths';
import { docsToolset } from './docs';
import { DOCS_INSTRUCTIONS, mcpHandler, type McpHandler, type McpSources } from './mcpProtocol';
import { publishedPreviewTool, searchTool, type PublishedFiles } from './publishedTools';
import type { Toolset } from './toolset';

export type Published = {
  /** A file of the catalog by its path (`manifests/components.json`); `undefined` when it has none. */
  read: ManifestReader;
  /** The catalog's address, for links to stories; without one, the server gives no links. */
  url?: string | undefined;
  version: string;
};

const INSTRUCTIONS = (search: string): string => `${DOCS_INSTRUCTIONS}

## A published catalog

These tools read a catalog that is published: they do not see changes on your machine, and they cannot run tests. To find a component by what it does, or the page that explains a topic, call **${search}** with a few words.`;

const noProject = (): Promise<never> =>
  Promise.reject(new Error('This tool needs the project sources; a published catalog has none.'));

/** The MCP server of one published catalog. */
export function publishedMcp({ read, url, version }: Published): {
  handler: McpHandler;
  sources: McpSources & { origin: string };
} {
  const files: PublishedFiles = { read, url };
  // an empty answer would read as "this catalog has no components"
  const manifests: ManifestReader = async (path) => {
    const text = await read(path);
    if (text === undefined && path === COMPONENTS_MANIFEST)
      throw new Error(
        `${COMPONENTS_MANIFEST} not found: the catalog is not there, or it is built without manifests (\`features.componentsManifest\`).`,
      );
    return text;
  };
  const toolsets: Toolset[] = [
    ...(url === undefined
      ? []
      : [
          {
            id: 'stories',
            description: 'Links to the stories of the published catalog',
            tools: [publishedPreviewTool(files)],
          },
        ]),
    { ...docsToolset, tools: [...docsToolset.tools, searchTool(files)] },
  ];
  return {
    handler: mcpHandler({ toolsets, instructions: INSTRUCTIONS('docs-search'), version }),
    sources: {
      // a list reads two files, one entry a few more: never every file of the catalog
      catalog: (want) => loadCatalog(manifests, { stories: true, ...want, docsOptional: true }),
      project: noProject,
      origin: url ?? '',
    },
  };
}
