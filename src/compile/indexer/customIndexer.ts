/**
 * Storybook's custom indexers (`experimental_indexers` in main.ts and in addon presets): how files
 * that are not CSF, or not named like story files, become entries of the index. The hooks run in
 * Storybook's order (the built-in CSF indexer, addon presets, the config) and the first indexer
 * whose `test` matches a file reads it.
 */
import { relative, resolve } from 'node:path';

import { picklist } from '#vendor/valibot.js';

import { combineTags, storyNameFromExport, toId } from '../../shared/csf/csf';
import { isRecord } from '../../shared/guards';
import { fieldsOf, itemsOf } from '../../shared/model/lists';
import { Path, Word } from '../../shared/model/names';
import { read } from '../../shared/model/read';
import { text } from '../../shared/model/text';
import type { Indexer, IndexInput } from '../../shared/options/define';
import type { IndexEntry } from '../../shared/types';
import type { MetaFacts } from './mdx';
import { importPathOf } from './storiesSpec';

/** An `experimental_indexers` hook: gets the indexers so far and returns the full list. */
export type IndexerHook = (existing: Indexer[]) => unknown;

/** Module paths Storybook leaves to a bundler plugin instead of the file system. */
export const isVirtual = (path: string): boolean => path.startsWith('virtual:');

function isIndexer(v: unknown): v is Indexer {
  return isRecord(v) && v['test'] instanceof RegExp && typeof v['createIndex'] === 'function';
}

/** `experimental_indexers` of a config file or a preset: a function, or a list added to the others. */
export function toIndexerHook(value: unknown, ...options: unknown[]): IndexerHook | undefined {
  if (typeof value === 'function') {
    return (existing) => {
      const out: unknown = Reflect.apply(value, undefined, [existing, ...options]);
      return out;
    };
  }
  if (!Array.isArray(value)) return undefined;
  const added: unknown[] = value;
  return (existing) => [...existing, ...added];
}

/** Runs the hooks in order, starting from the built-in indexers. */
export async function applyIndexers(
  builtin: Indexer[],
  hooks: readonly IndexerHook[],
): Promise<Indexer[]> {
  let indexers = builtin;
  // oxlint-disable-next-line no-restricted-syntax -- each hook gets the previous one's result
  for (const hook of hooks) {
    // oxlint-disable-next-line no-await-in-loop -- as above
    const out = await hook(indexers);
    if (!Array.isArray(out) || !out.every((i) => isIndexer(i)))
      throw new TypeError('experimental_indexers must return a list of { test, createIndex }');
    indexers = out;
  }
  return indexers;
}

/** What an indexer returns. Texts that are shown are cut later, with those of every file (./shownTexts.ts). */
const Text = text('IndexText', { min: 0, max: 1_000_000 });
const Input = fieldsOf({
  type: picklist(['story', 'docs']),
  exportName: Text,
  importPath: Path,
  name: Text,
  title: Text,
  metaId: Text,
  tags: itemsOf(Word),
  metaTags: itemsOf(Word),
  __id: Text,
  subtype: picklist(['story', 'test']),
  parent: Text,
  parentName: Text,
});

function toInput(value: unknown): IndexInput {
  const input = read(Input, value);
  if (input?.exportName === undefined)
    throw new TypeError('an indexer returned an entry without an exportName');
  return {
    ...input,
    exportName: input.exportName,
    type: input.type ?? 'story',
    subtype: input.subtype ?? 'story',
  };
}

export type CustomIndex = {
  entries: IndexEntry[];
  meta: MetaFacts;
  /** What the catalog imports for the entries: absolute paths, or `virtual:` modules. */
  modules: string[];
};

/** Runs `indexer` on `file` and turns what it returns into index entries, as Storybook does. */
export async function indexWith(
  indexer: Indexer,
  file: string,
  o: { root: string; projectTags: readonly string[]; makeTitle: (userTitle?: string) => string },
): Promise<CustomIndex> {
  const result: unknown = await indexer.createIndex(file, { makeTitle: o.makeTitle });
  if (!Array.isArray(result)) throw new TypeError('createIndex() must return a list of entries');
  const inputs = result.map(toInput);
  const modules = new Set<string>();
  const stories = inputs.map((input): IndexEntry => {
    const { __id: ownId, title = o.makeTitle() } = input;
    const target = input.importPath ?? file;
    const module = isVirtual(target) ? target : resolve(o.root, target);
    modules.add(module);
    const isTest = input.subtype === 'test';
    return {
      id: ownId ?? toId(input.metaId ?? title, storyNameFromExport(input.exportName)),
      title,
      name: input.name ?? storyNameFromExport(input.exportName),
      exportName: input.exportName,
      importPath: isVirtual(module)
        ? module
        : importPathOf(relative(o.root, module).replaceAll('\\', '/')),
      type: 'story',
      subtype: isTest ? 'test' : 'story',
      ...(isTest ? { parent: input.parent, parentName: input.parentName } : {}),
      tags: combineTags(...o.projectTags, ...(input.tags ?? [])),
    };
  });
  const [input] = inputs;
  const [first] = stories;
  const metaTags = input?.metaTags ?? input?.tags ?? [];
  const docs: IndexEntry[] =
    first !== undefined && stories.some((e) => e.tags.includes('autodocs'))
      ? [
          {
            id: toId(input?.metaId ?? first.title, 'docs'),
            title: first.title,
            name: 'Docs',
            exportName: '',
            importPath: first.importPath,
            type: 'docs',
            tags: combineTags(...o.projectTags, ...metaTags, 'autodocs'),
            storiesImports: [],
          },
        ]
      : [];
  return { entries: [...docs, ...stories], meta: { tags: metaTags }, modules: [...modules] };
}
