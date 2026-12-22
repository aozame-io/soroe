/** Small pieces of the preview controller. */
import { readAnnotations } from '../../annotations';
import { deepMerge, type PreparedStory } from '../../compose';
import type { Args, Globals, IndexEntry, Parameters, RendererModule } from '../../types';
import type { ToManager } from '../channel';
import { serializeArgTypes, serializeArgs } from '../serialize';
import { applyGlobals } from './dom';
import { sourceFor } from './source';

import s from './docs.module.css';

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

/**
 * Applies the globals to a docs page. Returns the parameters that count for the page as a whole, such
 * as the backgrounds to choose from, for the manager.
 */
export function applyToDocs(globals: Globals, preview: unknown, meta?: unknown): Parameters {
  const layers = [preview, meta].map((from) => readAnnotations(from).parameters);
  const parameters = deepMerge(...layers);
  applyGlobals(globals, parameters);
  return serializeArgs(parameters);
}

/** What the manager hears about the selected story (first time, or after its args changed). */
export async function storyMessage(
  c: { entry: IndexEntry; prepared: PreparedStory; args: Args },
  type: 'storyPrepared' | 'argsUpdated',
  renderer: RendererModule,
): Promise<ToManager> {
  const source = await sourceFor(c.prepared, c.entry, c.args, renderer);
  const base = { id: c.entry.id, args: serializeArgs(c.args), ...(source && { source }) };
  if (type === 'argsUpdated') return { type, ...base };
  return {
    type,
    ...base,
    initialArgs: serializeArgs(c.prepared.initialArgs),
    argTypes: serializeArgTypes(c.prepared.argTypes),
    parameters: serializeArgs(c.prepared.parameters),
    storyGlobals: serializeArgs(c.prepared.storyGlobals),
  };
}
