/**
 * What the sidebar's search finds besides titles and story names: the text of docs pages, and the
 * names and descriptions of components, props and stories. Written by the build and the dev server
 * (./build.ts), read by the manager when someone searches. Runs in both: no DOM, no Bun.
 */
/** Next to `index.json`. Not a plain `search.json`: a project may have a file of that name in `staticDirs`. */
export const SEARCH_FILE = 'soroe-search.json';
/** The folder of what addons add to the search (`experimental_searchFiles`). */
export const SEARCH_DIR = 'soroe-search';

/** What a part can be of. */
export const KINDS = ['page', 'component', 'prop', 'story'] as const;

export type SearchPart = {
  /** `page`: one section of a Markdown or MDX page. */
  kind: (typeof KINDS)[number];
  /** The entry; for components and props the component's part of the ids (`components-button`). */
  id: string;
  /** The section's heading, or the name of the component, prop or story. Empty above the first heading. */
  name: string;
  /** As plain text. */
  text: string;
};

export type SearchFile = { v: 1; parts: SearchPart[] };

/**
 * Text as the search compares it: upper and lower case, and full-width and normal letters, are the
 * same. The length stays, so a place in the result is the same place in `text`.
 */
export const fold = (text: string): string =>
  text
    .replaceAll('İ', 'I') // the one letter whose lower case is longer
    .toLowerCase()
    .replaceAll(/[！-～]/gu, (c) => String.fromCodePoint((c.codePointAt(0) ?? 0) - 0xfe_e0));

/** Letters with their marks in one character, and half-width kana as normal ones. For texts and queries alike. */
export const compose = (text: string): string =>
  text.normalize('NFC').replaceAll(/[｡-ﾟ]+/gu, (kana) => kana.normalize('NFKC'));
