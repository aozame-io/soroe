/** Draws a docs page: an MDX file, a Markdown file, or the page generated from a component's stories. */
import type { ToManager } from '../../shared/channel/channel';
import { csfMeta } from '../../shared/csf/factoryTags';
import type { Args, Globals, IndexEntry, RendererModule, StoryIndex } from '../../shared/types';
import type { CsfModule, PreparedStory } from '../../story/run/compose';
import { localeReady } from '../common/i18n';
import { docsTimer, markdownArticle } from './controllerParts';
import { renderDocs } from './docs';
import { applyToDocs } from './docsGlobals';
import { loadTitleModules } from './loader';
import { docsPage, isMdxEntry, loadMdxDocs, renderMdxDocs } from './mdx/mdxDocs';

type DocsView = {
  index: StoryIndex;
  preview: unknown;
  renderer: RendererModule;
  globals: Globals;
  load: (importPath: string) => Promise<CsfModule>;
  post: (msg: ToManager) => void;
  container: HTMLElement;
  /** The args changed on this page, by story. */
  edits: Map<string, Args>;
  withActions: (prepared: PreparedStory, args: Args) => Args;
  /** Nothing else was opened meanwhile. */
  isCurrent: () => boolean;
};

/**
 * Loads what `drawDocs` reads, so that the page before stays until then. What does not come is left to
 * `drawDocs`, which asks for it again and says so in place of the page.
 */
export async function loadDocs(
  entry: IndexEntry,
  { index, load }: Pick<DocsView, 'index' | 'load'>,
): Promise<void> {
  if (entry.html !== undefined && !isMdxEntry(entry)) return;
  const files = isMdxEntry(entry)
    ? loadMdxDocs({ index, load, entry })
    : loadTitleModules(index, entry, load);
  await Promise.allSettled([files, localeReady()]);
}

/** Returns what takes the page down again (nothing for a page without stories, or one no longer wanted). */
export async function drawDocs(
  entry: IndexEntry,
  { post, isCurrent, ...view }: DocsView,
): Promise<(() => void) | undefined> {
  const { index, preview, globals, load, container } = view;
  const options = {
    ...view,
    entry,
    onNavigate: (id: string) => {
      post({ type: 'navigate', id });
    },
  };
  const timer = docsTimer(post);
  let parameters = applyToDocs(globals, preview);
  let cleanup: (() => void) | undefined;
  if (isMdxEntry(entry)) {
    cleanup = await renderMdxDocs({ ...options, onLoaded: timer.start });
  } else if (entry.html === undefined) {
    const [modules] = await Promise.all([loadTitleModules(index, entry, load), localeReady()]);
    if (!isCurrent()) return undefined;
    timer.start();
    const mod = modules.get(entry.importPath) ?? {};
    const meta = csfMeta(mod);
    parameters = applyToDocs(globals, preview, meta);
    // Storybook's `parameters.docs.page`: the project's own autodocs page
    const page = docsPage(preview, meta);
    cleanup = await (page === undefined
      ? renderDocs({ ...options, mod, modules })
      : renderMdxDocs({ ...options, page, onLoaded: timer.start }));
  } else container.append(markdownArticle(entry.html));
  timer.done(entry, parameters);
  return cleanup;
}
