/**
 * The JavaScript that someone writes for a function arg in Controls: what the field starts with, and
 * what is wrong with a text before it runs. Nothing written here ever comes from an address: opening a
 * link must not run code of whoever made it.
 */
import { t } from './i18n';

/** What was written for an arg, and the error of its last call. */
export type WrittenCode = { text: string; error?: string | undefined };

/** Far more than anyone writes in a table, and no limit that is met by chance. */
export const MAX_CODE = 100_000;

/** The first text of the field, and where the caret goes: into the empty line of the body. */
export function firstCode(key: string): { text: string; caret: number } {
  // The arguments of other functions are not known; a handler gets the event first, by custom
  const start = `${/^on[A-Z]/u.test(key) ? '(event)' : '(...args)'} => {\n  `;
  return { text: `${start}\n}`, caret: start.length };
}

/** Comments and spaces before the code. */
const LEAD = /^(?:\s|\/\/[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*/u;
const FUNCTION = /^(?:async\b\s*)?(?:function\b|\(|[\p{ID_Start}$_][\p{ID_Continue}$]*\s*=>)/u;

/** The code as the expression that a function returns: what is in it runs only once that one is called. */
export function compile(text: string): () => unknown {
  // Code copied from a file ends with a semicolon. The line end is for a comment at the end
  // oxlint-disable-next-line no-implied-eval, no-new-func, typescript/no-implied-eval -- 利用者が自分の画面で書いた JS を動かすのが、この機能そのもの。リンクや設定からは入らない（channel の selectStory.code・setCode だけ）
  const made = new Function(`'use strict'; return (${text.replace(/;\s*$/u, '')}\n)`);
  return (): unknown => Reflect.apply(made, undefined, []);
}

/** Why the text cannot run, or `undefined`. The text is read here, not run. */
export function problemOf(text: string): string | undefined {
  if (!FUNCTION.test(text.replace(LEAD, '')))
    return t('Write a function, such as {example}.', { example: '(event) => { … }' });
  try {
    compile(text);
    return undefined;
  } catch (error) {
    // A page may forbid to make code from text (`script-src` without `unsafe-eval`)
    if (error instanceof EvalError)
      return t('The Content-Security-Policy of this page does not let code written here run.');
    return String(error);
  }
}
