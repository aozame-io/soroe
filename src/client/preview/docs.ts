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
import { isRecord, stringOr } from '../../guards';
import type { Args, Globals, IndexEntry, RendererModule, StoryIndex } from '../../types';
import { argsTable, h, markdownish, rendered } from './docsParts';
import { toError } from './dom';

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

type DocsParams = { description?: unknown; source?: unknown; disable?: unknown };

function docsParams(parameters: Record<string, unknown>): DocsParams {
  const { docs } = parameters;
  return isRecord(docs) ? docs : {};
}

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

function header(o: DocsOptions): HTMLElement {
  const parts = o.entry.title.split('/');
  const params = {
    ...docsParams(readAnnotations(o.preview).parameters),
    ...docsParams(readAnnotations(o.mod['default']).parameters),
  };
  return h(
    'header',
    {},
    h('p', { class: 'wc-docs-kicker' }, parts.slice(0, -1).join(' / ')),
    h('h1', {}, parts.at(-1) ?? o.entry.title),
    description(params, 'component', o.entry.description),
  );
}

export type Section = { el: HTMLElement; mount: HTMLElement; prepared: PreparedStory } | undefined;

/** `heading: false` and `source: false` give the bare canvas (MDX `<Story />`). */
export function section(
  o: DocsOptions,
  s: IndexEntry,
  show: { heading?: boolean; source?: boolean } = {},
): Section {
  const prepared = prepareStory(
    s.exportName,
    o.mod[s.exportName],
    o.mod['default'],
    o.preview,
    o.entry.title,
    {
      defaultRender: o.renderer.defaultRender,
    },
  );
  prepared.id = s.id;
  const params = docsParams(prepared.parameters);
  if (params.disable === true) return undefined;

  const open = h('a', { href: '#', class: 'wc-docs-open', title: 'Open story' }, 'Open ↗');
  open.addEventListener('click', (e) => {
    e.preventDefault();
    o.onNavigate(s.id);
  });
  const mount = h('div', { class: 'wc-docs-mount' });
  const layout = stringOr(prepared.parameters['layout'], 'padded');
  const source =
    (isRecord(params.source) ? stringOr(params.source['code']) : undefined) ??
    s.source ??
    o.renderer.sourceSnippet?.(prepared.component, prepared.initialArgs, prepared.name);
  const el = h(
    'section',
    { class: 'wc-docs-story', id: `anchor--${s.id}` },
    show.heading === false
      ? null
      : h('div', { class: 'wc-docs-story-head' }, h('h3', {}, s.name), open),
    show.heading === false ? null : description(params, 'story', s.description),
    h('div', { class: 'wc-docs-canvas', 'data-layout': layout }, mount),
    source === undefined || source === '' || show.source === false
      ? null
      : h(
          'details',
          { class: 'wc-docs-source' },
          h('summary', {}, 'Show code'),
          h('pre', {}, h('code', {}, source)),
        ),
  );
  return { el, mount, prepared };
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
    const full = await withLoaders(prepared, context);
    const cleanup = await runBeforeEach(prepared, full);
    await o.renderer.render(() => prepared.unboundStoryFn(full), mount, full);
    return { mount, cleanup };
  } catch (error) {
    mount.append(h('pre', { class: 'wc-docs-error' }, toError(error).message));
    return undefined;
  }
}

/** Renders the docs page and returns a cleanup function that unmounts every story. */
export async function renderDocs(o: DocsOptions): Promise<() => void> {
  const page = h('article', { class: 'wc-docs' }, header(o));
  o.container.append(page);

  const modules = o.modules ?? new Map([[o.entry.importPath, o.mod]]);
  const sections = Object.values(o.index.entries)
    .filter((e) => e.type === 'story' && e.title === o.entry.title && modules.has(e.importPath))
    .map((s) => section({ ...o, mod: modules.get(s.importPath) ?? o.mod }, s))
    .filter((s) => s !== undefined);

  sections.forEach((s, i) => {
    if (i === 0) page.append(h('h2', {}, 'Primary'));
    if (i === 1) page.append(h('h2', {}, 'Stories'));
    page.append(s.el);
    if (i === 0) page.append(argsTable(s.prepared.argTypes, s.prepared.initialArgs));
  });

  const results = await Promise.all(sections.map((s) => mountStory(o, s)));
  const mounted = results.filter((m) => m !== undefined);
  return () => {
    for (const m of mounted) {
      o.renderer.unmount(m.mount);
      void m.cleanup();
    }
  };
}
