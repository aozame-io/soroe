/**
 * The models of `index.json`: this catalog's own, and one of another catalog (`refs`, `compare`), which
 * any version of Soroe or Storybook may have built.
 *
 * Runs in the browser and in Bun, so it must stay DOM-free.
 */
import {
  check,
  fallback,
  literal,
  object,
  optional,
  picklist,
  pipe,
  regex,
  transform,
  union,
  type InferOutput,
} from '#vendor/valibot.js';

import { listOf, Table, tableOf } from '../model/lists';
import { FilePath, ShownTitle, StoryId } from '../model/names';
import { read } from '../model/read';
import { amount, shownText, text } from '../model/text';
import type { IndexEntry, StoryIndex } from '../types';
import { FORMAT } from './catalogFormat';
import type { Ref, RefEntry } from './refs';

const ExportName = text('ExportName', { min: 0, max: 1000 });
const Tag = text('Tag', { min: 1, max: 200 });
/** Rendered HTML and source: whole or not at all, as a cut would leave it broken. */
const Markup = text('Markup', { min: 0, max: 20_000_000 });

const EntryType = picklist(['story', 'docs']);
const left = <const S extends Parameters<typeof optional>[0]>(model: S) =>
  optional(fallback(optional(model), undefined));

const UNNAMED = 'Invalid entry: no title or no name';

/** An entry of this catalog's own index. */
const OwnEntry = pipe(
  object({
    id: StoryId,
    title: ShownTitle,
    name: ShownTitle,
    exportName: left(ExportName),
    importPath: FilePath,
    type: EntryType,
    tags: listOf(Tag),
    source: left(Markup),
    description: left(Markup),
    html: left(Markup),
    storiesImports: optional(listOf(FilePath)),
    subtype: left(picklist(['story', 'test'])),
    parent: left(StoryId),
    parentName: left(ShownTitle),
  }),
  check(({ title, name }) => title !== '' && name !== '', UNNAMED),
  transform((entry) => ({ ...entry, exportName: entry.exportName ?? '' })),
);

/** The entries are checked one by one in `readOwnIndex`: there may be thousands, so only once each. */
const OwnIndex = object({ v: literal(5), entries: Table });

/**
 * This catalog's index; nothing when the file is something else. An entry that does not fit is left
 * out and named in the console: the other stories still open.
 */
export function readOwnIndex(value: unknown): StoryIndex | undefined {
  const file = read(OwnIndex, value);
  if (file === undefined) return undefined;
  const entries = Object.entries(file.entries).flatMap(([id, raw]) => {
    const entry = read(StoryId, id) === undefined ? undefined : read(OwnEntry, raw);
    if (entry === undefined) console.warn(`[soroe] left "${id}" out: its index entry is not valid`);
    return entry === undefined ? [] : [[id, entry] as const];
  });
  return { v: 5, entries: Object.fromEntries(entries) };
}

/** An entry of another catalog, with only what Soroe shows of it. */
const OtherEntry = pipe(
  object({
    id: StoryId,
    title: ShownTitle,
    name: ShownTitle,
    // What Storybook 6 calls the title and the name
    kind: ShownTitle,
    story: ShownTitle,
    exportName: left(ExportName),
    importPath: left(FilePath),
    // Storybook 6 has no `type`; everything in its index is a story
    type: fallback(EntryType, 'story'),
    tags: listOf(Tag),
  }),
  transform(({ kind, story, ...entry }) => ({
    ...entry,
    title: entry.title === '' ? kind : entry.title,
    name: entry.name === '' ? story : entry.name,
    exportName: entry.exportName ?? '',
    importPath: entry.importPath ?? '',
  })),
  check(({ title, name }) => title !== '' && name !== '', UNNAMED),
);
export type OtherEntry = InferOutput<typeof OtherEntry>;

const Entries = tableOf(StoryId, OtherEntry);

/** The mark in the index of a catalog. One that is missing or damaged counts as none. */
const CatalogMark = optional(
  fallback(
    optional(
      object({
        format: amount('CatalogFormat', { min: 1, max: 1_000_000, whole: true }),
        version: shownText('SoroeVersion', { max: 100 }),
      }),
    ),
    undefined,
  ),
);

/**
 * What made a catalog. `unmarked`: Storybook, or a Soroe from before the format (up to 0.1.0-beta.1).
 * `newer`: a Soroe whose format this one does not know.
 */
export type Maker =
  | { kind: 'unmarked' }
  | { kind: 'known'; version: string }
  | { kind: 'newer'; version: string };

function makerOf(mark: InferOutput<typeof CatalogMark>): Maker {
  if (mark === undefined) return { kind: 'unmarked' };
  return { kind: mark.format > FORMAT ? 'newer' : 'known', version: mark.version };
}

/** What a catalog answers when it is asked for its index. */
export const CatalogAnswer = union([
  // Soroe and Storybook 7+ keep `entries`; Storybook 6 keeps `stories`
  pipe(
    object({ entries: Entries, soroe: CatalogMark }),
    transform(({ entries, soroe }) => ({
      kind: 'index' as const,
      entries: Object.values(entries),
      maker: makerOf(soroe),
    })),
  ),
  pipe(
    object({ stories: Entries }),
    transform(({ stories }) => ({
      kind: 'index' as const,
      entries: Object.values(stories),
      maker: makerOf(undefined),
    })),
  ),
  // A private catalog, as Storybook expects of one. Only http(s): the answer is another site's
  pipe(
    object({
      loginUrl: pipe(text('LoginUrl', { min: 1, max: 4096 }), regex(/^https?:\/\//iu)),
    }),
    transform(({ loginUrl }) => ({ kind: 'login' as const, loginUrl })),
  ),
]);
export type CatalogAnswer = InferOutput<typeof CatalogAnswer>;

/** Turns the entries of another catalog into entries for this one. */
export function composeRefIndex(
  ref: Ref,
  others: readonly OtherEntry[],
): { entries: IndexEntry[]; refEntries: Map<string, RefEntry> } {
  const idHere = (entry: OtherEntry): string => `${ref.id}_${entry.id}`;
  return {
    entries: others.map((entry) => ({
      ...entry,
      id: idHere(entry),
      title: `${ref.title}/${entry.title}`,
    })),
    refEntries: new Map(
      others.map((entry) => [idHere(entry), { ref, id: entry.id, type: entry.type }]),
    ),
  };
}
