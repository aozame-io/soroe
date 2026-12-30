/** What the index says about a stories file it cannot read: the file, the place, the reason. */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';

const roots: string[] = [];
afterAll(async () => {
  await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })));
});

async function project(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'soroe-index-errors-'));
  roots.push(root);
  await Promise.all(Object.entries(files).map(([path, text]) => Bun.write(join(root, path), text)));
  return root;
}

test('a syntax error is named with its line and column, and the other files stay', async () => {
  const root = await project({
    'src/bad.stories.ts': 'export default {};\nexport const A = { args: { x: } };\n',
    'src/nometa.stories.ts': 'export const A = {};\n',
    'src/good.stories.ts': "export default { title: 'Good' };\nexport const A = {};\n",
  });
  const { index, errors, files } = await buildIndex(await loadConfig(root));
  const [bad, noMeta, ...rest] = errors.toSorted();
  expect(bad).toMatch(/^src\/bad\.stories\.ts:2:31: Unexpected \}/u);
  expect(noMeta).toMatch(/^src\/nometa\.stories\.ts: CSF: missing default export/u);
  expect(rest).toEqual([]);
  expect(Object.keys(index.entries)).toEqual(['good--a']);
  // What cannot be parsed would fail the whole bundle
  expect(files.map((f) => basename(f)).toSorted()).toEqual([
    'good.stories.ts',
    'nometa.stories.ts',
  ]);
});

test('several syntax errors in one file: the first one is told, with its line', async () => {
  const root = await project({
    'src/bad.stories.ts':
      'export default { title: \n};\nexport const A = { args: { x: 1 };\nlet = ;\n',
  });
  const { errors, files } = await buildIndex(await loadConfig(root));
  expect(errors).toHaveLength(1);
  expect(errors[0]).toMatch(/^src\/bad\.stories\.ts:2:1: .+\n {4}\};$/u);
  expect(files).toEqual([]);
});

describe('globs that find no file are told', () => {
  const STORY = "export default { title: 'Good' };\nexport const A = {};\n";
  const notesOf = async (files: Record<string, string>): Promise<string[]> => {
    const { notes } = await buildIndex(await loadConfig(await project(files)));
    return notes;
  };

  test('one line for the defaults, only when both are empty', async () => {
    const [note, ...more] = await notesOf({ 'src/a.ts': '' });
    expect(note).toMatch(/^no story files found \(src\/.+, stories\/.+\)$/u);
    expect(more).toEqual([]);
    expect(await notesOf({ 'src/a.stories.ts': STORY })).toEqual([]);
  });

  test("each of the config's own", async () => {
    const config = "export default { stories: ['sr/**/*.stories.ts', 'src/**/*.stories.ts'] };";
    expect(await notesOf({ 'soroe.config.ts': config, 'src/a.stories.ts': STORY })).toEqual([
      'soroe.config.ts: stories: no file matches "sr/**/*.stories.ts"',
    ]);
  });
});
