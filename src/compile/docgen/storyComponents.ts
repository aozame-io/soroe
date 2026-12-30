/**
 * Which component a story file documents, as Storybook's docgen picks it: the meta's `component`,
 * else the JSX component (imported, not declared in the file) whose name the title contains,
 * preferring the outermost one. Read from the source text.
 */
import { relative } from 'node:path';

import { matching, skipTrivia } from '../../shared/docgen/source';

type Binding = { spec: string; imported: string };

export type StoryComponents = {
  /** Local name → where it is imported from. */
  bindings: Map<string, Binding>;
  component?: string | undefined;
  /** The meta's `subcomponents`: the name each is given there, and its local name (`{ One: B }`). */
  subcomponents: { name: string; local: string }[];
  title?: string | undefined;
  /** The capitalized JSX element names the file uses. */
  jsx: Set<string>;
  /** JSX component name → how deep its outermost use is nested (0: not inside other JSX). */
  depths: () => Map<string, number>;
};

const IMPORT =
  /\bimport\s+(?!type\b)(?<what>[\w$]+\s*,?\s*(?:\{[^}]*\})?|\{[^}]*\})\s*from\s*['"](?<spec>[^'"]+)['"]/gu;

function importBindings(src: string): Map<string, Binding> {
  const out = new Map<string, Binding>();
  [...src.matchAll(IMPORT)].forEach((m) => {
    const spec = m.groups?.['spec'] ?? '';
    const what = m.groups?.['what'] ?? '';
    const def = /^(?<id>[\w$]+)/u.exec(what)?.groups?.['id'];
    if (def !== undefined) out.set(def, { spec, imported: 'default' });
    const named = /\{(?<list>[^}]*)\}/u.exec(what)?.groups?.['list'] ?? '';
    named.split(',').forEach((item) => {
      const [imported = '', local = imported] = item
        .replace(/^\s*type\s+/u, '')
        .split(/\s+as\s+/u)
        .map((s) => s.trim());
      if (local !== '' && !/^\s*type\s/u.test(item)) out.set(local, { spec, imported });
    });
  });
  return out;
}

/** Index of the `>` that ends the tag whose attributes start at `i` (`{…}` values skipped). */
function tagEnd(src: string, i: number): number {
  let j = i;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over `{…}`, strings and comments
  while (j < src.length && src[j] !== '>') {
    const skipped = skipTrivia(src, j);
    if (skipped === j) {
      j = src[j] === '{' ? matching(src, j) + 1 : j + 1;
    } else {
      j = skipped;
    }
  }
  return j;
}

/** Nesting depth of each capitalized JSX element's outermost use. */
function jsxDepths(src: string): Map<string, number> {
  const out = new Map<string, number>();
  const stack: boolean[] = [];
  const tag = /^<(?<close>\/)?(?<name>[A-Za-z][\w$.:-]*)?/u;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over strings and comments
  for (let i = 0; i < src.length; i += 1) {
    const skipped = skipTrivia(src, i);
    if (skipped !== i) {
      i = skipped - 1;
      continue;
    }
    if (src[i] !== '<') continue;
    const m = tag.exec(src.slice(i, i + 80));
    // `a < b`, generics: not JSX
    if (
      m === null ||
      (m.groups?.['name'] === undefined && src[i + 1] !== '>' && src[i + 1] !== '/')
    )
      continue;
    const name = m.groups?.['name'] ?? '';
    if (m.groups?.['close'] !== undefined) {
      stack.pop();
      continue;
    }
    // as Storybook counts: elements that wrap it, fragments (`<>`) not
    const depth = stack.filter(Boolean).length;
    if (/^[A-Z]/u.test(name) && (out.get(name) ?? Infinity) > depth) out.set(name, depth);
    // a self-closing element doesn't open a level
    const end = tagEnd(src, i + 1);
    if (src[end - 1] !== '/') stack.push(name !== '');
  }
  return out;
}

