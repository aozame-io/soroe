/**
 * The models of `soroe.config.*` (docs/DATA.md). A value that does not fit is left out with a note
 * (src/shared/model/notes.ts), and the rest of the config counts. The types that users see are in define.ts:
 * nothing of this file may show in them.
 */
import {
  array,
  boolean,
  custom,
  type GenericSchema,
  guard,
  lazy,
  literal,
  picklist,
  pipe,
  transform,
  union,
  unknown,
} from '#vendor/valibot.js';

import type { StorySortOrder } from '../csf/storySort';
import { LOG_LEVELS } from '../log';
import { fieldsOf, itemsOf, Table, tableOf } from '../model/lists';
import { Address, Path, Port, Title, Word } from '../model/names';
import { text } from '../model/text';

const Fn = custom<(...args: never[]) => unknown>(
  (value) => typeof value === 'function',
  'expected a function',
);

/** Anything: read by someone else, or without an effect here. */
const Anything = unknown();

/** Whole pages and fonts written into the page fit; a file passed by mistake does not. */
export const Html = text('Html', { min: 0, max: 5_000_000 });

/** Linux takes no longer variable than 128 KB, but `.env` files have no limit of their own. */
const EnvValue = text('EnvValue', { min: 0, max: 1_000_000 });
export const EnvTable = tableOf(Word, EnvValue);

const TitlePrefix = text('TitlePrefix', { min: 0, max: 500 });
const StoriesFolder = pipe(
  fieldsOf({ directory: Path, files: Path, titlePrefix: TitlePrefix }),
  guard(
    (v): v is typeof v & { directory: string } => v.directory !== undefined,
    'it has no `directory`',
  ),
);
export const Stories = itemsOf(union([Path, StoriesFolder]));

const MountedDir = pipe(
  fieldsOf({ from: Path, to: Path }),
  guard(
    (v): v is typeof v & { from: string; to: string } => v.from !== undefined && v.to !== undefined,
    'it needs both `from` and `to`',
  ),
);
export const StaticDirs = itemsOf(union([Path, MountedDir]));

const AddonWithOptions = pipe(
  fieldsOf({ name: Path, options: Table }),
  guard((v): v is typeof v & { name: string } => v.name !== undefined, 'it has no `name`'),
);
const Addon = union([Path, AddonWithOptions]);

const Mock = pipe(
  fieldsOf({ path: Path, spy: boolean() }),
  guard((v): v is typeof v & { path: string } => v.path !== undefined, 'it has no `path`'),
);

const Tag = fieldsOf({
  defaultFilterSelection: picklist(['include', 'exclude']),
  hideFromSidebar: boolean(),
  hideFromAutodocs: boolean(),
  hideFromFilterPanel: boolean(),
});

const SortName = text('SortName', { min: 0, max: 500 });
const SortOrder: GenericSchema<unknown, StorySortOrder> = array(
  union([SortName, lazy(() => SortOrder)]),
);
/** Storybook also takes the order array on its own. */
export const Sorter = union([
  Fn,
  pipe(
    SortOrder,
    transform((order) => ({ order })),
  ),
  fieldsOf({
    order: SortOrder,
    method: picklist(['alphabetical', 'configure']),
    includeNames: boolean(),
    locales: Word,
  }),
]);

const Compared = union([
  Address,
  pipe(
    fieldsOf({ url: Address, title: Title, ref: Word }),
    guard((v): v is typeof v & { url: string } => v.url !== undefined, 'it has no `url`'),
  ),
]);

const Docs = union([itemsOf(Path), fieldsOf({ defaultName: Title, docsMode: boolean() })]);

/** A `data:` address holds the whole image. */
const IconAddress = text('IconAddress', { min: 1, max: 1_000_000 });

const HtmlOption = union([Html, Fn]);

/** The fields that need no more than a look at their shape. userConfig.ts adds the others. */
export const PLAIN_FIELDS = {
  stories: Stories,
  docs: Docs,
  renderer: Path,
  preview: Path,
  manager: Path,
  staticDirs: StaticDirs,
  outDir: Path,
  title: Title,
  favicon: IconAddress,
  port: Port,
  previewHead: HtmlOption,
  previewBody: HtmlOption,
  managerHead: HtmlOption,
  env: union([Fn, EnvTable]),
  define: tableOf(Word, Html),
  viteConfigPath: union([literal(false), Path]),
  viteFinal: Fn,
  storySort: Sorter,
  storySorts: union([Fn, itemsOf(Sorter)]),
  mocks: itemsOf(union([Path, Mock])),
  addons: itemsOf(Addon),
  experimental_indexers: union([Fn, array(Anything)]),
  framework: Addon,
  features: tableOf(Word, boolean()),
  tags: tableOf(Word, Tag),
  typescript: fieldsOf({ reactDocgen: Anything }),
  managerMode: picklist(['light', 'react']),
  compare: union([itemsOf(Compared), Compared]),
  share: fieldsOf({
    url: text('ShareUrl', { min: 0, max: 8192 }),
    image: Address,
    pictures: boolean(),
  }),
  security: fieldsOf({ insecureRemoteIframeEmbed: boolean() }),
  core: fieldsOf({
    allowedHosts: union([literal(true), itemsOf(Word)]),
    crossOriginIsolated: boolean(),
  }),
  logLevel: picklist(LOG_LEVELS),
  build: fieldsOf({
    test: fieldsOf({
      disableMDXEntries: boolean(),
      disableAutoDocs: boolean(),
      disableDocgen: boolean(),
      disabledAddons: itemsOf(Path),
    }),
  }),
};
