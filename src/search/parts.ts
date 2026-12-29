/**
 * What the sidebar's search finds besides titles and story names: the text of docs pages, and the
 * names and descriptions of components, props and stories. Written by the build and the dev server
 * (./build.ts), read by the manager when someone searches. Runs in both: no DOM, no Bun.
 */
import { literal, object, picklist } from '#vendor/valibot.js';

import { listOf } from '../model/lists';
import { StoryId } from '../model/names';
import { read } from '../model/read';
import { cutText } from '../model/text';

/** Next to `index.json`. Not a plain `search.json`: a project may have a file of that name in `staticDirs`. */
export const SEARCH_FILE = 'soroe-search.json';
/** The folder of what addons add to the search (`experimental_searchFiles`). */
export const SEARCH_DIR = 'soroe-search';

const KINDS = ['page', 'component', 'prop', 'story'] as const;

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

/** The model of the file. */
export const SearchModel = object({
  v: literal(1),
  parts: listOf(
    object({
      kind: picklist(KINDS),
      id: StoryId,
      name: cutText('PartName', { max: 1000 }),
      text: cutText('PartText', { max: 1_000_000 }),
    }),
  ),
});

/** The parts in a downloaded file. Any other shape (another catalog's file) has none. */
export const toParts = (data: unknown): SearchPart[] => read(SearchModel, data)?.parts ?? [];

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
