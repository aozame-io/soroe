/** The descriptions written in a story file's objects: `argTypes` and `parameters.docs`. */
import { topLevelProps } from '../csf/csfObject';
import { extractMetaSource, storyObject } from '../csf/csfSource';

/** `'text'`, `"text"` or a template without `${…}`, also several joined with `+`. */
const STRINGS =
  /^(?:(?:'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\$])*`)\s*(?:\+\s*(?=['"`]))?)+$/u;
const STRING = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/gu;
const ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '' };

function stringOf(raw: string | undefined): string | undefined {
  if (raw === undefined || !STRINGS.test(raw)) return undefined;
  return (raw.match(STRING) ?? [])
    .map((s) => s.slice(1, -1).replaceAll(/\\(?<c>[\s\S])/gu, (_m, c: string) => ESCAPES[c] ?? c))
    .join('');
}

function inside(object: string | undefined, ...path: string[]): string | undefined {
  let raw = object;
  for (const key of path) {
    if (raw?.startsWith('{') !== true) return undefined;
    raw = topLevelProps(raw).get(key);
  }
  return raw;
}

type FileProp = { name: string; description?: string | undefined; hidden: boolean };

export type FileTexts = {
  /** `parameters.docs.subtitle` (or `componentSubtitle`). */
  subtitle?: string | undefined;
  /** `parameters.docs.description.component`. */
  description?: string | undefined;
  /** What the meta says of its props, in `argTypes` and `args`. */
  props: FileProp[];
  /** `parameters.docs.description.story` of an export. */
  story: (exportName: string) => string | undefined;
};

export function fileTexts(code: string): FileTexts {
  const meta = extractMetaSource(code);
  const own = topLevelProps(meta ?? '{}');
  const objectAt = (key: string): ReadonlyMap<string, string> => {
    const raw = own.get(key);
    return topLevelProps(raw?.startsWith('{') === true ? raw : '{}');
  };
  const props = new Map<string, FileProp>();
  for (const name of objectAt('args').keys()) props.set(name, { name, hidden: false });
  for (const [name, raw] of objectAt('argTypes')) {
    props.set(name, {
      name,
      description: stringOf(inside(raw, 'description')),
      hidden: inside(raw, 'table', 'disable') === 'true',
    });
  }
  return {
    subtitle:
      stringOf(inside(meta, 'parameters', 'docs', 'subtitle')) ??
      stringOf(inside(meta, 'parameters', 'componentSubtitle')),
    description: stringOf(inside(meta, 'parameters', 'docs', 'description', 'component')),
    props: [...props.values()],
    // Most files have no such parameter: nothing is parsed for them
    story: (exportName) =>
      /\bdescription\b/u.test(code)
        ? stringOf(
            inside(storyObject(code, exportName), 'parameters', 'docs', 'description', 'story'),
          )
        : undefined,
  };
}
