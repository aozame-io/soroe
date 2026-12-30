/**
 * Records what Storybook's own functions answer for story ids, names, titles and order, on inputs
 * fast-check makes. tests/oracles/catalog/storybookAnswers.test.ts holds Soroe to the answers, so Storybook
 * itself is not a dependency. Run it again when a new Storybook version is followed:
 *
 *   mkdir /tmp/storybook && cd /tmp/storybook && npm pack storybook@11.0.7 && tar xf storybook-*.tgz
 *   bun scripts/storybook/storybookAnswers.ts /tmp/storybook/package && mise run fmt
 */
import { join } from 'node:path';

import {
  array,
  boolean,
  constantFrom,
  integer,
  letrec,
  oneof,
  option,
  record,
  sample,
  string,
  tuple,
  type Arbitrary,
} from 'fast-check';

import { isRecord } from '../../src/shared/guards';
import type { Answers, SortCase, TitleCase } from '../../tests/oracles/catalog/storybookAnswers';

const [dir] = Bun.argv.slice(2);
if (dir === undefined)
  throw new Error('Usage: bun scripts/storybook/storybookAnswers.ts <storybook package>');

type Sb = {
  toId: (kind: string, name?: string) => string;
  storyNameFromExport: (key: string) => string;
  combineTags: (...tags: string[]) => string[];
  sortStoriesV7: (entries: unknown[], sort: unknown, files: string[]) => { id: string }[];
  userOrAutoTitleFromSpecifier: (
    file: string,
    entry: unknown,
    title?: string,
  ) => string | undefined;
  normalizeStoriesEntry: (entry: unknown, dirs: object) => unknown;
};
const load = async (path: string): Promise<object> => {
  const module: unknown = await import(join(dir, 'dist', path));
  if (typeof module !== 'object' || module === null) throw new Error(`Nothing in ${path}`);
  return module;
};
const loaded: unknown = {
  ...(await load('csf/csf-utils.js')),
  ...(await load('preview-api/index.js')),
  ...(await load('common/index.js')),
};
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Storybook の配布物を実行時に読むので、型は手で書く
const sb = loaded as Sb;

/** The answer, or `null` where Storybook throws. */
function answer<T>(ask: () => T): T | null {
  try {
    return ask();
  } catch {
    return null;
  }
}

async function make<T>(of: Arbitrary<T>, numRuns: number): Promise<T[]> {
  const made = await sample(of, { numRuns, seed: 1 });
  return [...new Map(made.map((value) => [JSON.stringify(value), value])).values()];
}

const charsOf = (text: string): Arbitrary<string> => constantFrom(...text.split(/(?:)/u));

// Letters, digits, every separator Storybook knows, and characters that change length with case
const char = oneof(
  charsOf('aZbQ019 _-./\\|~’–—¿\'`!@#$%^&*()+=?;:",<>{}[]ßſKİÉ通ボ한😀•'),
  string({ unit: 'grapheme', minLength: 1, maxLength: 1 }),
);
const text = array(char, { maxLength: 10 }).map((chars) => chars.join(''));
const pairs = await make(tuple(text, text), 150);
const ids = pairs.map(([title, name]): Answers['ids'][number] => [
  title,
  name,
  answer(() => sb.toId(title, name)),
]);
const keys = await make(
  array(charsOf('aZbQ019_$.- 通ボÉ'), { minLength: 1, maxLength: 10 }).map((c) => c.join('')),
  150,
);
const names = keys.map((key): Answers['names'][number] => [key, sb.storyNameFromExport(key)]);
const tagLists = await make(array(constantFrom('a', 'b', '!a', '!b', '!!a', '!', '', ' ')), 60);
const tags = tagLists.map((list): Answers['tags'][number] => [list, sb.combineTags(...list)]);

