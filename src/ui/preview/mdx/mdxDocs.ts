/** Renders an MDX docs page: compiled MDX content + doc blocks, with stories mounted by the renderer. */
import { readAnnotations } from '../../../shared/csf/annotations';
import { csfMeta } from '../../../shared/csf/factoryTags';
import { isRecord } from '../../../shared/guards';
import type { IndexEntry, RendererModule, StoryContext } from '../../../shared/types';
import type { CsfModule } from '../../../story/run/compose';
import { localeReady } from '../../common/i18n';
import { append, reactIslands } from '../../mdx/jsx-runtime';
import { showScope, withScope, type MdxScope, type Resolved } from '../../mdx/scope';
import { createSlugger } from '../../mdx/slugs';
import { storyArgTypes } from '../argTypesTables';
import { prepareDocsStory, section, type DocsOptions, type DocsPage } from '../docs';
import { createDocsArgs } from '../docsArgs';
import { storyControls } from '../docsControls';
import { mountStories, type Mounted } from '../docsMount';
import { createUseOf, docsContext } from '../docsOf';
import { translatedContent, translator } from '../docsTranslate';
import { toError } from '../dom';
import { sourceFor } from '../source';
import { addTableOfContents, tocParameters } from '../toc';
import { loadDocsReact } from './docsReact';
import { highlightFences } from './textBlocks';

import css from '../docs.module.css';

export type MdxDocsOptions = Omit<DocsOptions, 'mod'> & {
  load: (importPath: string) => Promise<CsfModule>;
  /**
   * `parameters.docs.page` of a CSF file (Storybook's custom autodocs page, often an MDX template
   * with `<Meta isTemplate />`): rendered attached to that file instead of an MDX entry's content.
   */
  page?: unknown;
  /** Called when the page's code is loaded, right before it is rendered. */
  onLoaded?: () => void;
};

type CsfFile = { importPath: string; mod: CsfModule; title: string; stories: IndexEntry[] };

type MdxSource = Pick<MdxDocsOptions, 'index' | 'entry' | 'load' | 'page'>;

function loadCsfFiles(o: MdxSource): Promise<CsfFile[]> {
  const all = Object.values(o.index.entries).filter((e) => e.type === 'story');
  const imports = o.page === undefined ? (o.entry.storiesImports ?? []) : [o.entry.importPath];
  return Promise.all(
    imports.map(async (importPath) => {
      const stories = all.filter((e) => e.importPath === importPath);
      return {
        importPath,
        mod: await o.load(importPath),
        title: stories[0]?.title ?? importPath,
        stories,
      };
    }),
  );
}

function resolver(files: CsfFile[]) {
  const toResolved = (f: CsfFile): Resolved => ({ kind: 'csf', ...f });
  return (of: unknown): Resolved | undefined => {
    // oxlint-disable-next-line no-restricted-syntax -- the first file that knows it answers, as a file or as one of its stories
    for (const f of files) {
      const meta = csfMeta(f.mod);
      // A bundler may hand the page its own namespace object for the same module: compare the meta.
      const sameModule =
        of === f.mod || (isRecord(of) && meta !== undefined && csfMeta(of) === meta);
      if (sameModule || of === meta) return toResolved(f);
      const story = f.stories.find((s) => f.mod[s.exportName] === of);
      if (story !== undefined && of !== undefined) return { kind: 'story', entry: story };
    }
    return undefined;
  };
}

function componentContext(o: MdxDocsOptions, el: HTMLElement): StoryContext {
  return {
    id: o.entry.id,
    name: o.entry.name,
    title: o.entry.title,
    args: {},
    argTypes: {},
    globals: o.globals,
    parameters: {},
    viewMode: 'docs',
    canvasElement: el,
  };
}

async function mountComponent(
  renderer: RendererModule,
  task: { el: HTMLElement; render: () => unknown; ctx: StoryContext },
): Promise<Mounted | undefined> {
  try {
    await renderer.render(task.render, task.el, task.ctx);
    return { mount: task.el, cleanup: () => Promise.resolve() };
  } catch (error) {
    task.el.textContent = toError(error).message;
    return undefined;
  }
}

type DocsParams = { components?: unknown; container?: unknown };

/** `parameters.docs` of a preview or a meta. */
function docsOf(annotations: unknown): Record<string, unknown> {
  const { docs } = readAnnotations(annotations).parameters;
  return isRecord(docs) ? docs : {};
}

/** `parameters.docs` of the preview and the attached file (Storybook reads both). */
function docsParameters(preview: unknown, csf: CsfFile | undefined): DocsParams {
  const own = docsOf(preview);
  const meta = csf === undefined ? {} : docsOf(csfMeta(csf.mod));
  const merge = (k: string): unknown =>
    isRecord(own[k]) && isRecord(meta[k]) ? { ...own[k], ...meta[k] } : (meta[k] ?? own[k]);
  return { components: merge('components'), container: merge('container') };
}

/** `parameters.docs.page` (meta over preview) when it is a component, else the built-in page. */
export function docsPage(preview: unknown, meta: unknown): unknown {
  const page = docsOf(meta)['page'] ?? docsOf(preview)['page'];
  return typeof page === 'function' ? page : undefined;
}

