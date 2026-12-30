/**
 * What the manifest of a catalog says of a component, as Markdown: for the docs tools
 * (src/server/tools/format.ts), and to compare its docs page with the one of another catalog.
 */
import type { InferOutput } from '#vendor/valibot.js';

import { read } from '../model/read';
import { type Component, loadCatalog, type ManifestReader, type Subcomponent } from './load';
import { PropsModel } from './manifestModel';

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

type Docgen = NonNullable<InferOutput<typeof PropsModel>['props']>[string];

/** A react-docgen-typescript / component-meta type: the enum members, else its raw text or name. */
function typeOf(type: Docgen['type']): string | undefined {
  const members = (type?.value ?? []).map((m) => m.value);
  if (members.length > 0 && members.every((m) => m !== undefined)) return members.join(' | ');
  return type?.raw ?? type?.name;
}

const filled = (text: string | undefined): string | undefined => (text === '' ? undefined : text);

export function docgenProps(c: Subcomponent): Props | undefined {
  const doc = read(PropsModel, c['reactDocgenTypescript'] ?? c['reactComponentMeta']);
  if (doc === undefined) return undefined;
  const { typeParams, props = {} } = doc;
  return {
    typeParams: filled(typeParams),
    props: Object.entries(props).map(([name, p]): [string, Prop] => {
      const declared = typeParams === undefined ? undefined : filled(p.type?.declared);
      return [
        name,
        {
          description: filled(p.description),
          type: declared ?? typeOf(p.type),
          defaultValue: p.defaultValue?.value,
          required: p.required,
        },
      ];
    }),
  };
}

export function tagLines(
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

export const isTop = (tag: string): boolean => TOP_TAGS.has(tag);
export const isOther = (tag: string): boolean =>
  !TOP_TAGS.has(tag) && tag !== 'example' && !SKIPPED_TAGS.has(tag);

export function exampleLines(tags: Record<string, string[]> | undefined): string[] {
  return (tags?.['example'] ?? []).flatMap((e) => ['**Example:**', '```', e, '```', '']);
}

export function propsLines(
  doc: Props | undefined,
  title = '## Props',
  typeName = 'Props',
): string[] {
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

export function subcomponentLines(subs: Record<string, Subcomponent> | undefined): string[] {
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

/** The words, props and code of a component's docs page, in its order. */
function pageOf(c: Component): string {
  const api = c.apiDescription ?? '';
  const out = [
    `# ${c.name}`,
    '',
    ...tagLines(c.jsDocTags, isTop),
    ...(c.description === undefined || c.description === '' ? [] : [c.description, '']),
    ...tagLines(c.jsDocTags, isOther),
    ...exampleLines(c.jsDocTags),
    ...(api === '' ? propsLines(docgenProps(c)) : [api, '']),
    ...subcomponentLines(c.subcomponents),
    ...c.stories.flatMap((story) => [
      `## ${story.name}`,
      '',
      ...(story.description === undefined || story.description === ''
        ? []
        : [story.description, '']),
      ...(story.snippet === undefined || story.snippet === ''
        ? []
        : ['```', story.snippet, '```', '']),
    ]),
  ];
  return `${out.join('\n').trim()}\n`;
}

/** The text of the docs page `id` (`button--docs`) in a catalog; nothing when its manifest has no such component. */
export async function pageText(id: string, reader: ManifestReader): Promise<string | undefined> {
  const [of = id] = id.split('--');
  const { components } = await loadCatalog(reader, {
    stories: false,
    entry: of,
    docsOptional: true,
  });
  const found = components.find((c) => c.id === of);
  return found === undefined ? undefined : pageOf(found);
}
