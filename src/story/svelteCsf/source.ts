/**
 * The snippet of a Svelte CSF story: its markup as written, with the current args in place of
 * `{...args}` and `args.x`. Ported from Storybook 11 (`emit-code.ts` of `@storybook/svelte`, MIT,
 * see THIRD_PARTY_NOTICES.md).
 */
import { isRecord } from '../../shared/guards';
import type { Args } from '../../shared/types';

/** `{...args}`, `{args.x}` as text, or `args.x` in an expression. */
const PLACES =
  / ?\{\.\.\.args\}|(?<!=)\{\s*(?<content>args[\w$.?[\]"']+)\s*\}|\b(?<path>args[\w$.?[\]"']+)/gu;
/** Text Svelte would read as markup, an expression or an entity. */
const MARKUP = /[{}<>"\\&]/u;

/** `args.item?.names[0]` → the value in `args`. */
function valueAt(args: Args, path: string): unknown {
  return path
    .split(/[.?[\]"']+/u)
    .slice(1)
    .filter((key) => key !== '')
    .reduce<unknown>(
      (value, key) =>
        isRecord(value) || Array.isArray(value) ? Reflect.get(value, key) : undefined,
      args,
    );
}

function functionName(fn: object): string {
  const getMockName: unknown = Reflect.get(fn, 'getMockName');
  const name: unknown =
    typeof getMockName === 'function'
      ? Reflect.apply(getMockName, fn, [])
      : Reflect.get(fn, 'name');
  // (Vitest's name for a mock without one)
  if (name === 'vi.fn()') return 'fn()';
  return typeof name === 'string' && name !== '' && name !== 'spy' ? name : '() => {}';
}

function text(value: unknown): string {
  if (typeof value === 'function') return functionName(value);
  // (`stringify` is typed as if it always gave text)
  if (value === undefined || typeof value === 'symbol') return String(value);
  return JSON.stringify(value, null, 1)
    .replaceAll('\n', '')
    .replace(/(?<!\s)(?<end>[}\]])$/u, ' $<end>');
}

function attribute(key: string, value: unknown): string[] {
  if (value === undefined || value === null) return [];
  if (value === true) return [key];
  return [typeof value === 'string' ? `${key}=${text(value)}` : `${key}={${text(value)}}`];
}

export function svelteCsfSnippet(rawCode: string, args: Args): string {
  // Children placed by the template are not repeated as a prop
  const childrenPlaced = /\bargs\??\.children\b/u.test(rawCode);
  const attributes = Object.entries(args).flatMap(([key, value]) =>
    childrenPlaced && key === 'children' ? [] : attribute(key, value),
  );
  const line = attributes.map((a) => ` ${a}`).join('');
  const spread = line.length > 51 ? `\n  ${attributes.join('\n  ')}\n` : line;
  // In one pass, so that the text of an arg is never taken for code
  return rawCode.replaceAll(
    PLACES,
    (_match, content: string | undefined, path: string | undefined) => {
      if (path !== undefined) return text(valueAt(args, path));
      if (content === undefined) return spread;
      const value = valueAt(args, content);
      return typeof value === 'string' && value.trim() !== '' && !MARKUP.test(value)
        ? value
        : `{${text(value)}}`;
    },
  );
}
