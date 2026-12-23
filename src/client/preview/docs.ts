/** Auto-generated docs page: description, every story rendered inline, args table, source. */
import { readAnnotations } from '../../annotations';
import { prepareStory, type CsfModule, type PreparedStory } from '../../compose';
import { docgenDescription } from '../../docgen/argTypes';
import { inferredComponent } from '../../docgen/registry';
import { docsStories } from '../../docsStories';
import { csfMeta } from '../../factoryTags';
import { isRecord, stringOr } from '../../guards';
import { rendererOptions } from '../../rendererOptions';
import type { Args, Globals, IndexEntry, RendererModule, StoryIndex } from '../../types';
import { highlightInto } from '../highlight';
import { t, uiLang } from '../i18n';
import { createSlugger, slugHeadings } from '../mdx/slugs';
import { createDocsArgs, type DocsArgs } from './docsArgs';
import { storyControls } from './docsControls';
import { frameStory, type StoryFrame } from './docsFrame';
import { mountStories } from './docsMount';
import { actionBar, type CanvasAction, copyButton, h, markdownish, rendered } from './docsParts';
import { docsTheme } from './docsTheme';
import { componentIdOf, translateArgTypes, translator, type Translate } from './docsTranslate';
import { applyBackground } from './dom';
import { sourceFor } from './source';
import { addTableOfContents, tocParameters } from './toc';

import css from './docs.module.css';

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
  /** Args the reader changed on this page, by story id (kept while the page is rendered again). */
  edits?: Map<string, Args> | undefined;
};

/** The options while the page is on screen. */
export type DocsPage = DocsOptions & { args: DocsArgs };

