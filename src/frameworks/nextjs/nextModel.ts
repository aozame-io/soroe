/** What Soroe reads of a `next.config`, with its functions called. The rest of it is left alone. */
import { boolean, unknown, type InferOutput } from '#vendor/valibot.js';

import { fieldsOf, Table, tableOf } from '../../model/lists';
import { Word } from '../../model/names';
import { text } from '../../model/text';

export const NextConfigModel = fieldsOf({
  /** Empty, as Next.js's own default, for a site at the root. */
  basePath: text('BasePath', { min: 0, max: 1000 }),
  trailingSlash: boolean(),
  skipTrailingSlashRedirect: boolean(),
  /** Whatever the project's code reads there. */
  publicRuntimeConfig: Table,
  images: fieldsOf({ disableStaticImages: boolean() }),
  /** Handed to Sass as it is. */
  sassOptions: Table,
  /** Becomes code: a value may be anything that JSON can write. */
  env: tableOf(Word, unknown()),
});
export type NextConfig = InferOutput<typeof NextConfigModel>;