const folder = constantFrom('src', 'ui', 'Button', 'button', 'index', 'stories', 'a.b', '通常');
const base = constantFrom('Button', 'button', 'index', 'INDEX', 'stories', 'a.b', 'Card.story');
const file = tuple(array(folder, { maxLength: 3 }), base, constantFrom('.stories.tsx', '.mdx')).map(
  ([folders, name, ext]) => [...folders, `${name}${ext}`].join('/'),
);
const stories = oneof(
  constantFrom('src/**/*.stories.tsx', './src/**/*.mdx', '**/*', './ui/*.stories.tsx'),
  record(
    {
      directory: constantFrom('src', './src', 'src/', '.', 'ui'),
      files: constantFrom('**/*.stories.tsx', '*.mdx', '**/*'),
      titlePrefix: constantFrom('', 'Pre', 'A/B', '/A/', 'A//B', '/'),
    },
    { requiredKeys: ['directory'] },
  ),
);
const ownTitle = option(constantFrom('X', 'A/B', '/A', 'A/', 'A//B', ' A / B '), {
  nil: undefined,
});
const titleInputs = await make(tuple(file, stories, ownTitle), 1200);
const titles = titleInputs
  .flatMap(([path, entry, title]): TitleCase[] => {
    const dirs = { configDir: '/w', workingDir: '/w' };
    const got = sb.userOrAutoTitleFromSpecifier(
      `./${path}`,
      sb.normalizeStoriesEntry(entry, dirs),
      title,
    );
    return got === undefined ? [] : [{ file: path, stories: entry, title, answer: got }];
  })
  .slice(0, 150);

const word = constantFrom('A', 'a', 'á', 'B', 'Item 2', 'Item 10', '*', '', ' A', 'Z');
const title = tuple(array(word, { minLength: 1, maxLength: 4 }), constantFrom('/', ' / ')).map(
  ([parts, slash]) => parts.join(slash),
);
const { order } = letrec<{ order: SortCase['order'] }>((tie) => ({
  order: array(oneof({ maxDepth: 3 }, word, tie('order')), { maxLength: 6 }),
}));
const files = ['./3', './1', './4', './0', './2'];
const entries = array(record({ title, name: word, file: integer({ min: 0, max: 4 }) }), {
  minLength: 2,
  maxLength: 7,
});
const method = constantFrom('alphabetical' as const, 'configure' as const);
const locales = constantFrom('en', 'sv', '');
const config = record({ order, method, includeNames: boolean(), locales }, { requiredKeys: [] });
type Indexed = { id: string };
/**
 * Whether Storybook's rules put these entries in one order. They can contradict each other
 * (`method: 'configure'`: `A/B` = `C`, `C` = `A`, but `A` < `A/B`), and then the answer depends on
 * how the engine sorts, even from run to run.
 */
function oneOrder(list: Indexed[], sort: unknown): boolean {
  const moves = (a: Indexed, b: Indexed): boolean =>
    sb.sortStoriesV7([a, b], sort, files)[0]?.id === b.id;
  const sign = list.map((a) => list.map((b) => Number(moves(a, b)) - Number(moves(b, a))));
  const at = (i: number, j: number): number => sign[i]?.[j] ?? 0;
  const all = list.map((_, i) => i);
  return all.every((i) =>
    all.every((j) =>
      all.every((k) => at(i, j) > 0 || at(j, k) > 0 || at(i, k) === Math.min(at(i, j), at(j, k))),
    ),
  );
}
const sortInputs = await make(tuple(entries, config), 700);
const sorts = sortInputs.flatMap(([list, sort]): Answers['sorts'] => {
  // Storybook's index hands its sort the entries file by file
  const inFiles = list
    .map((e, i) => ({ ...e, id: String(i), importPath: `./${String(e.file)}` }))
    .toSorted((a, b) => files.indexOf(a.importPath) - files.indexOf(b.importPath));
  if (!oneOrder(inFiles, sort)) return [];
  const sorted = sb.sortStoriesV7(inFiles, sort, files);
  return [{ entries: list, sort, answer: sorted.map((e) => Number(e.id)) }];
});

const manifest: unknown = await Bun.file(join(dir, 'package.json')).json();
const out: Answers = {
  storybook: isRecord(manifest) ? String(manifest['version']) : '',
  files,
  ids,
  names,
  tags,
  titles,
  sorts: sorts.slice(0, 200),
};
await Bun.write('tests/oracles/catalog/storybookAnswers.json', `${JSON.stringify(out)}\n`);