type DocsParams = {
  description?: unknown;
  source?: unknown;
  disable?: unknown;
  subtitle?: unknown;
  canvas?: unknown;
  story?: unknown;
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

/** `text` is Markdown and wins over `html`, which was made from a comment. */
function description(
  text: string | undefined,
  html: string | undefined,
  translate: (text: string) => string | undefined,
): HTMLElement | null {
  const own = text ?? html;
  if (own === undefined) return null;
  const markdown = translate(own) ?? text;
  return markdown === undefined ? rendered(own) : markdownish(markdown);
}

/** The component's description: `docs.description.component`, the meta's JSDoc, else docgen's. */
export function componentDescription(
  parameters: Record<string, unknown>,
  component: unknown,
  entry: IndexEntry,
  translate: Translate,
): HTMLElement | null {
  const jsdoc = entry.description;
  return description(
    descriptionOf(docsParams(parameters), 'component') ??
      (jsdoc === undefined ? docgenDescription(component) : undefined),
    jsdoc,
    (text) => translate({ kind: 'component', id: componentIdOf(entry.id), text }),
  );
}

/** A story's description: `docs.description.story`, else its JSDoc. */
export const storyDescription = (
  parameters: Record<string, unknown>,
  { id, description: jsdoc }: IndexEntry,
  translate: Translate,
): HTMLElement | null =>
  description(descriptionOf(docsParams(parameters), 'story'), jsdoc, (text) =>
    translate({ kind: 'story', id, text }),
  );

/** Storybook's `<Subtitle />`: `parameters.componentSubtitle`, else `docs.subtitle`. */
export const subtitleOf = (parameters: Record<string, unknown>): string | undefined =>
  stringOr(parameters['componentSubtitle']) ?? stringOr(docsParams(parameters).subtitle);

function header(o: DocsOptions): HTMLElement {
  const meta = csfMeta(o.mod);
  const own = readAnnotations(o.preview).parameters;
  const metas = readAnnotations(meta).parameters;
  const parameters = { ...own, ...metas, docs: { ...docsParams(own), ...docsParams(metas) } };
  const translate = translator(parameters, o.globals);
  const id = componentIdOf(o.entry.id);
  const parts = o.entry.title
    .split('/')
    .map((text) => translate({ kind: 'title', id, text }) ?? text);
  const text = subtitleOf(parameters);
  const subtitle = text === undefined ? undefined : translate({ kind: 'subtitle', id, text });
  // As Storybook: the meta's JSDoc, else the component's own (docgen)
  const component = (isRecord(meta) ? meta['component'] : undefined) ?? inferredComponent(meta);
  return h(
    'header',
    {},
    h('p', { class: css['docs-kicker'] }, parts.slice(0, -1).join(' / ')),
    h('h1', {}, parts.at(-1) ?? o.entry.title),
    text === undefined ? null : h('p', { class: css['docs-subtitle'] }, subtitle ?? text),
    componentDescription(parameters, component, o.entry, translate),
  );
}

export type Section =
  | {
      el: HTMLElement;
      mount: HTMLElement;
      prepared: PreparedStory;
      /** The story is in an iframe of its own (`docs.story.inline: false`): not mounted here. */
      framed: boolean;
    }
  | undefined;

/**
 * What a story section shows besides the story: its heading, "Show code" (`'open'`: already open)
 * and extra buttons.
 */
export type SectionShow = {
  heading?: boolean;
  source?: boolean | 'open';
  actions?: readonly CanvasAction[];
  /** Wins over `parameters.docs.story`. */
  frame?: StoryFrame | undefined;
};

export function prepareDocsStory(o: DocsPage, s: IndexEntry): PreparedStory {
  const prepared = prepareStory(
    s.exportName,
    o.mod[s.exportName],
    csfMeta(o.mod),
    o.preview,
    o.entry.title,
    rendererOptions(o.renderer),
  );
  const translate = translator(prepared.parameters, o.globals);
  return {
    ...prepared,
    id: s.id,
    argTypes: translateArgTypes(prepared.argTypes, s.id, translate),
  };
}

/** `heading: false` and `source: false` give the bare canvas (MDX `<Story />`). */
export function section(o: DocsPage, s: IndexEntry, show: SectionShow = {}): Section {
  const prepared = prepareDocsStory(o, s);
  const params = docsParams(prepared.parameters);
  if (params.disable === true) return undefined;

  const translate = translator(prepared.parameters, o.globals);
  const name = translate({ kind: 'name', id: s.id, text: s.name }) ?? s.name;
  const open = h(
    'a',
    { href: '#', class: css['docs-open'], title: t('Open story'), ...uiLang() },
    `${t('Open')} ↗`,
  );
  open.addEventListener('click', (e) => {
    e.preventDefault();
    o.onNavigate(s.id);
  });
  const mount = h('div', { class: `docs-story sb-unstyled ${css['docs-mount']}` });
  const framed = frameStory(mount, s, params.story, show.frame);
  const layout = stringOr(prepared.parameters['layout'], 'padded');
  const globals = { ...o.globals, ...prepared.storyGlobals };
  const canvas = h(
    'div',
    {
      class: `sbdocs sbdocs-preview ${css['docs-canvas']}`,
      'data-layout': layout,
      'data-soroe-theme': docsTheme.behindStories(globals),
    },
    mount,
  );
  applyBackground(canvas, globals, prepared.parameters);
  const el = h(
    'section',
    { class: css['docs-story'], id: `anchor--${s.id}` },
    show.heading === false
      ? null
      : h('div', { class: css['docs-story-head'] }, h('h3', {}, name), open),
    show.heading === false ? null : storyDescription(prepared.parameters, s, translate),
    canvas,
    actionBar(show.actions),
  );
  const source =
    show.source ?? sourceShown(isRecord(params.canvas) ? params.canvas['sourceState'] : undefined);
  if (source !== false) {
    const write = appendSource(el, o, s, prepared, source === 'open');
    void write();
    o.args.onChange(s.id, () => void write());
  }
  return { el, mount, prepared, framed };
}

/**
 * "Show code" under a story; same rules as the Code panel (`parameters.docs.source`). Returns what
 * writes the code for the story's current args.
 */
function appendSource(
  el: HTMLElement,
  o: DocsPage,
  s: IndexEntry,
  prepared: PreparedStory,
  open: boolean,
): () => Promise<void> {
  const details = h('details', { class: css['docs-source'] });
  details.open = open;
  return async () => {
    const args = o.args.of(prepared);
    try {
      const info = await sourceFor(prepared, s, args, o.renderer);
      if (info === undefined || info.code === '') return;
      details.replaceChildren(
        h('summary', uiLang(), t('Show code')),
        copyButton(info.code),
        h('pre', {}, highlightInto(h('code', { class: `language-${info.language}` }), info.code)),
      );
      el.append(details);
    } catch (error) {
      console.error(error);
    }
  };
}

/** Renders the docs page and returns a cleanup function that unmounts every story. */
export async function renderDocs(options: DocsOptions): Promise<() => void> {
  const o: DocsPage = { ...options, args: createDocsArgs(options.edits) };
  const page = h('article', { class: css['docs'] }, header(o));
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
    if (i === 0) page.append(h('h2', { 'data-slug': 'Primary', ...uiLang() }, t('Primary')));
    if (i === 1) page.append(h('h2', { 'data-slug': 'Stories', ...uiLang() }, t('Stories')));
    page.append(s.el);
    if (i === 0) page.append(storyControls({ ...o, mod: s.mod }, s.prepared));
  });
  slugHeadings(page, createSlugger());
  const toc = tocParameters(o.preview, csfMeta(o.mod));
  const stopToc = toc === undefined ? undefined : addTableOfContents(page, toc);

  const mounted = await mountStories(sections.map((s) => ({ page: o, section: s })));
  return () => {
    o.args.stop();
    stopToc?.();
    for (const m of mounted) {
      o.renderer.unmount(m.mount);
      void m.cleanup();
    }
  };
}
