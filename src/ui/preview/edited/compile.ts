/** TSX written in the Code tab → what it exports, in the browser. */
import { t } from '../../common/i18n';
import { loadSucrase } from '../libraries';

/** What was written cannot be compiled. The message is for the reader. */
export class WrittenCodeError extends Error {
  override name = 'WrittenCodeError';
}

/** The names under which the compiled code finds what makes its elements. */
export const CREATE_ELEMENT = '__soroeElement';
export const FRAGMENT = '__soroeFragment';

const AT = / \((?<line>\d+):(?<column>\d+)\)$/u;
type Place = { line: number; column: number };

function placeOf(error: unknown): Place | undefined {
  const at = AT.exec(error instanceof Error ? error.message : '')?.groups;
  return at && { line: Number(at['line']), column: Number(at['column']) };
}

/** What follows the parameters of an arrow function. */
const ARROW = /^(?::[^=;]+)?=>/u;

/** Where the parentheses open that close at the end of `text`; -1 when it ends otherwise. */
function openingOf(text: string): number {
  if (!text.trimEnd().endsWith(')')) return -1;
  let depth = 0;
  const opening = [...text.matchAll(/[()]/gu)].findLast(([char]) => {
    depth += char === ')' ? 1 : -1;
    return depth === 0;
  });
  return opening?.index ?? -1;
}

/**
 * An error in an arrow function is told at its arrow, whatever is wrong in it: the compiler tries it as
 * a function, and when that fails takes the parentheses for something else. With one bare parameter there
 * is nothing to try, so the code is read again that way, only for the place of the error.
 */
function furtherIn(text: string, error: unknown, compile: (text: string) => unknown): unknown {
  const at = placeOf(error);
  if (at === undefined) return error;
  const lines = text.split('\n').slice(0, at.line - 1);
  const here = lines.reduce((sum, line) => sum + line.length + 1, at.column - 1);
  const arrow = ARROW.exec(text.slice(here))?.[0];
  const open = arrow === undefined ? -1 : openingOf(text.slice(0, here));
  if (arrow === undefined || open === -1) return error;
  const end = here + arrow.length;
  const blank = text.slice(open, end - 3).replaceAll(/[^\n]/gu, ' ');
  const again = `${text.slice(0, open)}${blank}_=>${text.slice(end)}`;
  try {
    compile(again);
    return error;
  } catch (error_) {
    return furtherIn(again, error_, compile);
  }
}

/** A place in what was put after the code is no place for the reader: what is missing is missing at the end. */
function withinCode({ line, column }: Place, code: string, shift: number): Place {
  const lines = code.split('\n');
  if (line > lines.length) return { line: lines.length, column: (lines.at(-1) ?? '').length + 1 };
  return { line, column: Math.max(1, column - (line === 1 ? shift : 0)) };
}

/** `Unexpected token (2:7)` of the compiler, said as a place. `shift`: what was put before the first line. */
function readable(error: unknown, code: string, shift: number): WrittenCodeError {
  const message = error instanceof Error ? error.message : String(error);
  const at = placeOf(error);
  if (at === undefined) return new WrittenCodeError(message);
  const place = t('Line {line}, column {column}', withinCode(at, code, shift));
  return new WrittenCodeError(`${place}: ${message.replace(AT, '')}`);
}

function needsImport(path: unknown): never {
  throw new WrittenCodeError(
    t('{path} cannot be imported here. The names of the story file can be used.', {
      path: String(path),
    }),
  );
}

type Options = {
  /** Put around the code, on its first and last line. */
  before?: string;
  after?: string;
  tsx: boolean;
};

/**
 * Runs the code with `names` in reach. The same compiler works in the dev server and in a published
 * catalog, which has no server to ask.
 */
export async function evaluate(
  code: string,
  names: Map<string, unknown>,
  { before = '', after = '', tsx }: Options,
): Promise<Record<string, unknown>> {
  const { transform } = await loadSucrase();
  const compile = (text: string): string =>
    transform(text, {
      transforms: ['typescript', 'imports', ...(tsx ? (['jsx'] as const) : [])],
      jsxPragma: CREATE_ELEMENT,
      jsxFragmentPragma: FRAGMENT,
      production: true,
      preserveDynamicImport: true,
    }).code;
  const text = `${before}${code}${after}`;
  let js = '';
  try {
    js = compile(text);
  } catch (error) {
    throw readable(furtherIn(text, error, compile), code, before.length);
  }
  const exported: Record<string, unknown> = {};
  try {
    // In a block of its own, so that the code may declare a name that is also given to it
    const body = `"use strict";{${js}\n}`;
    // oxlint-disable-next-line typescript/no-implied-eval, no-new-func -- 読む人が自分で書いたコードを、その人の画面だけで動かす。URL や保存からは来ない
    const run = new Function('exports', 'require', ...names.keys(), body);
    Reflect.apply(run, undefined, [exported, needsImport, ...names.values()]);
  } catch (error) {
    throw error instanceof SyntaxError ? new WrittenCodeError(error.message) : error;
  }
  return exported;
}
