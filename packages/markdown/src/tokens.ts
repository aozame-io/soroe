/** What marked gives for a text, and the words in it. */
import type { MarkedToken, Token } from 'marked';

import type { ReactNode } from '#jsx';

import { decoded } from './entities';

export type Options = {
  headingLevel: 1 | 2 | 3 | 4 | 5 | 6;
  images: boolean;
  newTab: boolean;
  code: ((text: string, language: string | undefined) => ReactNode) | undefined;
};

/** Whether this is the token of that kind, with its fields. */
export const is = <T extends MarkedToken['type']>(
  token: Token | undefined,
  type: T,
): token is Extract<MarkedToken, { type: T }> => token?.type === type;

/** The tokens inside this one, when it is of a kind that has some. */
export const inner = (token: Token): readonly Token[] | undefined =>
  'tokens' in token ? token.tokens : undefined;

/** Han, kana, and the punctuation and full-width forms that are written with them. */
const WIDE = String.raw`[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\u3000-\u303F\uFF01-\uFF60\uFFE0-\uFFE6]`;
const WIDE_LINE_END = new RegExp(`(?<=${WIDE})\\n(?=${WIDE})`, 'gu');

/**
 * The words of a line. A line end in a paragraph is a space in the browser; between two characters
 * of Japanese or Chinese, which are written without spaces, it is nothing.
 */
export const wordsOf = (text: string): string => decoded(text).replaceAll(WIDE_LINE_END, '');

/** What is read of these tokens, without the marks around it: for the name of a table, or of a picture. */
export function plain(tokens: readonly Token[] | undefined): string {
  return (tokens ?? [])
    .map((token): string => {
      if (is(token, 'br')) return ' ';
      if (is(token, 'html') || is(token, 'checkbox')) return '';
      const within = inner(token);
      if (within !== undefined) return plain(within);
      return 'text' in token && typeof token.text === 'string' ? decoded(token.text) : '';
    })
    .join('');
}