/** What the page is made of. It comes from the loader's memory the second time. */
export async function loadMdxDocs(o: MdxSource): Promise<{ files: CsfFile[]; page: CsfModule }> {
  if (loadDocsReact !== undefined && reactIslands() === undefined) await loadDocsReact();
  const [files, page] = await Promise.all([
    loadCsfFiles(o),
    o.page === undefined ? o.load(o.entry.importPath) : { default: o.page },
  ]);
  return { files, page };
}

/** Renders the page and returns a cleanup function that unmounts every story and component. */
export async function renderMdxDocs(o: MdxDocsOptions): Promise<() => void> {
  const [{ files, page }] = await Promise.all([loadMdxDocs(o), localeReady()]);
  o.onLoaded?.();
  const { parameters } = readAnnotations(o.preview);
  const content = translatedContent(page, parameters, o.globals);
  if (typeof content !== 'function') throw new Error(`${o.entry.importPath} has no default export`);

  const find = resolver(files);
  const csfOf = (e: IndexEntry): CsfFile | undefined =>
    files.find((f) => f.importPath === e.importPath);
  const args = createDocsArgs(o.edits);
  const optionsFor = (e: IndexEntry): DocsPage | undefined => {
    const f = csfOf(e);
    return f === undefined ? undefined : { ...o, mod: f.mod, entry: e, args };
  };
  // A docs.page template is attached to the file whose page it is
  let attached: Resolved | undefined =
    o.page === undefined || files[0] === undefined ? undefined : { kind: 'csf', ...files[0] };
  const stories: Parameters<typeof mountStories>[0] = [];
  const components: { el: HTMLElement; render: () => unknown; ctx: StoryContext }[] = [];
  const pending: Promise<void>[] = [];
  const ofOptions = {
    files,
    preview: o.preview,
    renderer: o.renderer,
    globals: o.globals,
    resolve: (of: unknown) => (of === undefined ? attached : find(of)),
  };
  const useOf = createUseOf(ofOptions);

  const scope: MdxScope = {
    entry: o.entry,
    resolve: ofOptions.resolve,
    attach: (of) => {
      attached = find(of);
    },
    story: (e, show) => {
      const options = optionsFor(e);
      const s = options === undefined ? undefined : section(options, e, show);
      if (options === undefined || s === undefined) return document.createElement('div');
      stories.push({ section: s, page: options });
      return s.el;
    },
    argsTable: (e, settings) => {
      const options = optionsFor(e);
      const prepared = options === undefined ? undefined : prepareDocsStory(options, e);
      return prepared === undefined || options === undefined
        ? document.createElement('div')
        : storyArgTypes(prepared, options.mod, options.renderer.extractArgTypes, settings);
    },
    controls: (e, settings) => {
      const options = optionsFor(e);
      return options === undefined
        ? document.createElement('div')
        : storyControls(options, prepareDocsStory(options, e), settings);
    },
    source: async (e, props, show) => {
      const options = optionsFor(e);
      if (options === undefined) return;
      const prepared = prepareDocsStory(options, e);
      const write = async (): Promise<void> => {
        const info = await sourceFor(prepared, e, options.args.of(prepared), o.renderer, props);
        if (info !== undefined) show(info);
      };
      options.args.onChange(e.id, () => void write());
      await write();
    },
    mountComponent: (el, render) => {
      components.push({ el, render, ctx: componentContext(o, el) });
    },
    slugger: createSlugger(),
    translate: translator(parameters, o.globals),
    pending: (work) => {
      pending.push(work);
    },
    useOf,
  };

  const article = document.createElement('article');
  article.className = `${css['docs']} ${css['markdown']}`;
  showScope(scope);
  const params = docsParameters(o.preview, o.page === undefined ? undefined : files[0]);
  append(
    article,
    withScope(
      scope,
      () => Reflect.apply(content, undefined, [{ components: params.components ?? {} }]) as unknown,
    ),
  );
  highlightFences(article);
  const attachedCsf = scope.resolve(undefined);
  const csf =
    attachedCsf?.kind === 'csf'
      ? files.find((f) => f.importPath === attachedCsf.importPath)
      : undefined;
  const islands = reactIslands();
  const { container } = docsParameters(o.preview, csf);
  if (islands !== undefined && container !== undefined) {
    const wrap = document.createElement('div');
    wrap.dataset['docsContainer'] = '';
    o.container.append(wrap);
    await islands.container(container, docsContext(ofOptions, useOf), article, wrap);
  } else o.container.append(article);
  await Promise.all(pending);
  const toc = tocParameters(o.preview, csf === undefined ? undefined : csfMeta(csf.mod), (text) =>
    scope.translate({ kind: 'toc', id: o.entry.id, text }),
  );
  const stopToc = toc === undefined ? undefined : addTableOfContents(article, toc);

  const mounted = [
    ...(await mountStories(stories)),
    ...(await Promise.all(components.map((c) => mountComponent(o.renderer, c)))),
  ];
  return () => {
    args.stop();
    stopToc?.();
    showScope(undefined);
    islands?.cleanup();
    mounted.forEach((m) => {
      if (m === undefined) return;
      o.renderer.unmount(m.mount);
      void m.cleanup();
    });
  };
}

export const isMdxEntry = (e: IndexEntry): boolean => e.importPath.endsWith('.mdx');
