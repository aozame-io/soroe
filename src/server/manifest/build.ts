/**
 * What Storybook 11's manifests (`features.componentsManifest`) say: each component with its
 * docgen and its stories' snippets, and the MDX and Markdown pages. AI agents read them through
 * Storybook's MCP tools (`@storybook/mcp`); files.ts writes them out.
 *
 * Everything is read from the source text (like the index and the build-time docgen); nothing is
 * executed. Stories and docs pages without the `manifest` tag (`tags: ['!manifest']`) are left out.
 */
import { resolve } from 'node:path';

import { litElements, type FileDocs } from '../../compile/docgen/sidecar';
import {
  mainComponent,
  storyComponents,
  type StoryComponents,
} from '../../compile/docgen/storyComponents';
import type { DocgenInfo } from '../../compile/docgen/types';
import { isVirtual } from '../../compile/indexer/customIndexer';
import { exportPosition, jsDocBefore, metaPosition } from '../../shared/csf/csfSource';
import type { IndexEntry, StoryIndex } from '../../shared/types';
import type { ResolvedConfig } from '../config/resolvedConfig';
import { documentedBy, rendererKind, type Reading } from './documented';
import { snippetImports } from './snippets';
import { docsSummary } from './text';

type ManifestError = { name: string; message: string };

type StoryDoc = {
  id: string;
  name: string;
  description?: string | undefined;
  snippet?: string | undefined;
  warning?: string | undefined;
};

/** What is said of a component alike, whether the file is about it or only names it as a part. */
export type ComponentInfo = {
  name: string;
  path: string;
  description?: string | undefined;
  summary?: string | undefined;
  import?: string | undefined;
  jsDocTags: Record<string, string[]>;
  reactDocgenTypescript?: DocgenInfo | undefined;
  apiDescription?: string | undefined;
  renderer?: string | undefined;
  error?: ManifestError | undefined;
};

export type ComponentDocs = ComponentInfo & {
  id: string;
  /** The meta's `subcomponents`, by the name it gives them. */
  subcomponents?: Record<string, ComponentInfo> | undefined;
  /** Props, events, slots and the like, by name, for the sidebar's search (not in the manifests). */
  members?: { name: string; description: string }[] | undefined;
  stories: StoryDoc[];
  docs: DocPage[];
};

export type DocPage = {
  id: string;
  name: string;
  path: string;
  title: string;
  content: string;
  summary?: string | undefined;
  /** The component id of an attached page (`<Meta of={…} />`). */
  attachedTo?: string | undefined;
};

const errorOf = (e: unknown): ManifestError =>
  e instanceof Error ? { name: e.name, message: e.message } : { name: 'Error', message: String(e) };

export const isManifest = (e: IndexEntry): boolean => e.tags.includes('manifest');

/** The component part of an entry id (`components-button--primary` → `components-button`). */
const componentId = (id: string): string => id.split('--')[0] ?? id;

const CSF = /\.[cm]?[jt]sx?$/u;

/** `./src/components/Button.stories.tsx` → the file on disk. */
const onDisk = (root: string, importPath: string): string => resolve(root, importPath);

type Shared = Pick<Reading, 'config' | 'kind' | 'cache' | 'find'>;

/** The docgen of the components that the meta's `subcomponents` names. */
async function subcomponentDocs(
  shared: Shared,
  file: string,
  path: string,
  code: string,
  found: StoryComponents,
): Promise<Record<string, ComponentInfo> | undefined> {
  let subs = found.subcomponents;
  if (shared.kind === 'lit') {
    const { storyTags } = await import('../../compile/docgen/elements');
    ({ subs } = storyTags(code));
  }
  if (subs.length === 0) return undefined;
  const infos = await Promise.all(
    subs.map(async ({ name, local }): Promise<[string, ComponentInfo]> => {
      const spec = found.bindings.get(local.split('.')[0] ?? '')?.spec;
      const read = { ...shared, file, code, local, spec, sub: true };
      const { docs } = await documentedBy(read);
      const jsx = shared.kind === 'jsx';
      const missing = jsx && shared.config.docgen && docs.reactDocgenTypescript === undefined;
      const info: ComponentInfo = {
        path,
        jsDocTags: {},
        ...docs,
        name,
        summary: docs.jsDocTags?.['summary']?.[0],
        import: jsx ? snippetImports(code, [`<${local} />`], local) : undefined,
        error: missing
          ? {
              name: 'No component import found',
              message: `No component file found for the "${name}" subcomponent.`,
            }
          : undefined,
      };
      return [name, info];
    }),
  );
  return Object.fromEntries(infos);
}

