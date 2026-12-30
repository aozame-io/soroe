/**
 * What a published catalog says about itself to the other catalogs that read it (`compare`), in its
 * `index.json`: `"soroe": { "format": 1, "version": "0.1.0" }`.
 *
 * A catalog stays online for years as it was built, and is compared with ones of a later Soroe. The
 * two share the index, the address of a story (`iframe.html?id=&args=&globals=`), and on one origin
 * the messages to the preview (src/shared/channel/channel.ts). `format` counts up when one of those changes
 * so that an older reader would get it wrong; adding something that older readers skip leaves it.
 * `mise run test:releases` compares this Soroe with the released ones.
 */
import type { StoryIndex } from '../types';

/** 1: the address takes text of every language. Catalogs without a format only take ASCII, as Storybook. */
export const FORMAT = 1;

/** The index as other catalogs get it. */
export const publishedIndex = ({ v, entries }: StoryIndex, version: string): string =>
  JSON.stringify({ v, soroe: { format: FORMAT, version }, entries });
