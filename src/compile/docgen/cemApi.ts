/** Storybook 11's `apiDescription` of a custom element, for the AI manifests. */
import {
  attributeOf,
  elementApi,
  firstOf,
  nonEmpty,
  parametersText,
  typeText,
  type CemDeclaration,
  type CemItem,
} from '../../shared/docgen/cem';

type Doc = {
  text?: string | undefined;
  deprecated?: string | undefined;
  default?: string | undefined;
};

function docOf(sources: readonly (CemItem | undefined)[]): Doc {
  const items = sources.filter((s) => s !== undefined);
  const value = firstOf(items, (s) => s.default);
  return {
    text: firstOf(items, (s) => nonEmpty(s.description) ?? nonEmpty(s.summary)),
    deprecated: firstOf(items, (s) => {
      if (s.deprecated === undefined || s.deprecated === false) return undefined;
      return typeof s.deprecated === 'string' ? s.deprecated : '';
    }),
    default:
      value === undefined || value === 'undefined'
        ? undefined
        : value.replaceAll(/\s*\n\s*/gu, ' ').trim(),
  };
}

function comment(doc: Doc): string[] {
  const text = (doc.text ?? '').replaceAll('*/', String.raw`*\/`);
  const lines = [
    ...(text === '' ? [] : text.split('\n')),
    ...(text !== '' && doc.deprecated !== undefined ? [''] : []),
    ...(doc.deprecated === undefined ? [] : `@deprecated ${doc.deprecated}`.trim().split('\n')),
  ];
  if (lines.length === 0) return [];
  if (lines.length === 1) return [`  /** ${lines[0] ?? ''} */`];
  return ['  /**', ...lines.map((l) => (l.trim() === '' ? '   *' : `   * ${l}`)), '   */'];
}

const key = (name: string): string =>
  /^[A-Za-z_$][\w$]*$/u.test(name) ? name : `'${name.replaceAll("'", String.raw`\'`)}'`;
const withDefault = (doc: Doc): string => (doc.default === undefined ? '' : ` = ${doc.default}`);

function listItem(name: string, item: CemItem): string {
  const doc = docOf([item]);
  const deprecated =
    doc.deprecated === undefined
      ? ''
      : ` Deprecated${doc.deprecated === '' ? '' : `: ${doc.deprecated}`}.`;
  return `- ${name}${doc.text === undefined ? '' : `: ${doc.text}`}${doc.default === undefined ? '' : ` Default: ${doc.default}.`}${deprecated}`;
}

const list = (title: string, lines: string[]): string[] =>
  lines.length === 0 ? [] : [[`## ${title}`, '', ...lines].join('\n')];

/** Storybook's `apiDescription` of a custom element: TypeScript types and lists, as Markdown. */
export function cemApiDescription(d: CemDeclaration): string | undefined {
  const api = elementApi(d);
  const prefix = d.name.replaceAll(/\W+/gu, '');
  const types = (title: string, lines: string[]): string[] =>
    lines.length === 0
      ? []
      : [
          [
            `## ${title}`,
            '',
            '```',
            `export type ${prefix}${title} = {`,
            ...lines,
            '}',
            '```',
          ].join('\n'),
        ];
  const parts = [
    ...types(
      'Attributes',
      api.attributes.flatMap(({ attribute, field }) => {
        const doc = docOf([field, attribute]);
        const type = typeText(field) ?? typeText(attribute) ?? 'string';
        const property =
          field === undefined || field.name === attribute.name ? '' : ` // property: ${field.name}`;
        return [
          ...comment(doc),
          `  ${key(attribute.name)}?: ${type}${withDefault(doc)};${property}`,
        ];
      }),
    ),
    ...types(
      'Properties',
      api.fields
        .filter((f) => attributeOf(f, api) === undefined)
        .flatMap((f) => {
          const doc = docOf([f]);
          const type = typeText(f) ?? 'unknown';
          const name = f.readonly === true ? `readonly ${key(f.name)}` : `${key(f.name)}?`;
          const lines = comment(doc);
          lines.push(`  ${name}: ${type}${withDefault(doc)};`);
          return lines;
        }),
    ),
    ...types(
      'Events',
      api.events.flatMap((e) => [
        ...comment(docOf([e])),
        `  ${key(e.name)}: ${typeText(e) ?? 'Event'};`,
      ]),
    ),
    ...types(
      'Methods',
      api.methods.flatMap((m) => [
        ...comment(docOf([m])),
        `  ${key(m.name)}(${parametersText(m)}): ${m.return?.type?.text ?? 'void'};`,
      ]),
    ),
    ...list(
      'Slots',
      api.slots.map((s) => listItem(s.name === '' ? 'default' : s.name, s)),
    ),
    ...list(
      'CSS Custom Properties',
      api.cssProperties.map((p) => {
        const syntax = p.syntax ?? typeText(p);
        return listItem(`${p.name}${syntax === undefined ? '' : ` \`${syntax}\``}`, p);
      }),
    ),
    ...list(
      'CSS Parts',
      api.cssParts.map((p) => listItem(p.name, p)),
    ),
    ...list(
      'CSS States',
      api.cssStates.map((s) => listItem(s.name, s)),
    ),
  ];
  return parts.length === 0 ? undefined : parts.join('\n\n');
}
