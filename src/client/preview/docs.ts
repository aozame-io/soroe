/** Auto-generated docs page: description, every story rendered inline, args table, source. */
import { createContext, prepareStory, type CsfModule } from '../../compose';
import type {
  ArgType,
  Args,
  Globals,
  IndexEntry,
  Preview,
  RendererModule,
  StoryIndex,
} from '../../types';

type DocsOptions = {
  mod: CsfModule;
  entry: IndexEntry;
  index: StoryIndex;
  preview: Preview;
  renderer: RendererModule;
  globals: Globals;
  container: HTMLElement;
  withActions: (prepared: ReturnType<typeof prepareStory>, args: Args) => Args;
  onNavigate: (id: string) => void;
}

const h = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: (Node | string | null | undefined)[]
) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const c of children) if (c != null) el.append(c);
  return el;
};

export async function renderDocs(o: DocsOptions): Promise<() => Promise<void>> {
  const { mod, entry, index, preview, renderer, globals, container } = o;
  const meta = mod.default ?? {};
  const docsParams = { ...preview.parameters?.docs, ...meta.parameters?.docs };
  const stories = Object.values(index.entries).filter(
    (e) => e.importPath === entry.importPath && e.type === 'story',
  );
  const mounted: HTMLElement[] = [];

  const page = h('article', { class: 'wc-docs' });
  const titleParts = entry.title.split('/');
  page.append(h('p', { class: 'wc-docs-kicker' }, titleParts.slice(0, -1).join(' / ')));
  page.append(h('h1', {}, titleParts.at(-1)!));
  const description = docsParams.description?.component;
  if (typeof description === 'string') page.append(markdownish(description));
  else if (entry.description !== undefined) page.append(rendered(entry.description));
  container.append(page);

  for (const [i, s] of stories.entries()) {
    const prepared = prepareStory(s.exportName, mod[s.exportName], meta, preview, entry.title, {
      defaultRender: renderer.defaultRender,
    });
    prepared.id = s.id;
    const section = h('section', { class: 'wc-docs-story', id: `anchor--${s.id}` });
    const heading = h('h3', {}, s.name);
    const open = h('a', { href: '#', class: 'wc-docs-open', title: 'Open story' }, 'Open ↗');
    open.addEventListener('click', (e) => {
      e.preventDefault();
      o.onNavigate(s.id);
    });
    if (i === 0) page.append(h('h2', {}, 'Primary'));
    else if (i === 1) page.append(h('h2', {}, 'Stories'));
    section.append(h('div', { class: 'wc-docs-story-head' }, heading, open));
    const storyDesc = prepared.parameters.docs?.description?.story;
    if (typeof storyDesc === 'string') section.append(markdownish(storyDesc));
    else if (s.description !== undefined) section.append(rendered(s.description));
    const canvas = h('div', {
      class: 'wc-docs-canvas',
      'data-layout': prepared.parameters.layout ?? 'padded',
    });
    const mount = h('div', { class: 'wc-docs-mount' });
    canvas.append(mount);
    section.append(canvas);
    const source =
      prepared.parameters.docs?.source?.code ??
      s.source ??
      renderer.sourceSnippet?.(prepared.component, prepared.initialArgs, prepared.name);
    if (source)
      section.append(
        h(
          'details',
          { class: 'wc-docs-source' },
          h('summary', {}, 'Show code'),
          h('pre', {}, h('code', {}, source)),
        ),
      );
    page.append(section);
    if (i === 0) page.append(argsTable(prepared.argTypes, prepared.initialArgs));

    if (prepared.parameters.docs?.disable) {
      section.remove();
      continue;
    }
    const context = createContext(
      prepared,
      o.withActions(prepared, prepared.initialArgs),
      globals,
      mount,
      'docs',
    );
    try {
      if (prepared.loaders.length > 0)
        (context as any).loaded = Object.assign(
          {},
          ...(await Promise.all(prepared.loaders.map((l) => l(context)))),
        );
      await renderer.render(() => prepared.unboundStoryFn(context), mount, context);
      mounted.push(mount);
    } catch (error) {
      mount.append(h('pre', { class: 'wc-docs-error' }, (error as Error).message));
    }
  }

  return async () => {
    for (const el of mounted) await renderer.unmount(el);
  };
}

/** HTML produced at index time by Bun.markdown (GFM tag filter on) from the project's own source comments. */
function rendered(html: string): HTMLElement {
  const wrap = h('div', { class: 'wc-docs-desc' });
  wrap.innerHTML = html;
  return wrap;
}

function argsTable(argTypes: Record<string, ArgType>, args: Args): HTMLElement {
  const rows = Object.entries(argTypes).filter(([, at]) => !at.table?.disable);
  if (rows.length === 0) return h('div');
  const table = h('table', { class: 'wc-args-table' });
  table.append(
    h(
      'thead',
      {},
      h('tr', {}, h('th', {}, 'Name'), h('th', {}, 'Description'), h('th', {}, 'Default')),
    ),
  );
  const body = h('tbody');
  for (const [key, at] of rows) {
    const type =
      at.table?.type?.summary ??
      (at.options
        ? at.options.map((o) => JSON.stringify(o)).join(' | ')
        : typeof at.type === 'string'
          ? at.type
          : at.type?.name);
    const def =
      at.table?.defaultValue?.summary ??
      (args[key] === undefined
        ? '—'
        : typeof args[key] === 'function'
          ? 'fn()'
          : JSON.stringify(args[key]));
    body.append(
      h(
        'tr',
        {},
        h(
          'td',
          {},
          h('code', {}, key),
          at.type && typeof at.type === 'object' && at.type.required
            ? h('span', { class: 'wc-required' }, '*')
            : null,
        ),
        h(
          'td',
          {},
          at.description ?? '',
          type ? h('div', { class: 'wc-type' }, h('code', {}, type)) : null,
        ),
        h('td', {}, h('code', {}, def)),
      ),
    );
  }
  table.append(body);
  return h('div', { class: 'wc-args-wrap' }, table);
}

/** Tiny safe markdown: paragraphs, `code`, **bold**, [links](https://...). */
function markdownish(text: string): HTMLElement {
  const wrap = h('div', { class: 'wc-docs-desc' });
  for (const para of text.trim().split(/\n{2,}/)) {
    const p = h('p');
    const re = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
    let last = 0;
    for (const m of para.matchAll(re)) {
      p.append(para.slice(last, m.index));
      const tok = m[0];
      if (tok.startsWith('`')) p.append(h('code', {}, tok.slice(1, -1)));
      else if (tok.startsWith('**')) p.append(h('strong', {}, tok.slice(2, -2)));
      else {
        const [, label, href] = /\[([^\]]+)\]\(([^)]+)\)/.exec(tok)!;
        p.append(h('a', { href: href, target: '_blank', rel: 'noopener' }, label));
      }
      last = m.index + tok.length;
    }
    p.append(para.slice(last));
    wrap.append(p);
  }
  return wrap;
}
