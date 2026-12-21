/**
 * Static story snippets for the components manifest, read from the story file's text as Storybook
 * 11 writes them (`services/core/story-docs`): a JSX element with the story's args for JSX
 * renderers, a single-file component for Vue. Nothing is executed: args that are not literals are
 * kept as written (JSX) or reported in `warning` (Vue), as Storybook does.
 */
import {
  extractMetaSource,
  extractStorySource,
  objectMembers,
  storyObject,
  topLevelProps,
  type ObjectMember,
} from '../csfSource';

export type StorySnippet = { snippet?: string | undefined; warning?: string | undefined };

/** Prettier's default line width, which Storybook's snippets are formatted to. */
const WIDTH = 80;

type Arg = { key: string; value: string };

const STRING = /^(?<q>['"])(?<s>(?:\\.|(?!\k<q>)[^\\])*)\k<q>$/u;

/** The text of a plain string literal (`'a'`, `"b"`), or undefined. */
function stringValue(raw: string): string | undefined {
  const g = STRING.exec(raw)?.groups;
  if (g === undefined) return undefined;
  const s = g['s'] ?? '';
  return s.includes('\\') ? undefined : s;
}

/**
 * The story's args in order: the meta's, then the story's (a key the meta has keeps its place).
 * `...Other.args` of another story of the file is followed; other spreads can't be read.
 */
export function storyArgs(code: string, exportName: string): { args: Arg[]; unresolved: string[] } {
  const merged = new Map<string, string>();
  const unresolved: string[] = [];
  const add = (members: ObjectMember[], seen: Set<string>): void => {
    for (const m of members) {
      if ('key' in m) {
        merged.set(m.key, m.value);
        continue;
      }
      const other = /^(?<name>[A-Za-z_$][\w$]*)\.args$/u.exec(m.spread)?.groups?.['name'];
      const obj = other === undefined ? undefined : storyObject(code, other);
      // a story without `args` has none of its own
      const args = obj === undefined ? undefined : (topLevelProps(obj).get('args') ?? '{}');
      if (other === undefined || seen.has(other) || args?.startsWith('{') !== true) {
        unresolved.push(`...${m.spread}`);
        continue;
      }
      add(objectMembers(args), new Set([...seen, other]));
    }
  };
  const metaArgs = topLevelProps(extractMetaSource(code) ?? '{}').get('args');
  if (metaArgs?.startsWith('{') === true) add(objectMembers(metaArgs), new Set());
  const obj = storyObject(code, exportName);
  const args = obj === undefined ? undefined : topLevelProps(obj).get('args');
  if (args?.startsWith('{') === true) add(objectMembers(args), new Set([exportName]));
  return { args: [...merged].map(([key, value]) => ({ key, value })), unresolved };
}

/** The story's own `render` (or the meta's), or a function story's body, as written. */
function customRender(code: string, exportName: string): string | undefined {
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
function asFunction(render: string): string {
  const lines = render.split('\n');
  const last = /^[ \t]*/u.exec(lines.at(-1) ?? '')?.[0].length ?? 0;
  const text = [
    lines[0] ?? '',
    ...lines.slice(1).map((l) => l.slice(Math.min(last, /^[ \t]*/u.exec(l)?.[0].length ?? 0))),
  ].join('\n');
  return text;
}

function jsxAttr({ key, value }: Arg): string {
  if (value === 'true') return key;
  const s = stringValue(value);
  if (s !== undefined && !s.includes('"')) return `${key}="${s}"`;
  return `${key}={${value}}`;
}

/** `<Name a b />` laid out as Prettier does: on one line when it fits, else one attribute a line. */
function jsxElement(name: string, args: Arg[], indent: string): string[] {
  const children = args.find((a) => a.key === 'children');
  const attrs = args.filter((a) => a.key !== 'children').map(jsxAttr);
  const text = children === undefined ? undefined : stringValue(children.value);
  const inner =
    children === undefined
      ? undefined
      : text !== undefined && !/[<>{}]/u.test(text)
        ? text
        : `{${children.value}}`;
  const open = [name, ...attrs].join(' ');
  if (inner === undefined) {
    const one = `${indent}<${open} />`;
    if (one.length <= WIDTH && !one.includes('\n')) return [one];
    return [`${indent}<${name}`, ...attrs.map((a) => `${indent}  ${a}`), `${indent}/>`];
  }
  const one = `${indent}<${open}>${inner}</${name}>`;
  if (one.length <= WIDTH && !one.includes('\n')) return [one];
  const head =
    `${indent}<${open}>`.length <= WIDTH
      ? [`${indent}<${open}>`]
      : [`${indent}<${name}`, ...attrs.map((a) => `${indent}  ${a}`), `${indent}>`];
  return [...head, `${indent}  ${inner}`, `${indent}</${name}>`];
}

/** Storybook's JSX snippet of a story: `const Primary = () => <Button label="Save" />;`. */
export function jsxSnippet(
  code: string,
  exportName: string,
  component: string | undefined,
): StorySnippet {
  const render = customRender(code, exportName);
  if (render !== undefined) return { snippet: `const ${exportName} = ${asFunction(render)};` };
  if (component === undefined) return { warning: 'No static snippet: the story has no component.' };
  const { args, unresolved } = storyArgs(code, exportName);
  const head = `const ${exportName} = () =>`;
  const flat = jsxElement(component, args, '');
  const warning =
    unresolved.length === 0
      ? undefined
      : `Incomplete snippet: ${unresolved.map((u) => `\`${u}\``).join(', ')} could not be resolved statically.`;
  if (flat.length === 1 && `${head} ${flat[0] ?? ''};`.length <= WIDTH)
    return { snippet: `${head} ${flat[0] ?? ''};`, warning };
  return { snippet: [`${head} (`, ...jsxElement(component, args, '  '), ');'].join('\n'), warning };
}

/** A literal Vue can bind as written (`:pageSize="5"`), or a value it has to declare in the script. */
function vueLiteral(raw: string): 'inline' | 'declare' | undefined {
  if (/^-?\d+(?:\.\d+)?$/u.test(raw) || raw === 'false' || raw === 'null') return 'inline';
  if (raw.startsWith('[') || raw.startsWith('{')) {
    // arrays and objects of literals only: identifiers and calls inside can't be resolved
    const stripped = raw.replaceAll(/(['"])(?:\\.|(?!\1)[^\\])*\1/gu, '""');
    return /[A-Za-z_$][\w$]*\s*(?:\(|[,\]}]|$)/u.test(
      stripped.replaceAll(/(?:true|false|null)\b/gu, '0'),
    )
      ? undefined
      : 'declare';
  }
  return undefined;
}

/**
 * Storybook's Vue snippet: a `<script setup>` that imports the component (and declares array and
 * object args), and a `<template>` with the args as attributes, sorted by name. Args that are not
 * literals are left out and named in `warning`; with none left, there is no snippet.
 */
export function vueSnippet(
  code: string,
  exportName: string,
  component: { name: string; from: string } | undefined,
): StorySnippet {
  if (customRender(code, exportName) !== undefined)
    return { warning: 'No static snippet: the story has its own render function.' };
  if (component === undefined) return { warning: 'No static snippet: the story has no component.' };
  const { args, unresolved } = storyArgs(code, exportName);
  const attrs: [string, string][] = [];
  const consts: string[] = [];
  const skipped = [...unresolved];
  // the warning names the args in the order they are written, the attributes are sorted
  for (const { key, value } of args) {
    if (value === 'undefined') continue;
    const s = stringValue(value);
    if (value === 'true') attrs.push([key, key]);
    else if (s !== undefined && !s.includes('"')) attrs.push([key, `${key}="${s}"`]);
    else if (vueLiteral(value) === 'inline') attrs.push([key, `:${key}="${value}"`]);
    else if (vueLiteral(value) === 'declare') {
      consts.push(`const ${key} = ${value};`);
      attrs.push([key, `:${key}="${key}"`]);
    } else skipped.push(`${key}: ${value}`);
  }
  const sorted = attrs.toSorted(([a], [b]) => (a < b ? -1 : 1)).map(([, text]) => text);
  const list = skipped.map((u) => `\`${u}\``).join(', ');
  if (skipped.length > 0 && attrs.length === 0)
    return { warning: `No static snippet: ${list} could not be resolved statically.` };
  const one = `  <${[component.name, ...sorted].join(' ')} />`;
  const element =
    one.length <= WIDTH
      ? [one]
      : [`  <${component.name}`, ...sorted.map((a) => `    ${a}`), '  />'];
  const script = [
    `import ${component.name} from '${component.from}';`,
    ...(consts.length > 0 ? ['', ...consts] : []),
  ];
  const snippet = [
    '<script lang="ts" setup>',
    ...script,
    '</script>',
    '',
    '<template>',
    ...element,
    '</template>',
  ].join('\n');
  return {
    snippet,
    warning:
      skipped.length === 0
        ? undefined
        : `Incomplete snippet: ${list} could not be resolved statically.`,
  };
}

type ImportDecl = {
  spec: string;
  quote: string;
  def?: string | undefined;
  ns?: string | undefined;
  named: { imported: string; local: string }[];
};

const IMPORT = /^import\s+(?!type\s)(?<what>[^'";]*?)\s+from\s+(?<q>['"])(?<spec>[^'"]+)\k<q>;?/gmu;

/** The value imports of a story file (type-only ones left out). */
function valueImports(code: string): ImportDecl[] {
  return [...code.matchAll(IMPORT)].map((m) => {
    const what = m.groups?.['what'] ?? '';
    const list = /\{(?<list>[^}]*)\}/u.exec(what)?.groups?.['list'] ?? '';
    return {
      spec: m.groups?.['spec'] ?? '',
      quote: m.groups?.['q'] ?? "'",
      def: /^(?<id>[A-Za-z_$][\w$]*)/u.exec(what)?.groups?.['id'],
      ns: /\*\s+as\s+(?<id>[\w$]+)/u.exec(what)?.groups?.['id'],
      named: list
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s !== '' && !s.startsWith('type '))
        .map((s) => {
          const [imported = '', local = imported] = s.split(/\s+as\s+/u).map((x) => x.trim());
          return { imported, local };
        }),
    };
  });
}

