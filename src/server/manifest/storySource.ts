/** A story's args and render function as written, read from the story file's text. */
import { objectMembers, topLevelProps, type ObjectMember } from '../../shared/csf/csfObject';
import { extractMetaSource, extractStorySource, storyObject } from '../../shared/csf/csfSource';
import { matching } from '../../shared/docgen/source';

/** Prettier's default line width, which Storybook's snippets are formatted to. */
export const WIDTH = 80;

export type Arg = { key: string; value: string };

const STRING = /^(?<q>['"])(?<s>(?:\\.|(?!\k<q>)[^\\])*)\k<q>$/u;

/** The text of a plain string literal (`'a'`, `"b"`), or undefined. */
export function stringValue(raw: string): string | undefined {
  const g = STRING.exec(raw)?.groups;
  if (g === undefined) return undefined;
  const s = g['s'] ?? '';
  return s.includes('\\') ? undefined : s;
}

/** The text of a string literal with its escapes read (`'it\'s'` → `it's`), or undefined. */
export function stringText(raw: string): string | undefined {
  const g =
    /^(?:(?<q>['"])(?<s>(?:\\[\s\S]|(?!\k<q>)[^\\\n])*)\k<q>|`(?<t>(?:\\[\s\S]|(?!\$\{)[^`\\])*)`)$/u.exec(
      raw,
    )?.groups;
  const text = g?.['s'] ?? g?.['t'];
  const escapes: Record<string, string> = { n: '\n', t: '\t', r: '\r', '\n': '' };
  return text?.replaceAll(
    /\\(?:u(?<hex>[\da-f]{4})|(?<c>[\s\S]))/giu,
    (_m, hex: string | undefined, c: string) =>
      hex === undefined ? (escapes[c] ?? c) : String.fromCodePoint(Number.parseInt(hex, 16)),
  );
}

/**
 * The story's args in order: the meta's, then the story's (a key the meta has keeps its place).
 * `...Other.args` of another story of the file is followed; other spreads can't be read.
 */
export function storyArgs(code: string, exportName: string): { args: Arg[]; unresolved: string[] } {
  const merged = new Map<string, string>();
  const unresolved: string[] = [];
  const add = (members: ObjectMember[], seen: Set<string>): void => {
    members.forEach((m) => {
      if ('key' in m && m.method === true) {
        unresolved.push(m.value);
        return;
      }
      if ('key' in m) {
        merged.set(m.key, m.value);
        return;
      }
      const other = /^(?<name>[A-Za-z_$][\w$]*)\.args$/u.exec(m.spread)?.groups?.['name'];
      const obj = other === undefined ? undefined : storyObject(code, other);
      // a story without `args` has none of its own
      const args = obj === undefined ? undefined : (topLevelProps(obj).get('args') ?? '{}');
      if (other === undefined || seen.has(other) || args?.startsWith('{') !== true) {
        unresolved.push(`...${m.spread}`);
        return;
      }
      add(objectMembers(args), new Set([...seen, other]));
    });
  };
  const metaArgs = topLevelProps(extractMetaSource(code) ?? '{}').get('args');
  if (metaArgs?.startsWith('{') === true) add(objectMembers(metaArgs), new Set());
  const obj = storyObject(code, exportName);
  const args = obj === undefined ? undefined : topLevelProps(obj).get('args');
  if (args?.startsWith('{') === true) add(objectMembers(args), new Set([exportName]));
  return { args: [...merged].map(([key, value]) => ({ key, value })), unresolved };
}

/** The story's own `render` (or the meta's), or a function story's body, as written. */
export function customRender(code: string, exportName: string): string | undefined {
  const obj = storyObject(code, exportName);
  if (obj === undefined) {
    // `export const Primary = () => <Button />` (CSF 2)
    const src = extractStorySource(code, exportName);
    const fn = src === undefined ? undefined : /[=]\s*(?<fn>[\s\S]+?);?\s*$/u.exec(src);
    return fn?.groups?.['fn'];
  }
  return (
    topLevelProps(obj).get('render') ?? topLevelProps(extractMetaSource(code) ?? '{}').get('render')
  );
}

/**
 * `render: (args) => …` as written, its lines moved left so that the last one (the closing
 * bracket) starts the line, as if it were not inside the story object.
 */
export function asFunction(render: string): string {
  const method = /^(?<async>async\s+)?(?!function\b)[\w$]+\s*(?=\()/u.exec(render);
  // `render(args) { … }`
  const params = method === null ? -1 : matching(render, method[0].length);
  if (method !== null && /^\s*\{/u.test(render.slice(params + 1)))
    return asFunction(
      `${method.groups?.['async'] ?? ''}${render.slice(method[0].length, params + 1)} =>${render.slice(params + 1)}`,
    );
  const lines = render.split('\n');
  const last = /^[ \t]*/u.exec(lines.at(-1) ?? '')?.[0].length ?? 0;
  const text = [
    lines[0] ?? '',
    ...lines.slice(1).map((l) => l.slice(Math.min(last, /^[ \t]*/u.exec(l)?.[0].length ?? 0))),
  ].join('\n');
  return text;
}
