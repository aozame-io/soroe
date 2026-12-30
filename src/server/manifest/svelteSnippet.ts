/**
 * Storybook 11's snippet of a Svelte story: a component that imports what the args use and renders
 * the story's component with them.
 */
import { blankTemplates } from '../../compile/docgen/blank';
import { snippetImports, type StorySnippet } from './snippets';
import { customRender, storyArgs, stringText, WIDTH, type Arg } from './storySource';

/** The HTML of `createRawSnippet(() => ({ render: () => '<b>hi</b>' }))`, or undefined. */
function rawSnippet(value: string): string | undefined {
  const g =
    /^createRawSnippet\(\s*\(\s*\)\s*=>\s*\(\s*\{\s*render\s*:\s*\(\s*\)\s*=>\s*(?<html>'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`[^`$\\]*`)/u.exec(
      value,
    )?.groups;
  return g?.['html'] === undefined ? undefined : stringText(g['html']);
}

function attribute({ key, value }: Arg): string {
  if (value === 'true') return key;
  const text = value.startsWith('`') ? undefined : stringText(value);
  if (text === undefined) return `${key}={${value}}`;
  if (!/["{}<>&\n]/u.test(text)) return `${key}="${text}"`;
  // quotes of both kinds read better from a string with one kind escaped
  return `${key}={${text.includes('"') && text.includes("'") ? JSON.stringify(text) : value}}`;
}

const NAMES = /(?<![\w$.])[A-Za-z_$][\w$]*/gu;
const IMPORT_FROM = /^import\s+(?<name>[\w$]+)\s+from\s/u;

/** The imports of the component and of what the args' expressions name, in the order they do. */
function importLines(code: string, component: string, values: string[]): string[] {
  const text = [component, ...values.map((v) => blankTemplates(v))].join('\n');
  const at = (line: string): number =>
    Math.min(
      ...[...line.replace(/\sfrom\s.*$/u, '').matchAll(NAMES)].flatMap(([name]) =>
        [...text.matchAll(NAMES)].filter((m) => m[0] === name).map((m) => m.index),
      ),
    );
  const lines = snippetImports(code, [text], component)?.split('\n') ?? [];
  return lines.toSorted((x, y) => at(x) - at(y));
}

/** Storybook's snippet of a story that renders the Svelte component `component`. */
export function svelteSnippet(
  code: string,
  exportName: string,
  component: string | undefined,
): StorySnippet {
  if (component === undefined) return { warning: 'No static snippet: the story has no component.' };
  const { args, unresolved } = storyArgs(code, exportName);
  const used = args.filter((a) => a.value !== 'undefined');
  const snippets = used.flatMap((a) => {
    const html = rawSnippet(a.value);
    return html === undefined ? [] : [{ key: a.key, html }];
  });
  const attributes = used
    .filter((a) => !snippets.some((s) => s.key === a.key))
    .map((a) => attribute(a));
  const open = `<${[component, ...attributes].join(' ')}`;
  const close = snippets.length === 0 ? ' />' : '>';
  const fits = open.length + close.length <= WIDTH && !open.includes('\n');
  const element = [
    ...(fits
      ? [`${open}${close}`]
      : [`<${component}`, ...attributes.map((a) => `  ${a}`), close.trim()]),
    ...(snippets.length === 0
      ? []
      : [...snippets.map((s) => `{#snippet ${s.key}()}${s.html}{/snippet}`), `</${component}>`]),
  ].join('\n');
  const imports = importLines(
    code,
    component,
    used.filter((a) => !snippets.some((x) => x.key === a.key)).map((a) => a.value),
  );
  const script = imports.map((l) => `  ${IMPORT_FROM.test(l) ? l.replaceAll('"', "'") : l}`);
  const warnings = [
    ...(customRender(code, exportName) === undefined || isFunctionStory(code, exportName)
      ? []
      : ['The render function is not reflected in this snippet.']),
    ...(unresolved.length === 0
      ? []
      : [
          `Incomplete snippet: ${unresolved.map((u) => `\`${u}\``).join(', ')} could not be resolved statically.`,
        ]),
  ];
  return {
    snippet:
      script.length === 0 ? element : ['<script>', ...script, '</script>', '', element].join('\n'),
    warning: warnings.length === 0 ? undefined : warnings.join(' '),
  };
}

/** `export const Primary = () => …`: its body isn't read, as in Storybook. */
const isFunctionStory = (code: string, exportName: string): boolean =>
  new RegExp(
    String.raw`\bexport\s+(?:function\s+${exportName}\b|const\s+${exportName}\b[^=]*=\s*(?:\([^)]*\)|[\w$]+)\s*=>)`,
    'u',
  ).test(code);