/**
 * Storybook's `import` of a component in the manifest: the story file's imports that the snippets
 * use (each trimmed to the names used), the one that brings the component first.
 */
export function snippetImports(
  code: string,
  snippets: string[],
  component: string | undefined,
): string | undefined {
  const used = (name: string): boolean =>
    snippets.some((s) =>
      new RegExp(String.raw`(?<![\w$.])${name.replaceAll('$', String.raw`\$`)}(?![\w$])`, 'u').test(
        s,
      ),
    );
  const lines: { first: boolean; text: string }[] = [];
  for (const d of valueImports(code)) {
    const def = d.def !== undefined && used(d.def) ? d.def : undefined;
    const ns = d.ns !== undefined && used(d.ns) ? `* as ${d.ns}` : undefined;
    const named = d.named.filter((n) => used(n.local));
    const parts = [
      ...(def === undefined ? [] : [def]),
      ...(ns === undefined ? [] : [ns]),
      ...(named.length === 0
        ? []
        : [
            `{ ${named.map((n) => (n.local === n.imported ? n.local : `${n.imported} as ${n.local}`)).join(', ')} }`,
          ]),
    ];
    if (parts.length === 0) continue;
    const first =
      component !== undefined &&
      [def, d.ns, ...named.map((n) => n.local)].includes(component.split('.')[0]);
    lines.push({ first, text: `import ${parts.join(', ')} from ${d.quote}${d.spec}${d.quote};` });
  }
  const ordered = [...lines.filter((l) => l.first), ...lines.filter((l) => !l.first)];
  return ordered.length === 0 ? undefined : ordered.map((l) => l.text).join('\n');
}