const SUBCOMPONENTS = /\bsubcomponents\s*:\s*(?:\{(?<list>[^}]*)\}|(?<ref>[\w$]+))/u;
const COMMENTS = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/gu;
const SUBCOMPONENT =
  /^(?:(?<q>['"]?)(?<name>[^'":]+)\k<q>\s*:\s*)?(?<local>[\w$.]+)(?:\s+as\s[\s\S]*)?$/u;

/** What `subcomponents: { A, One: B }` names, or the object of the file it points at. */
function declaredSubcomponents(src: string): StoryComponents['subcomponents'] {
  const { list, ref } = SUBCOMPONENTS.exec(src)?.groups ?? {};
  const body =
    ref === undefined
      ? list
      : new RegExp(
          String.raw`\bconst\s+${ref.replaceAll('$', String.raw`\$`)}\b[^={]*=\s*\{(?<list>[^}]*)\}`,
          'u',
        ).exec(src)?.groups?.['list'];
  return (body ?? '')
    .replaceAll(COMMENTS, '')
    .split(',')
    .flatMap((item) => {
      const { name, local } = SUBCOMPONENT.exec(item.trim())?.groups ?? {};
      return local === undefined || local.startsWith('...') ? [] : [{ name: name ?? local, local }];
    });
}

export function storyComponents(src: string): StoryComponents {
  const component = /\bcomponent\s*:\s*(?<c>[\w$.]+)/u.exec(src)?.groups?.['c'];
  const title = /\btitle\s*:\s*(?<q>['"`])(?<t>[^'"`]*)\k<q>/u.exec(src)?.groups?.['t'];
  return {
    bindings: importBindings(src),
    component,
    subcomponents: declaredSubcomponents(src),
    title,
    jsx: new Set([...src.matchAll(/<(?<n>[A-Z][\w$.]*)/gu)].map((m) => m.groups?.['n'] ?? '')),
    depths: () => jsxDepths(src),
  };
}

/** Storybook's findMatchingComponent: the meta's component, else the best title match. */
export function mainComponent(found: StoryComponents, fallbackTitle: string): string | undefined {
  if (found.component !== undefined) return found.component;
  const title = (found.title ?? fallbackTitle).replaceAll(/\s+/gu, '');
  const matches = [...found.jsx]
    .filter((name) => found.bindings.has(name.split('.')[0] ?? ''))
    .toSorted((a, b) => a.localeCompare(b))
    .filter((name) => {
      // `Radio.Group` matches by its import too (a title "Radio")
      const local = name.split('.')[0] ?? '';
      const b = found.bindings.get(local);
      return (
        title.includes(name) ||
        title.includes(local) ||
        (b !== undefined && b.imported !== 'default' && title.includes(b.imported))
      );
    });
  let best = matches[0];
  // nesting only decides between several matches (reading it is the costly part)
  if (matches.length < 2) return best;
  const depth = found.depths();
  // oxlint-disable-next-line no-restricted-syntax -- the first one that wraps the rest wins, over the shallowest
  for (const cur of matches) {
    if (depth.get(cur) === 0) return cur;
    if ((depth.get(cur) ?? Infinity) < (depth.get(best ?? '') ?? Infinity)) best = cur;
  }
  return best;
}

type StoryText = {
  src: string;
  /** What it imports, as written (`./Button`). */
  imports: string[];
  found: StoryComponents;
  main?: string | undefined;
};

/** `<T>(x: T) => x` and `<T>x` are TypeScript in a `.ts` file, and the start of a tag in a `.tsx` one. */
const typescript = new Bun.Transpiler({ loader: 'ts' });
const withTags = new Bun.Transpiler({ loader: 'tsx' });

/** By file: a build asks twice, for the docgen modules and for the manifests. */
const storyTexts = new Map<string, StoryText>();

/** What the text of the story file `story` says of the components it shows. */
export async function readStory(root: string, story: string): Promise<StoryText> {
  const src = await Bun.file(story).text();
  const known = storyTexts.get(story);
  if (known?.src === src) return known;
  const found = storyComponents(src);
  const rel = relative(root, story).replace(/(?:\.(?:story|stories))?\.[^.]+$/u, '');
  const transpiler = /\.[cm]?ts$/u.test(story) ? typescript : withTags;
  const imports = [...new Set(transpiler.scanImports(src).map((i) => i.path))];
  const read = { src, imports, found, main: mainComponent(found, rel) };
  storyTexts.set(story, read);
  return read;
}
