/**
 * What Storybook 11's manifests (`features.componentsManifest`) say: each component with its
 * docgen and its stories' snippets, and the MDX and Markdown pages. AI agents read them through
 * Storybook's MCP tools (`@storybook/mcp`); files.ts writes them out.
 *
 * Everything is read from the source text (like the index and the build-time docgen); nothing is
 * executed. Stories and docs pages without the `manifest` tag (`tags: ['!manifest']`) are left out.
 */
import { basename, dirname, resolve } from 'node:path';

import type { ResolvedConfig } from '../config';
import { exportPosition, jsDocBefore, metaPosition } from '../csfSource';
import { isVirtual } from '../customIndexer';
import { documentedComponent, type FileDocs } from '../docgen/sidecar';
import { mainComponent, storyComponents } from '../docgen/storyComponents';
import type { DocgenInfo } from '../docgen/types';
import { vueDocgen } from '../docgen/vue';
import type { IndexEntry, StoryIndex } from '../types';
import { jsxSnippet, snippetImports, vueSnippet, type StorySnippet } from './snippets';
import { docsSummary, vueApiDescription } from './text';

type ManifestError = { name: string; message: string };

type StoryDoc = {
  id: string;
  name: string;
  description?: string | undefined;
  snippet?: string | undefined;
  warning?: string | undefined;
};

export type ComponentDocs = {
  id: string;
  name: string;
  path: string;
  description?: string | undefined;
  summary?: string | undefined;
  import?: string | undefined;
  jsDocTags: Record<string, string[]>;
  reactDocgenTypescript?: DocgenInfo | undefined;
  apiDescription?: string | undefined;
  renderer?: string | undefined;
  stories: StoryDoc[];
  docs: DocPage[];
  error?: ManifestError | undefined;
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

type Kind = 'jsx' | 'vue' | 'none';

/** Which snippets and docgen a renderer gets (as the build-time docgen decides, docgen/sidecar.ts). */
function rendererKind(config: ResolvedConfig): Kind {
  const r = config.renderer;
  if (r === 'vue' || r.includes('/nuxt/')) return 'vue';
  if (['svelte', 'lit', 'vanilla'].includes(r) || r.includes('/sveltekit/')) return 'none';
  return 'jsx';
}

const errorOf = (e: unknown): ManifestError =>
  e instanceof Error ? { name: e.name, message: e.message } : { name: 'Error', message: String(e) };

const isManifest = (e: IndexEntry): boolean => e.tags.includes('manifest');

/** The component part of an entry id (`components-button--primary` → `components-button`). */
const componentId = (id: string): string => id.split('--')[0] ?? id;

const CSF = /\.[cm]?[jt]sx?$/u;
const SCRIPT_SETUP = /<script\b[^>]*\bsetup\b[^>]*>(?<body>[\s\S]*?)<\/script>/u;

async function vueComponentDocgen(file: string): Promise<DocgenInfo | undefined> {
  const src = await Bun.file(file).text();
  const body = SCRIPT_SETUP.exec(src)?.groups?.['body'];
  return body === undefined ? undefined : vueDocgen(body, file, basename(file, '.vue'));
}

/** `./src/components/Button.stories.tsx` → the file on disk. */
const onDisk = (root: string, importPath: string): string => resolve(root, importPath);

async function componentDocs(
  config: ResolvedConfig,
  kind: Kind,
  id: string,
  stories: IndexEntry[],
  cache: Map<string, Promise<FileDocs>>,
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
    const file = onDisk(config.root, path);
    const code = await Bun.file(file).text();
    const found = storyComponents(code);
    const local = mainComponent(found, title);
    const binding = found.bindings.get(local?.split('.')[0] ?? '');
    let name = local ?? fallbackName;
    let description = jsDocBefore(code, metaPosition(code));
    if (kind === 'jsx' && config.docgen) {
      const documented = await documentedComponent(config.root, file, cache);
      if (documented !== undefined) {
        const { info, jsDocTags } = documented.doc;
        name = info.displayName;
        base.reactDocgenTypescript = info;
        base.jsDocTags = jsDocTags ?? {};
        if (description === undefined && info.description !== '') ({ description } = info);
      }
    }
    if (kind === 'vue' && binding?.spec.endsWith('.vue') === true) {
      const info = await vueComponentDocgen(resolve(dirname(file), binding.spec)).catch(
        () => undefined,
      );
      if (info !== undefined) {
        base.apiDescription = vueApiDescription(local ?? name, info);
        base.renderer = 'vue3';
      }
    }
    const snippet = (exportName: string): StorySnippet => {
      if (kind === 'jsx') return jsxSnippet(code, exportName, local);
      if (kind === 'vue')
        return vueSnippet(
          code,
          exportName,
          local === undefined || binding === undefined
            ? undefined
            : { name: local, from: binding.spec },
        );
      return {};
    };
    base.stories = stories.map((e) => {
      const s = snippet(e.exportName);
      return {
        id: e.id,
        name: e.name,
        ...(s.snippet === undefined ? {} : { snippet: s.snippet }),
        ...(s.warning === undefined ? {} : { warning: s.warning }),
        ...((): { description?: string } => {
          const d = jsDocBefore(code, exportPosition(code, e.exportName));
          return d === undefined ? {} : { description: d };
        })(),
      };
    });
    const snippets = base.stories.flatMap((s) => (s.snippet === undefined ? [] : [s.snippet]));
    // Vue snippets import the component themselves
    base.import = kind === 'jsx' ? snippetImports(code, snippets, local) : undefined;
    base.name = name;
    base.description = description;
    base.summary = base.jsDocTags['summary']?.[0];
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

/** What the manifests are made of: each component with its stories, and the docs pages. */
export async function collectManifest(
  config: ResolvedConfig,
  index: StoryIndex,
): Promise<{ components: ComponentDocs[]; docs: DocPage[] }> {
  const kind = rendererKind(config);
  const groups = new Map<string, IndexEntry[]>();
  for (const e of Object.values(index.entries)) {
    if (e.type !== 'story' || e.subtype === 'test' || !isManifest(e)) continue;
    const id = componentId(e.id);
    groups.set(id, [...(groups.get(id) ?? []), e]);
  }
  const cache = new Map<string, Promise<FileDocs>>();
  const components = await Promise.all(
    [...groups].map(([id, stories]) => componentDocs(config, kind, id, stories, cache)),
  );
  // MDX and Markdown pages; the pages generated from CSF files (autodocs) are not documents
  const pages = Object.values(index.entries).filter(
    (e) =>
      e.type === 'docs' &&
      isManifest(e) &&
      (e.tags.includes('attached-mdx') ||
        e.tags.includes('unattached-mdx') ||
        e.html !== undefined),
  );
  const docs = await Promise.all(pages.map((e) => docPage(config, e)));
  const byId = new Map(components.map((c) => [c.id, c]));
  for (const d of docs) {
    if (d.attachedTo !== undefined) byId.get(d.attachedTo)?.docs.push(d);
  }
  return {
    components,
    docs: docs.filter((d) => d.attachedTo === undefined || !byId.has(d.attachedTo)),
  };
}
