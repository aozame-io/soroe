/** Finding words in a lot of text. */
import { plain } from '../listNav';

// oxlint-disable-next-line no-control-regex -- ASCII だけかどうかを見る
const ASCII = /^[\u0000-\u007F]*$/u;

/** As `plain`, but quick for the many texts that need no more than small letters. */
export const foldText = (text: string): string =>
  ASCII.test(text) ? text.toLowerCase() : plain(text);

/** The words to look for. None: nothing is looked for. */
export const wordsIn = (query: string): string[] =>
  plain(query)
    .split(/\s+/u)
    .filter((word) => word !== '');
