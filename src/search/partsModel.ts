/**
 * The model of `soroe-search.json` (./parts.ts). In a file of its own: the types of the parts are public
 * (`@soroe/soroe/manager`), and a declaration next to them would name Valibot, which users do not install.
 */
import { literal, object, picklist } from '#vendor/valibot.js';

import { listOf } from '../model/lists';
import { StoryId } from '../model/names';
import { read } from '../model/read';
import { cutText } from '../model/text';
import { KINDS, type SearchPart } from './parts';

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
