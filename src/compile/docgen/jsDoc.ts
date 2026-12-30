/** Reads the JSDoc comments of props and components: the description and the tags. */
import { endOfText } from '../../shared/docgen/source';

/** The `/** … *\/` comment that ends right before `at` (only whitespace and `//` comments between), as lines. */
function commentLines(src: string, at: number): string[] {
  let end = at;
  // oxlint-disable-next-line no-restricted-syntax -- steps back over each line comment, as long as there are any
  for (;;) {
    end = endOfText(src, end);
    // line comments between the JSDoc and the declaration (lint directives) are skipped, as in TypeScript
    const lineStart = src.lastIndexOf('\n', end - 1) + 1;
    if (!src.slice(lineStart, end).trimStart().startsWith('//')) break;
    end = lineStart;
  }
  if (!src.slice(0, end).endsWith('*/')) return [];
  const start = src.lastIndexOf('/**', end);
  if (start === -1) return [];
  return src
    .slice(start + 3, end - 2)
    .split('\n')
    .map((line) => line.replace(/^\s*\*?\s?/u, ''));
}

/** Where tags start in a JSDoc text: `@name` after whitespace, outside `code` and `{@link …}`. */
function tagStarts(text: string): number[] {
  const out: number[] = [];
  let code = false;
  let braces = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner: what a sign means depends on the backticks and braces before it
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === '`') code = !code;
    else if (!code && c === '{') braces += 1;
    else if (!code && c === '}') braces = Math.max(0, braces - 1);
    else if (
      c === '@' &&
      !code &&
      braces === 0 &&
      /^\s?$/u.test(text[i - 1] ?? '') &&
      /[A-Za-z]/u.test(text[i + 1] ?? '')
    )
      out.push(i);
  }
  return out;
}

/**
 * The JSDoc comment right before `at`: its description (up to the first `@tag`, as TypeScript
 * reads it, also mid-line: `Size @default 'md'`) and its tags (`{ default: ["'md'"] }`).
 */
export function jsDoc(
  src: string,
  at: number,
): { description: string; tags: Record<string, string[]> } {
  return jsDocText(commentLines(src, at).join('\n'));
}

/** The description and tags of a doc comment's text (without its `*` margin). */
export function jsDocText(text: string): { description: string; tags: Record<string, string[]> } {
  const starts = tagStarts(text);
  const description = text.slice(0, starts[0] ?? text.length).trim();
  const tags: Record<string, string[]> = {};
  starts.forEach((start, i) => {
    const m = /^@(?<name>[\w-]+)(?<text>[\s\S]*)$/u.exec(text.slice(start, starts[i + 1]));
    if (m?.groups !== undefined)
      (tags[m.groups['name'] ?? ''] ??= []).push((m.groups['text'] ?? '').trim());
  });
  return { description, tags };
}

/** The description of the JSDoc comment right before `at`. */
export const docComment = (src: string, at: number): string => jsDoc(src, at).description;
