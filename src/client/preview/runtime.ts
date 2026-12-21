/**
 * Preview runtime: runs inside the iframe, loads CSF modules lazily,
 * composes stories and mounts them with the configured renderer.
 */
import {
  createContext,
  prepareStory,
  storiesOf,
  type CsfModule,
  type PreparedStory,
} from '../../compose';
import type {
  Args,
  Globals,
  IndexEntry,
  Preview,
  RendererModule,
  StoryContext,
  StoryIndex,
} from '../../types';
import {
  listen,
  send,
  serializable,
  type PlayStep,
  type ToManager,
  type ToPreview,
} from '../channel';
import { renderDocs } from './docs';

export type PreviewOptions = {
  renderer: RendererModule;
  preview: Preview;
  importers: Record<string, () => Promise<CsfModule>>;
}

const BUILTIN_GLOBALS = ['backgrounds', 'outline', 'grid'] as const;

export async function start(options: PreviewOptions) {
  const { renderer, importers } = options;
  const preview: Preview = options.preview ?? {};
  const root = mustFind('#storybook-root');
  const docsRoot = mustFind('#docs-root');
  const errorEl = mustFind('#error-display');
  const isEmbedded = window.parent !== window;

  const post = (msg: ToManager) => {
    if (isEmbedded) send(window.parent, msg);
  };

  const index: StoryIndex = await fetch('./index.json').then((r) => r.json());
  const modules = new Map<string, Promise<CsfModule>>();
  const load = (importPath: string) => {
    let p = modules.get(importPath);
    if (!p) {
      const importer = importers[importPath];
      if (!importer)
        return Promise.reject(
          new Error(`No importer for ${importPath}. Is the file matched by the "stories" glob?`),
        );
      modules.set(importPath, (p = importer()));
    }
    return p;
  };

  let globals: Globals = { ...defaultGlobals(preview), ...preview.initialGlobals };
  let current:
    | { entry: IndexEntry; prepared: PreparedStory; args: Args; mod: CsfModule }
    | undefined;
  let currentDocs: { entry: IndexEntry; mod: CsfModule; cleanup: () => Promise<void> } | undefined;
  let renderToken = 0;
  const actionWrappers = new Map<
    string,
    { orig: unknown; wrapped: (...a: unknown[]) => unknown }
  >();

  function withActions(prepared: PreparedStory, args: Args): Args {
    const out: Args = { ...args };
    for (const [key, at] of Object.entries(prepared.argTypes)) {
      const orig = args[key];
      if (!at.action && typeof orig !== 'function') continue;
      if (orig !== undefined && typeof orig !== 'function') continue;
      const cached = actionWrappers.get(key);
      if (cached && cached.orig === orig) {
        out[key] = cached.wrapped;
        continue;
      }
      const name = typeof at.action === 'string' ? at.action : key;
      const wrapped = function (this: unknown, ...a: unknown[]) {
        post({
          type: 'action',
          id: prepared.id,
          name,
          args: a.map((v) => serializable(v)),
          time: Date.now(),
        });
        return typeof orig === 'function' ? orig.apply(this, a) : undefined;
      };
      actionWrappers.set(key, { orig, wrapped });
      out[key] = wrapped;
    }
    return out;
  }

  function applyGlobals(parameters: Record<string, any> = {}) {
    const bgParam = parameters.backgrounds;
    const bg = globals.backgrounds ?? bgParam?.default;
    const value =
      bgParam?.values?.find?.((v: { name: string; value: string }) => v.name === bg)?.value ?? bg;
    document.body.style.background = bgParam?.disable ? '' : (value ?? '');
    document.body.classList.toggle('wc-outline', Boolean(globals.outline));
    document.body.classList.toggle('wc-grid', Boolean(globals.grid));
  }

  function showError(e: unknown) {
    const err = e instanceof Error ? e : new Error(String(e));
    errorEl.hidden = false;
    mustFind('.wc-error-message', errorEl).textContent = err.message;
    mustFind('.wc-error-stack', errorEl).textContent = err.stack ?? '';
    return err;
  }

  function hideError() {
    errorEl.hidden = true;
  }

  async function cleanupDocs() {
    if (currentDocs) {
      await currentDocs.cleanup();
      currentDocs = undefined;
    }
    docsRoot.replaceChildren();
    docsRoot.hidden = true;
  }

  async function selectStory(
    id: string,
    viewMode: 'story' | 'docs',
    overrides?: Args,
    nextGlobals?: Globals,
  ) {
    const token = ++renderToken;
    if (nextGlobals) globals = { ...globals, ...nextGlobals };
    hideError();
    const entry = index.entries[id];
    try {
      if (!entry) throw new Error(`Story "${id}" not found. It may have been renamed or removed.`);
      if (entry.html !== undefined) {
        // Standalone Markdown page, pre-rendered on the server by Bun.markdown.
        if (current) {
          await renderer.unmount(root);
          current = undefined;
        }
        await cleanupDocs();
        root.hidden = true;
        docsRoot.hidden = false;
        document.body.dataset.layout = 'docs';
        const article = document.createElement('article');
        article.className = 'wc-docs wc-markdown';
        article.innerHTML = entry.html;
        docsRoot.append(article);
        post({ type: 'docsRendered', id });
        return;
      }
      const mod = await load(entry.importPath);
      if (token !== renderToken) return;
      if (entry.type === 'docs' || viewMode === 'docs') {
        if (current) {
          await renderer.unmount(root);
          current = undefined;
        }
        await cleanupDocs();
        root.hidden = true;
        docsRoot.hidden = false;
        document.body.dataset.layout = 'docs';
        applyGlobals(mod.default?.parameters);
        const cleanup = await renderDocs({
          mod,
          entry,
          index,
          preview,
          renderer,
          globals,
          container: docsRoot,
          withActions,
          onNavigate: (storyId) => post({ type: 'navigate', id: storyId }),
        });
        currentDocs = { entry, mod, cleanup };
        post({ type: 'docsRendered', id });
        return;
      }

      await cleanupDocs();
      root.hidden = false;
      if (current && current.entry.id !== id) {
        await renderer.unmount(root);
        actionWrappers.clear();
      }
      const prepared = prepareStory(
        entry.exportName,
        mod[entry.exportName],
        mod.default ?? {},
        preview,
        entry.title,
        {
          defaultRender: renderer.defaultRender,
        },
      );
      prepared.id = entry.id;
      prepared.name = entry.name || prepared.name;
      const args = { ...prepared.initialArgs, ...overrides };
      current = { entry, prepared, args, mod };
      document.body.dataset.layout = prepared.parameters.layout ?? 'padded';
      post({
        type: 'storyPrepared',
        id,
        args: serializable(args) as Args,
        initialArgs: serializable(prepared.initialArgs) as Args,
        argTypes: serializable(prepared.argTypes) as any,
        parameters: serializable(prepared.parameters) as any,
        source: sourceFor(prepared, args),
      });
      await renderCurrent(token, true);
    } catch (error) {
      if (token !== renderToken) return;
      const err = showError(error);
      post({ type: 'storyError', id, message: err.message, stack: err.stack });
    }
  }

  function sourceFor(prepared: PreparedStory, args: Args): string | undefined {
    const custom = prepared.parameters.docs?.source?.code;
    if (typeof custom === 'string') return custom;
    const entry = current?.entry ?? index.entries[prepared.id];
    const generated = renderer.sourceSnippet?.(prepared.component, args, prepared.name);
    const original = entry?.source;
    const hasCustomRender = original && /\brender\s*[:(]/.test(original);
    if (hasCustomRender || !generated) return original;
    return generated;
  }

  async function renderCurrent(token = ++renderToken, runPlay = false) {
    if (!current) return;
    const { prepared } = current;
    applyGlobals(prepared.parameters);
    const context: StoryContext & { loaded?: Record<string, any> } = createContext(
      prepared,
      withActions(prepared, current.args),
      globals,
      root,
    );
    try {
      const t0 = performance.now();
      if (prepared.loaders.length > 0) {
        const loaded = await Promise.all(prepared.loaders.map((l) => l(context)));
        context.loaded = Object.assign({}, ...loaded);
      }
      await renderer.render(() => prepared.unboundStoryFn(context), root, context);
      if (token !== renderToken) return;
      hideError();
      post({ type: 'storyRendered', id: prepared.id, ms: Math.round(performance.now() - t0) });
      if (runPlay && prepared.play) await runPlayFunction(prepared, context);
    } catch (error) {
      if (token !== renderToken) return;
      const err = showError(error);
      post({ type: 'storyError', id: prepared.id, message: err.message, stack: err.stack });
    }
  }

  async function runPlayFunction(prepared: PreparedStory, context: StoryContext) {
    const steps: PlayStep[] = [];
    const report = (status: 'running' | 'passed' | 'failed', error?: string) =>
      post({
        type: 'playStatus',
        id: prepared.id,
        status,
        steps: steps.map((s) => ({ ...s })),
        error,
      });
    const step = async (label: string, fn: () => unknown) => {
      const s: PlayStep = { label, status: 'running' };
      steps.push(s);
      report('running');
      const t0 = performance.now();
      try {
        await fn();
        s.status = 'passed';
      } catch (error) {
        s.status = 'failed';
        s.error = (error as Error).message;
        throw error;
      } finally {
        s.ms = Math.round(performance.now() - t0);
      }
    };
    report('running');
    try {
      await prepared.play!({ ...context, step });
      report('passed');
    } catch (error) {
      report('failed', (error as Error).message);
    }
  }

  listen<ToPreview>((msg) => {
    switch (msg.type) {
      case 'selectStory': {
        selectStory(msg.id, msg.viewMode, msg.args, msg.globals);
        break;
      }
      case 'updateArgs': {
        if (!current) return;
        current.args = { ...current.args, ...msg.args };
        for (const [k, v] of Object.entries(msg.args)) if (v === undefined) delete current.args[k];
        post({
          type: 'argsUpdated',
          id: current.entry.id,
          args: serializable(current.args) as Args,
          source: sourceFor(current.prepared, current.args),
        });
        renderCurrent();
        break;
      }
      case 'resetArgs': {
        if (!current) return;
        const init = current.prepared.initialArgs;
        if (msg.keys) for (const k of msg.keys) current.args[k] = init[k];
        else current.args = { ...init };
        post({
          type: 'argsUpdated',
          id: current.entry.id,
          args: serializable(current.args) as Args,
          source: sourceFor(current.prepared, current.args),
        });
        renderCurrent();
        break;
      }
      case 'setGlobals': {
        globals = { ...globals, ...msg.globals };
        if (currentDocs) selectStory(currentDocs.entry.id, 'docs');
        else renderCurrent();
        break;
      }
      case 'rerun': {
        if (current) selectStory(current.entry.id, 'story', current.args);
        break;
      }
    }
  });

  // Forward keyboard shortcuts to the manager when focus is inside the iframe.
  window.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    post({
      type: 'shortcut',
      key: e.key,
      shift: e.shiftKey,
      alt: e.altKey,
      meta: e.metaKey || e.ctrlKey,
    });
  });

  post({
    type: 'previewReady',
    globalTypes: serializable(preview.globalTypes ?? {}) as any,
    initialGlobals: serializable(globals) as Globals,
  });

  // Standalone mode: iframe.html?id=button--primary&args=...
  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  if (id) {
    selectStory(
      id,
      (params.get('viewMode') as 'story' | 'docs') ?? 'story',
      parseJsonParam(params.get('args')),
      parseJsonParam(params.get('globals')),
    );
  }

  // Expose for automation / test runners.
  (window as any).__WEB_CATALOG__ = {
    index,
    selectStory,
    storiesOf,
    get current() {
      return current;
    },
  };
}

function defaultGlobals(preview: Preview): Globals {
  const out: Globals = {};
  for (const [k, g] of Object.entries(preview.globalTypes ?? {}))
    if (g.defaultValue !== undefined) out[k] = g.defaultValue;
  for (const k of BUILTIN_GLOBALS) if (!(k in out)) out[k] = undefined;
  return out;
}

function parseJsonParam(v: string | null): Record<string, any> | undefined {
  if (!v) return undefined;
  try {
    return JSON.parse(v);
  } catch {
    return undefined;
  }
}

function mustFind(selector: string, parent: ParentNode = document): HTMLElement {
  const el = parent.querySelector<HTMLElement>(selector);
  if (el === null) throw new Error(`web-catalog: ${selector} is missing from iframe.html`);
  return el;
}
