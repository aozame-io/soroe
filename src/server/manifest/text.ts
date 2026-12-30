/** Text the manifests show: docs page summaries, and a Vue component's API as TypeScript. */
import type { DocgenInfo, DocgenType } from '../../compile/docgen/types';
import { removeAll } from '../../shared/search/pageText';

/** Storybook's summary of a docs page: its text without imports, JSX and expressions, cut at 90 characters. */
export function docsSummary(content: string): string | undefined {
  // a Markdown page's front matter is not text
  let s = content
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/u, '')
    .replaceAll(/^\s*import\s+(?:[\s\S]*?from\s+)?['"][^'"]+['"];?\s*$/gmu, '');
  // oxlint-disable-next-line no-restricted-syntax -- from the inside out: repeats until nothing is left to take away
  for (let prev = ''; prev !== s;) {
    prev = s;
    s = s.replaceAll(/\{[^{}]*\}/gu, '');
  }
  s = removeAll(s, /<[^>]+\/>/gu);
  // oxlint-disable-next-line no-restricted-syntax -- as above
  for (let prev = ''; prev !== s;) {
    prev = s;
    s = s.replaceAll(/<(?<tag>\w+)[^>]*>(?<body>[\s\S]*?)<\/\k<tag>>/gu, '$<body>');
  }
  s = removeAll(s, /<[^>]+>/gu)
    .replaceAll(/\s+/gu, ' ')
    .trim();
  if (s === '') return undefined;
  return s.length > 90 ? `${s.slice(0, 90)}...` : s;
}

/** A docgen type as TypeScript (`'sm' | 'md'`). */
function typeText(t: DocgenType): string {
  const members = (t.value ?? []).map((v: DocgenType | { value: string }): string =>
    'name' in v ? typeText(v) : v.value,
  );
  return members.length > 0 ? members.join(' | ') : (t.raw ?? t.name);
}

/** Storybook's `apiDescription` of a Vue component: its props and events as TypeScript types. */
export function vueApiDescription(name: string, info: DocgenInfo): string {
  const parts = ['## Props', '', '```', `export type ${name}Props = {`];
  Object.entries(info.props).forEach(([key, p]) => {
    const notes = [
      p.description,
      p.defaultValue === undefined ? '' : `@default ${p.defaultValue.value}`,
    ]
      .filter((n) => n !== '')
      .join(' ');
    if (notes !== '') parts.push(`  /** ${notes} */`);
    parts.push(`  ${key}${p.required ? '' : '?'}: ${typeText(p.type)};`);
  });
  parts.push('}', '```');
  const events = Object.entries(info.events ?? {});
  if (events.length > 0) {
    parts.push('', '## Events', '', '```', `export type ${name}Events = {`);
    events.forEach(([key, e]) => {
      if (e.description !== '') parts.push(`  /** ${e.description} */`);
      parts.push(`  ${/^[\w$]+$/u.test(key) ? key : JSON.stringify(key)}: unknown[];`);
    });
    parts.push('}', '```');
  }
  return parts.join('\n');
}
