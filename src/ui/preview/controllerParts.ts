/** Small pieces of the preview controller. */
import type { ToManager } from '../../shared/channel/channel';
import { serializeArgTypes, serializeArgs } from '../../shared/channel/serialize';
import { csfMeta, storyExportFor } from '../../shared/csf/factoryTags';
import type {
  Globals,
  IndexEntry,
  Parameters,
  RendererModule,
  StoryIndex,
} from '../../shared/types';
import { prepareStory, type CsfModule, type PreparedStory } from '../../story/run/compose';
import { runDocsHooks } from '../../story/run/hub';
import { rendererOptions } from '../../story/run/rendererOptions';
import type { Device } from './device';
import { translateArgTypes, translator } from './docsTranslate';
import { isEditable } from './edited/story';
import type { Current } from './overrides';
import { sourceFor } from './source';
import type { Steady } from './steady';
import { codeOf } from './written';

import s from './docs.module.css';

export type ControllerOptions = {
  index: StoryIndex;
  renderer: RendererModule;
  preview: unknown;
  globals: Globals;
  load: (importPath: string) => Promise<CsfModule>;
  post: (msg: ToManager) => void;
  /** In the canvas: keeps the last story on the screen until the next one is drawn. */
  hold?: Steady['hold'];
  device?: Device | undefined;
};

/**
 * What draws docs pages: a page that only shows a story does not read it. The page's own file is asked
 * for at the same time, not after it (`loadDocs` asks for it again, and a failure is told there).
 */
export async function docsDrawing({ importPath }: IndexEntry, load: ControllerOptions['load']) {
  const [drawing] = await Promise.all([
    import('./docsPage'),
    load(importPath).catch(() => undefined),
  ]);
  return drawing;
}

/** Holds one pending async cleanup (e.g. what the story's beforeEach hooks returned). */
export function cleanupSlot(): {
  set: (cleanup: (() => Promise<void>) | undefined) => void;
  run: () => Promise<void>;
} {
  let pending: (() => Promise<void>) | undefined;
  return {
    set: (cleanup) => {
      pending = cleanup;
    },
    run: async () => {
      const cleanup = pending;
      pending = undefined;
      await cleanup?.();
    },
  };
}

/** A standalone Markdown page, pre-rendered on the server by Bun.markdown. */
export function markdownArticle(html: string): HTMLElement {
  const article = document.createElement('article');
  article.className = `${s['docs']} ${s['markdown']}`;
  article.innerHTML = html;
  return article;
}

/** The story of an entry, under the id and the name that the index gives it. */
export function prepareEntry(
  entry: IndexEntry,
  mod: CsfModule,
  preview: unknown,
  renderer: RendererModule,
): PreparedStory {
  const prepared = prepareStory(
    entry.exportName,
    storyExportFor(mod, entry),
    csfMeta(mod),
    preview,
    entry.title,
    { ...rendererOptions(renderer), fileName: entry.importPath },
  );
  return { ...prepared, id: entry.id, name: entry.name === '' ? prepared.name : entry.name };
}

/** What the manager hears about the selected story (first time, or after its args changed). */
export async function storyMessage(
  c: Current,
  type: 'storyPrepared' | 'argsUpdated',
  renderer: RendererModule,
  globals: Globals,
): Promise<ToManager> {
  // The code of the file, also while the reader's own is shown: that is what it goes back to
  const made = await sourceFor(c.written?.original ?? c.prepared, c.entry, c.args, renderer);
  const source = made && {
    code: made.code,
    language: made.language,
    editable: isEditable(made, c.entry, renderer),
  };
  const base = {
    id: c.entry.id,
    args: serializeArgs(c.args),
    code: codeOf(c.args),
    ...(source && { source }),
  };
  const { argTypes: own, parameters } = c.prepared;
  const translated = translateArgTypes(own, c.entry.id, translator(parameters, globals));
  const argTypes = serializeArgTypes(translated);
  if (type === 'argsUpdated') return { type, ...base, ...(translated !== own && { argTypes }) };
  return {
    type,
    ...base,
    initialArgs: serializeArgs(c.prepared.initialArgs),
    argTypes,
    parameters: serializeArgs(c.prepared.parameters),
    storyGlobals: serializeArgs(c.prepared.storyGlobals),
  };
}

/**
 * Times a docs page and, once it is on screen, tells the addons and the manager. `start` is called
 * again when the page's code is loaded: a story's time leaves out loading, too.
 */
export function docsTimer(post: (msg: ToManager) => void): {
  start: () => void;
  done: (entry: IndexEntry, parameters: Parameters) => void;
} {
  let from = performance.now();
  return {
    start: () => {
      from = performance.now();
    },
    done: (entry, parameters) => {
      const ms = Math.round(performance.now() - from);
      runDocsHooks(entry, parameters);
      post({ type: 'docsRendered', id: entry.id, ms, parameters });
    },
  };
}
