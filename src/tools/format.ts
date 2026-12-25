/**
 * The Markdown the docs tools print. Same layout as Storybook 11's docs tools (its CLI and
 * `@storybook/mcp`), so agents and skills written for those read soroe's output the same way.
 */
import { isRecord } from '../guards';
import { docsSummary } from '../manifest/text';
import { privateNotice, type Listing } from './docsSources';
import type { Catalog, Component, DocEntry, Story, Subcomponent } from './load';

/** Stories with code shown in full by `docs show`; the others are listed by name and id. */
const SHOWN_STORIES = 3;
const SUMMARY_LENGTH = 90;
/** Tags printed before the description; tags the listing or snippets already carry are skipped. */
const TOP_TAGS = new Set(['deprecated']);
const SKIPPED_TAGS = new Set(['ignore', 'desc', 'description', 'describe', 'summary', 'import']);

type Prop = {
  description?: string | undefined;
  type?: string | undefined;
  defaultValue?: string | undefined;
  required?: boolean | undefined;
};
type Props = { props: [string, Prop][]; typeParams?: string | undefined };

const cut = (s: string, n = SUMMARY_LENGTH): string => (s.length > n ? `${s.slice(0, n)}...` : s);
const text = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);

function shortText(item: {
  summary?: string | undefined;
  description?: string | undefined;
}): string | undefined {
  if (item.summary !== undefined && item.summary !== '') return item.summary;
  if (item.description !== undefined && item.description !== '') return cut(item.description);
  return undefined;
}

/** A react-docgen-typescript / component-meta type: the enum members, else its raw text or name. */
function typeOf(type: unknown): string | undefined {
  if (!isRecord(type)) return undefined;
  const members = Array.isArray(type['value'])
    ? type['value'].map((m) => (isRecord(m) ? text(m['value']) : undefined))
    : [];
  if (members.length > 0 && members.every((m) => m !== undefined)) return members.join(' | ');
  return text(type['raw']) ?? text(type['name']);
}

function docgenProps(c: Subcomponent): Props | undefined {
  const doc = c['reactDocgenTypescript'] ?? c['reactComponentMeta'];
  if (!isRecord(doc)) return undefined;
  const props = isRecord(doc['props']) ? doc['props'] : {};
  const typeParams = text(doc['typeParams']);
  return {
    typeParams: typeParams === '' ? undefined : typeParams,
    props: Object.entries(props).map(([name, p]): [string, Prop] => {
      if (!isRecord(p)) return [name, {}];
      const declared = isRecord(p['type']) ? text(p['type']['declared']) : undefined;
      const description = text(p['description']);
      return [
        name,
        {
          description: description === '' ? undefined : description,
          type:
            typeParams !== undefined && declared !== undefined && declared !== ''
              ? declared
              : typeOf(p['type']),
          defaultValue: isRecord(p['defaultValue']) ? text(p['defaultValue']['value']) : undefined,
          required: typeof p['required'] === 'boolean' ? p['required'] : undefined,
        },
      ];
    }),
  };
}

function tagLines(
  tags: Record<string, string[]> | undefined,
  keep: (tag: string) => boolean,
): string[] {
  const out: string[] = [];
  Object.entries(tags ?? {}).forEach(([tag, values]) => {
    if (!keep(tag)) return;
    const label = tag.charAt(0).toUpperCase() + tag.slice(1);
    const described = values.filter((v) => v.trim() !== '');
    (described.length > 0 ? described : ['']).forEach((value) => {
      const [first = '', ...rest] = value.trim().split('\n');
      out.push(
        first === '' ? `> **${label}**` : `> **${label}:** ${first}`,
        ...rest.map((line) => (line === '' ? '>' : `> ${line}`)),
      );
    });
  });
  if (out.length > 0) out.push('');
  return out;
}

const isTop = (tag: string): boolean => TOP_TAGS.has(tag);
const isOther = (tag: string): boolean =>
  !TOP_TAGS.has(tag) && tag !== 'example' && !SKIPPED_TAGS.has(tag);

