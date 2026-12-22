/** Auto-generated docs page: description, every story rendered inline, args table, source. */
import { readAnnotations } from '../../annotations';
import {
  createContext,
  prepareStory,
  runBeforeEach,
  withLoaders,
  type CsfModule,
  type PreparedStory,
} from '../../compose';
import { docgenDescription } from '../../docgen/argTypes';
import { inferredComponent } from '../../docgen/registry';
import { docsStories } from '../../docsStories';
import { csfMeta } from '../../factoryTags';
import { isRecord, stringOr } from '../../guards';
import { resetModuleMocks } from '../../mocking/runtime';
import { rendererOptions } from '../../rendererOptions';
import type { Args, Globals, IndexEntry, RendererModule, StoryIndex } from '../../types';
import { highlightInto } from '../highlight';
import { createSlugger, slugHeadings } from '../mdx/slugs';
import { storyArgTypes } from './argTypesTables';
import { h, markdownish, rendered } from './docsParts';
import { toError } from './dom';
import { sourceFor } from './source';
import { addTableOfContents, tocParameters } from './toc';

export type DocsOptions = {
  mod: CsfModule;
  entry: IndexEntry;
  index: StoryIndex;
  preview: unknown;
  renderer: RendererModule;
  globals: Globals;
  container: HTMLElement;
  withActions: (prepared: PreparedStory, args: Args) => Args;
  onNavigate: (id: string) => void;
  /** Autodocs: every CSF file with the page's title, by importPath (defaults to just `mod`). */
  modules?: Map<string, CsfModule> | undefined;
};

type DocsParams = {
  description?: unknown;
  source?: unknown;
  disable?: unknown;
  subtitle?: unknown;
  canvas?: unknown;
};

/** `docs.canvas.sourceState` as Storybook: `'hidden'` (default), `'shown'` or `'none'`. */
export function sourceShown(state: unknown): boolean | 'open' {
  if (state === 'none') return false;
  return state === 'shown' ? 'open' : true;
}

function docsParams(parameters: Record<string, unknown>): DocsParams {
  const { docs } = parameters;
  return isRecord(docs) ? docs : {};
}

const docsDisabled = (parameters: Record<string, unknown>): boolean =>
  docsParams(parameters).disable === true;

function descriptionOf(params: DocsParams, key: 'component' | 'story'): string | undefined {
  return isRecord(params.description) ? stringOr(params.description[key]) : undefined;
}

function description(
  params: DocsParams,
  key: 'component' | 'story',
  fallback: string | undefined,
): HTMLElement | null {
  const text = descriptionOf(params, key);
  if (text !== undefined) return markdownish(text);
  return fallback === undefined ? null : rendered(fallback);
}

/** The component's description: `docs.description.component`, the meta's JSDoc, else docgen's. */
export function componentDescription(
  parameters: Record<string, unknown>,
  component: unknown,
  jsdoc: string | undefined,
): HTMLElement | null {
  const fromDocgen = docgenDescription(component);
  return (
    description(docsParams(parameters), 'component', jsdoc) ??
    (fromDocgen === undefined ? null : markdownish(fromDocgen))
  );
}

/** Storybook's `<Subtitle />`: `parameters.componentSubtitle`, else `docs.subtitle`. */
export const subtitleOf = (parameters: Record<string, unknown>): string | undefined =>
  stringOr(parameters['componentSubtitle']) ?? stringOr(docsParams(parameters).subtitle);

function header(o: DocsOptions): HTMLElement {
  const parts = o.entry.title.split('/');
  const meta = csfMeta(o.mod);
  const own = readAnnotations(o.preview).parameters;
  const metas = readAnnotations(meta).parameters;
  const parameters = { ...own, ...metas, docs: { ...docsParams(own), ...docsParams(metas) } };
  const subtitle = subtitleOf(parameters);
  // As Storybook: the meta's JSDoc, else the component's own (docgen)
  const component = (isRecord(meta) ? meta['component'] : undefined) ?? inferredComponent(meta);
  return h(
    'header',
    {},
    h('p', { class: 'soroe-docs-kicker' }, parts.slice(0, -1).join(' / ')),
    h('h1', {}, parts.at(-1) ?? o.entry.title),
    subtitle === undefined ? null : h('p', { class: 'soroe-docs-subtitle' }, subtitle),
    componentDescription(parameters, component, o.entry.description),
  );
}

export type Section = { el: HTMLElement; mount: HTMLElement; prepared: PreparedStory } | undefined;

/** A button under a story (Storybook's `<Canvas additionalActions>`). */
export type CanvasAction = { title: string; onClick: () => void };

/**
 * What a story section shows besides the story: its heading, "Show code" (`'open'`: already open)
 * and extra buttons.
 */
export type SectionShow = {
  heading?: boolean;
  source?: boolean | 'open';
  actions?: readonly CanvasAction[];
};

/** A "Copy" button for code (Storybook's source blocks have one). */
export function copyButton(code: string, label = 'Copy'): HTMLButtonElement {
  const button = h('button', { type: 'button', class: 'soroe-docs-copy' }, label);
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(code);
      button.textContent = 'Copied';
    } catch {
      // No clipboard (an insecure page, or permission denied): nothing to show
    }
  };
  button.addEventListener('click', () => {
    void copy();
  });
  return button;
}

function actionBar(actions: readonly CanvasAction[] | undefined): HTMLElement | null {
  if (actions === undefined || actions.length === 0) return null;
  const bar = h('div', { class: 'soroe-docs-actions' });
  for (const a of actions) {
    const button = h('button', { type: 'button' }, a.title);
    button.addEventListener('click', () => {
      a.onClick();
    });
    bar.append(button);
  }
  return bar;
}

