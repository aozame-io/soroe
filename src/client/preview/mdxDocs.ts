/** Renders an MDX docs page: compiled MDX content + doc blocks, with stories mounted by the renderer. */
import type { CsfModule } from '../../compose';
import { csfMeta } from '../../factoryTags';
import { isRecord } from '../../guards';
import type { IndexEntry, RendererModule, StoryContext } from '../../types';
import { append } from '../mdx/jsx-runtime';
import { withScope, type MdxScope, type Resolved } from '../mdx/scope';
import { createSlugger } from '../mdx/slugs';
import { storyArgTypes } from './argTypesTables';
import { mountInOrder, mountStory, section, type DocsOptions, type Mounted } from './docs';
import { toError } from './dom';
import { originalSource } from './storySources';
import { addTableOfContents, tocParameters } from './toc';

export type MdxDocsOptions = Omit<DocsOptions, 'mod'> & {
  load: (importPath: string) => Promise<CsfModule>;
};

type CsfFile = { importPath: string; mod: CsfModule; title: string; stories: IndexEntry[] };

function loadCsfFiles(o: MdxDocsOptions): Promise<CsfFile[]> {
  const all = Object.values(o.index.entries).filter((e) => e.type === 'story');
  return Promise.all(
    (o.entry.storiesImports ?? []).map(async (importPath) => {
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

/** Renders the page and returns a cleanup function that unmounts every story and component. */
export async function renderMdxDocs(o: MdxDocsOptions): Promise<() => void> {
  const [files, page] = await Promise.all([loadCsfFiles(o), o.load(o.entry.importPath)]);
  const content = page['default'];
  if (typeof content !== 'function') throw new Error(`${o.entry.importPath} has no default export`);

  const find = resolver(files);
  const csfOf = (e: IndexEntry): CsfFile | undefined =>
    files.find((f) => f.importPath === e.importPath);
  const optionsFor = (e: IndexEntry): DocsOptions | undefined => {
    const f = csfOf(e);
    return f === undefined ? undefined : { ...o, mod: f.mod, entry: e };
  };
  let attached: Resolved | undefined;
  const stories: { section: NonNullable<ReturnType<typeof section>>; options: DocsOptions }[] = [];
  const components: { el: HTMLElement; render: () => unknown; ctx: StoryContext }[] = [];
  const pending: Promise<void>[] = [];

  const scope: MdxScope = {
    entry: o.entry,
    resolve: (of) => (of === undefined ? attached : find(of)),
    attach: (of) => {
      attached = find(of);
    },
    story: (e, show) => {
      const options = optionsFor(e);
      const s = options === undefined ? undefined : section(options, e, show);
      if (options === undefined || s === undefined) return document.createElement('div');
      stories.push({ section: s, options });
      return s.el;
    },
    argsTable: (e) => {
      const options = optionsFor(e);
      const prepared = options === undefined ? undefined : section(options, e)?.prepared;
      return prepared === undefined || options === undefined
        ? document.createElement('div')
        : storyArgTypes(prepared, options.mod);
    },
    source: (e) => originalSource(e),
    mountComponent: (el, render) => {
      components.push({ el, render, ctx: componentContext(o, el) });
    },
    slugger: createSlugger(),
    pending: (work) => {
      pending.push(work);
    },
  };

  const article = document.createElement('article');
  article.className = 'soroe-docs soroe-markdown soroe-mdx';
  append(
    article,
    withScope(scope, () => Reflect.apply(content, undefined, [{}]) as unknown),
  );
  o.container.append(article);
  await Promise.all(pending);
  const attachedCsf = scope.resolve(undefined);
  const csf =
    attachedCsf?.kind === 'csf'
      ? files.find((f) => f.importPath === attachedCsf.importPath)
      : undefined;
  const toc = tocParameters(o.preview, csf === undefined ? undefined : csfMeta(csf.mod));
  const stopToc = toc === undefined ? undefined : addTableOfContents(article, toc);

  const mounted = [
    ...(await mountInOrder(stories.map((s) => () => mountStory(s.options, s.section)))),
    ...(await Promise.all(components.map((c) => mountComponent(o.renderer, c)))),
  ];
  return () => {
    stopToc?.();
    for (const m of mounted) {
      if (m === undefined) continue;
      o.renderer.unmount(m.mount);
      void m.cleanup();
    }
  };
}

export const isMdxEntry = (e: IndexEntry): boolean => e.importPath.endsWith('.mdx');