function exampleLines(tags: Record<string, string[]> | undefined): string[] {
  return (tags?.['example'] ?? []).flatMap((e) => ['**Example:**', '```', e, '```', '']);
}

function propsLines(doc: Props | undefined, title = '## Props', typeName = 'Props'): string[] {
  if (doc === undefined || doc.props.length === 0) return [];
  const params = doc.typeParams === undefined ? '' : `<${doc.typeParams}>`;
  const out = [title, '', '```', `export interface ${typeName}${params} {`];
  doc.props.forEach(([name, p]) => {
    if (p.description !== undefined) {
      if (p.description.includes('\n')) out.push('  /**', `    ${p.description}`, '  */');
      else out.push(`  /** ${p.description} */`);
    }
    const optional = p.required === false ? '?' : '';
    const fallback = p.defaultValue === undefined ? '' : ` = ${p.defaultValue}`;
    out.push(`  ${name}${optional}: ${p.type ?? 'any'}${fallback};`);
  });
  out.push('}', '```', '');
  return out;
}

/** Headings of up to 4 `#` made two levels deeper, except in code blocks. */
function deeper(markdown: string): string {
  let fenced = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (/^\s*(?:```|~~~)/u.test(line)) fenced = !fenced;
      return fenced ? line : line.replace(/^(?=#{1,4} )/u, '##');
    })
    .join('\n');
}

function subcomponentLines(subs: Record<string, Subcomponent> | undefined): string[] {
  const all = Object.values(subs ?? {});
  if (all.length === 0) return [];
  const out = ['## Subcomponents', ''];
  all.forEach((c) => {
    out.push(`### ${c.name}`, '', ...tagLines(c.jsDocTags, isTop));
    [c.summary, c.description].forEach((said) => {
      if (said !== undefined && said !== '') out.push(said, '');
    });
    out.push(...tagLines(c.jsDocTags, isOther), ...exampleLines(c.jsDocTags));
    if (c.import !== undefined && c.import !== '') out.push('```', c.import, '```', '');
    if (c.error !== undefined)
      out.push(`Error: ${c.error.name}`, '', '```', c.error.message, '```', '');
    else if (c.apiDescription !== undefined && c.apiDescription !== '')
      out.push(deeper(c.apiDescription), '');
    else
      out.push(
        ...propsLines(docgenProps(c), '#### Props', `${c.name.replaceAll(/\W+/gu, '')}Props`),
      );
  });
  return out;
}

function storyCode(story: Story, importText: string | undefined): string[] {
  const out: string[] = [];
  if (story.description !== undefined && story.description !== '') out.push(story.description, '');
  out.push('```');
  if (importText !== undefined && importText !== '') out.push(importText, '');
  out.push(story.snippet ?? '', '```');
  return out;
}

function storyLines(c: Component, documented: boolean, showStory: string): string[] {
  if (c.stories.length === 0) return [];
  const out = ['## Stories', ''];
  const withCode = c.stories.filter((s) => s.snippet !== undefined && s.snippet !== '');
  const shown = documented ? withCode.slice(0, SHOWN_STORIES) : withCode;
  shown.forEach((s) => {
    out.push(`### ${s.name}`, '');
    if (s.id !== undefined) out.push(`Story ID: ${s.id}`, '');
    out.push(...storyCode(s, c.import), '');
  });
  const rest = c.stories.filter((s) => !shown.includes(s));
  if (rest.length === 0) return out;
  if (shown.length > 0) out.push('### Other Stories', '');
  out.push(`Get the code of one of these stories with the ${showStory} tool and its story ID.`, '');
  rest.forEach((s) => {
    const label = s.id === undefined ? s.name : `${s.name} (${s.id})`;
    const short = shortText(s);
    out.push(`- ${label}${short === undefined ? '' : `: ${short}`}`);
  });
  out.push('');
  return out;
}