async function componentDocs(
  shared: Shared,
  id: string,
  stories: IndexEntry[],
): Promise<ComponentDocs> {
  const first = stories[0];
  const path = first?.importPath ?? '';
  const title = first?.title ?? id;
  const fallbackName = title.split('/').at(-1) ?? title;
  const base: ComponentDocs = {
    id,
    name: fallbackName,
    path,
    jsDocTags: {},
    stories: [],
    docs: [],
  };
  // Only CSF can be read for snippets and descriptions, not what custom indexers point at.
  if (!CSF.test(path) || isVirtual(path)) {
    base.stories = stories.map((e) => ({ id: e.id, name: e.name }));
    return base;
  }
  try {
    const file = onDisk(shared.config.root, path);
    const code = await Bun.file(file).text();
    const found = storyComponents(code);
    const local = mainComponent(found, title);
    const spec = found.bindings.get(local?.split('.')[0] ?? '')?.spec;
    const { docs, snippet } = await documentedBy({ ...shared, file, code, local, spec });
    Object.assign(base, { name: local ?? fallbackName }, docs);
    base.description = jsDocBefore(code, metaPosition(code)) ?? docs.description;
    base.stories = stories.map((e) => {
      const s = snippet(e.exportName);
      const description = jsDocBefore(code, exportPosition(code, e.exportName));
      return {
        id: e.id,
        name: e.name,
        ...(s.snippet === undefined ? {} : { snippet: s.snippet }),
        ...(s.warning === undefined ? {} : { warning: s.warning }),
        ...(description === undefined ? {} : { description }),
      };
    });
    const snippets = base.stories.flatMap((s) => (s.snippet === undefined ? [] : [s.snippet]));
    // Vue and Svelte snippets import the component themselves
    base.import = shared.kind === 'jsx' ? snippetImports(code, snippets, local) : undefined;
    base.summary = base.jsDocTags['summary']?.[0];
    base.subcomponents = await subcomponentDocs(shared, file, path, code, found);
  } catch (error) {
    base.error = errorOf(error);
    base.stories = stories.map((e) => ({ id: e.id, name: e.name }));
  }
  return base;
}

async function docPage(config: ResolvedConfig, e: IndexEntry): Promise<DocPage> {
  const content = await Bun.file(onDisk(config.root, e.importPath))
    .text()
    .catch(() => '');
  return {
    id: e.id,
    name: e.name,
    path: e.importPath,
    title: e.title,
    content,
    summary: docsSummary(content),
    ...(e.tags.includes('attached-mdx') ? { attachedTo: componentId(e.id) } : {}),
  };
}

export type Collected = { components: ComponentDocs[]; docs: DocPage[] };

/**
 * What the manifests are made of: each component with its stories, and the docs pages. `include`
 * picks other entries than those of the manifests.
 */
export async function collectManifest(
  config: ResolvedConfig,
  index: StoryIndex,
  include: (e: IndexEntry) => boolean = isManifest,
): Promise<Collected> {
  const kind = rendererKind(config);
  const groups = new Map<string, IndexEntry[]>();
  Object.values(index.entries).forEach((e) => {
    if (e.type !== 'story' || e.subtype === 'test' || !include(e)) return;
    const id = componentId(e.id);
    groups.set(id, [...(groups.get(id) ?? []), e]);
  });
  const shared = {
    config,
    kind,
    cache: new Map<string, Promise<FileDocs>>(),
    find: kind === 'lit' && config.docgen ? await litElements(config) : undefined,
  };
  const components = await Promise.all(
    [...groups].map(([id, stories]) => componentDocs(shared, id, stories)),
  );
  // MDX and Markdown pages; the pages generated from CSF files (autodocs) are not documents
  const pages = Object.values(index.entries).filter(
    (e) =>
      e.type === 'docs' &&
      include(e) &&
      (e.tags.includes('attached-mdx') ||
        e.tags.includes('unattached-mdx') ||
        e.html !== undefined),
  );
  const docs = await Promise.all(pages.map((e) => docPage(config, e)));
  const byId = new Map(components.map((c) => [c.id, c]));
  docs.forEach((d) => {
    if (d.attachedTo !== undefined) byId.get(d.attachedTo)?.docs.push(d);
  });
  return {
    components,
    docs: docs.filter((d) => d.attachedTo === undefined || !byId.has(d.attachedTo)),
  };
}
