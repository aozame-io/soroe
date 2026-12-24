/** What a thing says beside its text. In a `.drawio` file these are attributes of the `object` around its cell. */
import type { About, Datum } from '../model';
import type { XmlElement } from './xml';

/** Those that are no data of the one who draws: ours to read, or only for diagrams.net. */
const RESERVED = new Set([
  'id',
  'label',
  'link',
  'tooltip',
  'placeholders',
  'placeholder',
  'tags',
  'styleRules',
  'xmlns',
]);
const FIRST = String.raw`A-Z_a-z\u{C0}-\u{D6}\u{D8}-\u{F6}\u{F8}-\u{2FF}\u{370}-\u{37D}\u{37F}-\u{1FFF}\u{200C}\u{200D}\u{2070}-\u{218F}\u{2C00}-\u{2FEF}\u{3001}-\u{D7FF}\u{F900}-\u{FDCF}\u{FDF0}-\u{FFFD}\u{10000}-\u{EFFFF}`;
/** A name as XML has it. Without `:`, which needs a declaration: diagrams.net would not open the file. */
const NAME = new RegExp(
  `^[${FIRST}][${FIRST}\\-.0-9\\u{B7}\\u{300}-\\u{36F}\\u{203F}\\u{2040}]*$`,
  'u',
);
/** Whether something can be kept by this name: it has to be one that an attribute can have. */
export const isDataName = (name: string): boolean => NAME.test(name) && !RESERVED.has(name);

export function aboutOf(around: XmlElement | undefined): About {
  if (around === undefined) return {};
  const { link, tooltip, placeholders } = around.attrs;
  const data = Object.entries(around.attrs).flatMap(([name, value]): Datum[] =>
    isDataName(name) ? [{ name, value }] : [],
  );
  return {
    ...(link === undefined || link === '' ? {} : { link }),
    ...(tooltip === undefined || tooltip === '' ? {} : { tooltip }),
    ...(data.length === 0 ? {} : { data }),
    ...(placeholders === '1' ? { placeholders: true } : {}),
  };
}

const namesIn = (data: About['data'] = []): string => data.map(({ name }) => name).join(' ');

/** The attributes of the element with what a thing says now in place of what it said `before`. */
export function withAboutIn(
  attrs: XmlElement['attrs'],
  before: About,
  now: About,
): Record<string, string> {
  const own: Record<string, string | undefined> = {
    ...(before.link === now.link ? {} : { link: now.link }),
    ...(before.tooltip === now.tooltip ? {} : { tooltip: now.tooltip }),
    ...((before.placeholders ?? false) === (now.placeholders ?? false)
      ? {}
      : { placeholders: now.placeholders === true ? '1' : undefined }),
  };
  const data = (now.data ?? []).map(({ name, value }): [string, string] => [name, value]);
  // While the names are the same each stays where it is in the file
  const kept =
    namesIn(before.data) === namesIn(now.data)
      ? attrs
      : Object.fromEntries(Object.entries(attrs).filter(([name]) => !isDataName(name)));
  return Object.fromEntries(
    Object.entries({ ...kept, ...own, ...Object.fromEntries(data) }).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  );
}
