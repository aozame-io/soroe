/**
 * What the server or the build wrote into the page, in `<script type="application/json"
 * id="soroe-config">` (src/server/build/managerHtml.ts). Without a part of it, the catalog still opens.
 */
import { boolean, looseObject, unknown } from '#vendor/valibot.js';

import { fieldsOf, listOf, Table, tableOf } from '../../shared/model/lists';
import { Path, Title, Word } from '../../shared/model/names';
import { readJson } from '../../shared/model/read';

const PageConfig = fieldsOf({
  title: Title,
  dev: boolean(),
  version: Word,
  features: tableOf(Word, boolean()),
  /** Storybook's tag options: ./search/tagFilter.ts reads the ones it knows. */
  tags: Table,
  docsMode: boolean(),
  wsToken: Word,
  review: boolean(),
  reviews: tableOf(Word, Path),
  serverChannel: boolean(),
  /** These three were checked by the config; `toShare`, `toRefs` and `toCompareRefs` read them again. */
  share: unknown(),
  refs: listOf(looseObject({ id: Word })),
  compare: unknown(),
});

export const pageConfig =
  readJson(PageConfig, document.querySelector('#soroe-config')?.textContent ?? '') ?? {};