/** `docs show` for a component: description, props (or the API text), stories, attached docs. */
export function formatComponent(c: Component, showStory: string): string {
  const props = docgenProps(c);
  const tags =
    c.jsDocTags !== undefined && Object.keys(c.jsDocTags).length > 0 ? c.jsDocTags : undefined;
  const out = [`# ${c.name}`, '', `ID: ${c.id}`, '', ...tagLines(tags, isTop)];
  if (c.description !== undefined && c.description !== '') out.push(c.description, '');
  out.push(...tagLines(tags, isOther), ...exampleLines(tags));
  const api = c.apiDescription ?? '';
  if (api === '') out.push(...propsLines(props));
  else out.push(api, '');
  out.push(...subcomponentLines(c.subcomponents));
  const documented = api !== '' || (props !== undefined && props.props.length > 0);
  out.push(...storyLines(c, documented, showStory));
  const pages = Object.values(c.docs ?? {}).filter((d) => (d.content ?? '').trim() !== '');
  if (pages.length > 0) {
    out.push('## Docs', '');
    pages.forEach((d) => {
      out.push(`### ${d.name}`, '', d.content ?? '', '');
    });
  }
  return out.join('\n').trim();
}

/** `docs show` for a docs page: its title and source. */
export function formatDoc(d: DocEntry): string {
  return `# ${d.title ?? d.name}\n\n${d.content ?? ''}`;
}

/** `docs show-story`: one story's code, with the component's import. */
export function formatStory(c: Component, s: Story): string {
  const out = [`# ${c.name} - ${s.name}`, ''];
  if (s.snippet !== undefined && s.snippet !== '')
    return [...out, ...storyCode(s, c.import)].join('\n').trim();
  if (s.id !== undefined) out.push(`Story ID: ${s.id}`, '');
  if (s.description !== undefined && s.description !== '') out.push(s.description, '');
  out.push('No code snippet was extracted for this story.');
  return out.join('\n').trim();
}

const NO_ENTRIES =
  'No components or docs entries found. A component is listed here once it has a story.';

function componentLines(components: Component[], withStoryIds: boolean): string[] {
  return components.flatMap((c) => {
    const short = shortText(c);
    const parts = c.subcomponentNames ?? [];
    const lines = [
      `- ${c.name} (${c.id})${short === undefined ? '' : `: ${short}`}`,
      ...(parts.length === 0 ? [] : [`  - with ${parts.join(', ')}`]),
    ];
    if (!withStoryIds) return lines;
    return [
      ...lines,
      ...c.stories.map((s) => `  - ${s.name}${s.id === undefined ? '' : ` (${s.id})`}`),
    ];
  });
}

const docLines = (docs: DocEntry[]): string[] =>
  docs.map((d) => {
    const short = d.summary ?? docsSummary(d.content ?? '');
    return `- ${d.title ?? d.name} (${d.id})${short === undefined ? '' : `: ${short}`}`;
  });

/** `docs list`: every component (and its stories, when asked) and docs page, with its id. */
export function formatList({ components, docs }: Catalog, withStoryIds: boolean): string {
  if (components.length === 0 && docs.length === 0) return NO_ENTRIES;
  const own = ['# Components', '', ...componentLines(components, withStoryIds)];
  return [...own, '', '# Docs', '', ...docLines(docs)].join('\n').trim();
}

const section = (title: string, lines: string[]): string[] =>
  lines.length === 0 ? [] : [`## ${title}`, '', ...lines, ''];

/** `docs list` of a catalog that composes others: the same for each source, under its title and id. */
export function formatSources(listings: Listing[], withStoryIds: boolean): string {
  const out = listings.flatMap((listing) => {
    const head = [`# ${listing.source.title}`, `id: ${listing.source.id}`, ''];
    if ('error' in listing) return [...head, `error: ${listing.error}`, ''];
    if ('privateAt' in listing) return [...head, privateNotice(listing.privateAt), ''];
    const { components, docs } = listing.catalog;
    if (components.length === 0 && docs.length === 0) return [...head, NO_ENTRIES, ''];
    return [
      ...head,
      ...section('Components', componentLines(components, withStoryIds)),
      ...section('Docs', docLines(docs)),
    ];
  });
  return out.join('\n').trim();
}