/** `heading: false` and `source: false` give the bare canvas (MDX `<Story />`). */
export function section(o: DocsOptions, s: IndexEntry, show: SectionShow = {}): Section {
  const prepared = prepareStory(
    s.exportName,
    o.mod[s.exportName],
    csfMeta(o.mod),
    o.preview,
    o.entry.title,
    rendererOptions(o.renderer),
  );
  prepared.id = s.id;
  const params = docsParams(prepared.parameters);
  if (params.disable === true) return undefined;

  const open = h('a', { href: '#', class: 'soroe-docs-open', title: 'Open story' }, 'Open ↗');
  open.addEventListener('click', (e) => {
    e.preventDefault();
    o.onNavigate(s.id);
  });
  const mount = h('div', { class: 'soroe-docs-mount' });
  const layout = stringOr(prepared.parameters['layout'], 'padded');
  const el = h(
    'section',
    { class: 'soroe-docs-story', id: `anchor--${s.id}` },
    show.heading === false
      ? null
      : h('div', { class: 'soroe-docs-story-head' }, h('h3', {}, s.name), open),
    show.heading === false ? null : description(params, 'story', s.description),
    h('div', { class: 'soroe-docs-canvas', 'data-layout': layout }, mount),
    actionBar(show.actions),
  );
  const source =
    show.source ?? sourceShown(isRecord(params.canvas) ? params.canvas['sourceState'] : undefined);
  if (source !== false) void appendSource(el, o, s, prepared, source === 'open');
  return { el, mount, prepared };
}

/** "Show code" under a story; same rules as the Code panel (`parameters.docs.source`). */
async function appendSource(
  el: HTMLElement,
  o: DocsOptions,
  s: IndexEntry,
  prepared: PreparedStory,
  open: boolean,
): Promise<void> {
  try {
    const info = await sourceFor(prepared, s, prepared.initialArgs, o.renderer);
    if (info === undefined || info.code === '') return;
    const details = h(
      'details',
      { class: 'soroe-docs-source' },
      h('summary', {}, 'Show code'),
      copyButton(info.code),
      h('pre', {}, highlightInto(h('code', { class: `language-${info.language}` }), info.code)),
    );
    details.open = open;
    el.append(details);
  } catch (error) {
    console.error(error);
  }
}

export type Mounted = { mount: HTMLElement; cleanup: () => Promise<void> };

export async function mountStory(
  o: DocsOptions,
  { mount, prepared }: NonNullable<Section>,
): Promise<Mounted | undefined> {
  const context = createContext(
    prepared,
    o.withActions(prepared, prepared.initialArgs),
    o.globals,
    mount,
    'docs',
  );
  try {
    // Module and network mocks are page-wide: give each story its own, one story at a time.
    resetModuleMocks();
    const full = await withLoaders(prepared, context);
    const cleanup = await runBeforeEach(prepared, full);
    await o.renderer.render(() => prepared.unboundStoryFn(full), mount, full);
    // Let effects that run right after mounting (data fetching) start while these mocks are active.
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    return { mount, cleanup };
  } catch (error) {
    mount.append(h('pre', { class: 'soroe-docs-error' }, toError(error).message));
    return undefined;
  }
}

/** Mounts stories one after another (their mocks must not overlap); failed ones are left out. */
export async function mountInOrder(
  tasks: (() => Promise<Mounted | undefined>)[],
): Promise<Mounted[]> {
  const mounted: Mounted[] = [];
  for (const task of tasks) {
    // oxlint-disable-next-line no-await-in-loop -- モックはページ全体で 1 つなので、ストーリーは順に描く
    const m = await task();
    if (m !== undefined) mounted.push(m);
  }
  return mounted;
}

/** Renders the docs page and returns a cleanup function that unmounts every story. */
export async function renderDocs(o: DocsOptions): Promise<() => void> {
  const page = h('article', { class: 'soroe-docs' }, header(o));
  o.container.append(page);

  const modules = o.modules ?? new Map([[o.entry.importPath, o.mod]]);
  const sections = docsStories(o.index, o.entry)
    .filter((e) => modules.has(e.importPath))
    .map((s) => {
      const mod = modules.get(s.importPath) ?? o.mod;
      const made = section({ ...o, mod }, s);
      return made === undefined ? undefined : Object.assign(made, { mod });
    })
    // Storybook leaves out stories that mount in their play function (play does not run here)
    // and those with `parameters.docs.disable`
    .filter((s) => s !== undefined)
    .filter((s) => !s.prepared.usesMount && !docsDisabled(s.prepared.parameters));

  sections.forEach((s, i) => {
    if (i === 0) page.append(h('h2', {}, 'Primary'));
    if (i === 1) page.append(h('h2', {}, 'Stories'));
    page.append(s.el);
    if (i === 0) page.append(storyArgTypes(s.prepared, s.mod, o.renderer.extractArgTypes));
  });
  slugHeadings(page, createSlugger());
  const toc = tocParameters(o.preview, csfMeta(o.mod));
  const stopToc = toc === undefined ? undefined : addTableOfContents(page, toc);

  const mounted = await mountInOrder(sections.map((s) => () => mountStory(o, s)));
  return () => {
    stopToc?.();
    for (const m of mounted) {
      o.renderer.unmount(m.mount);
      void m.cleanup();
    }
  };
}
