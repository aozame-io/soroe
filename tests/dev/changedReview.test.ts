/** `soroe build --review <ref>`: the list of the stories that a branch changed, in the built catalog. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { parse } from '#vendor/valibot.js';

import { buildStatic } from '../../src/server/build/static';
import { changedFiles } from '../../src/server/project/git';
import { changedDocs } from '../../src/server/review/changedDocs';
import { ChangedStories } from '../../src/shared/options/reviews';
import type { StoryIndex } from '../../src/shared/types';

/**
 * Card.stories → card.ts → card.module.css → tokens.css (`@import`) and base.module.css (`composes`)
 * Page.stories → page.ts → card.ts
 * .soroe/preview.ts → global.css
 */
const root = await mkdtemp(join(tmpdir(), 'soroe-changed-review-'));
afterAll(() => rm(root, { recursive: true, force: true }));

const story = (file: string): string =>
  `import { view } from './${file}';\nexport default { render: () => view() };\nexport const Basic = {};\n`;
const CARD =
  "import s from './card.module.css';\nexport const view = () => document.createTextNode(s.card);\n";
const PAGE = "import { view as card } from './card';\nexport const view = () => [card()];\n";
const CONFIG = "export default { renderer: 'vanilla', stories: ['src/**/*.stories.ts'] };\n";
const files: Record<string, string> = {
  'soroe.config.ts': CONFIG,
  '.soroe/preview.ts': "import './global.css';\nexport default {};",
  '.soroe/global.css': 'body { margin: 0; }',
  '.gitignore': 'out*\nnode_modules',
  'src/card.ts': CARD,
  'src/card.module.css':
    "@import 'tokens.css';\n.card { composes: base from './base.module.css'; }",
  'src/tokens.css': ':root { --gap: 4px; }',
  'src/base.module.css': '.base { color: red; }',
  'src/page.ts': PAGE,
  'src/Card.stories.ts': story('card'),
  'src/Page.stories.ts': story('page'),
  'src/unused.css': 'p { margin: 0; }',
  'docs/guide.md': '# Guide\n\nOld words.\n',
  'docs/gone.md': '# Gone\n',
  'notes/gone.md': 'no page of the catalog\n',
  'pages/Made.mdx': "import Ja from './ja/Made.mdx';\n\n# Made\n",
  'pages/ja/Made.mdx': 'まえ\n',
  'pages/日本 語.mdx': 'one\n',
};

const write = (path: string, text: string): Promise<number> => Bun.write(join(root, path), text);
const writeAll = (all: Record<string, string>): Promise<number[]> =>
  Promise.all(Object.entries(all).map(([path, text]) => write(path, text)));

async function git(...args: string[]): Promise<string> {
  const who = ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false'];
  const res = await Bun.$`git ${who} ${args}`.cwd(root).quiet();
  return res.stdout.toString().trim();
}

async function commit(message: string): Promise<void> {
  await git('add', '.');
  await git('commit', '-q', '-m', message);
}

/** Starts a branch from main with one commit that writes `changes`, and builds it. */
async function reviewOf(name: string, changes: Record<string, string>): Promise<unknown> {
  await git('checkout', '-q', '-b', name, 'main');
  await writeAll(changes);
  await commit(name);
  const outDir = join(root, `out-${name}`);
  await buildStatic({ cwd: root, outDir, quiet: true, review: 'main' });
  return Bun.file(join(outDir, 'review.json')).json();
}

beforeAll(async () => {
  await writeAll(files);
  await git('init', '-q', '-b', 'main');
  await commit('init');
});

describe('soroe build --review', () => {
  test('lists new, modified and related stories', async () => {
    const review = await reviewOf('component', {
      'src/card.ts': CARD.replace('s.card', "s.card + '!'"),
      'src/New.stories.ts': story('page'),
    });
    expect(review).toEqual({
      since: 'main',
      new: ['new--basic'],
      modified: ['card--basic'],
      affected: ['page--basic'],
      shared: [],
      unreachable: [],
      docs: [],
    });
  });

  test.each([
    ['sheet', 'src/card.module.css', '.card { color: blue; }'],
    ['tokens', 'src/tokens.css', ':root { --gap: 8px; }'],
    ['base', 'src/base.module.css', '.base { color: blue; }'],
  ])('follows style sheets, and what they import (%s)', async (name, path, text) => {
    expect(await reviewOf(name, { [path]: text })).toMatchObject({
      modified: ['card--basic'],
      affected: ['page--basic'],
      unreachable: [],
    });
  });

  test('names the files whose effect the list cannot show', async () => {
    const review = await reviewOf('shared', {
      '.soroe/global.css': 'body { margin: 1px; }',
      'soroe.config.ts': `${CONFIG}// changed\n`,
      'src/unused.css': 'p { margin: 1px; }',
    });
    expect(review).toMatchObject({
      new: [],
      modified: [],
      affected: [],
      shared: ['.soroe/global.css', 'soroe.config.ts'],
      unreachable: ['src/unused.css'],
    });
  });

  test('the page knows about the list, only when there is one', async () => {
    const page = (dir: string): Promise<string> => Bun.file(join(root, dir, 'index.html')).text();
    expect(await page('out-shared')).toContain('"review":true');
    const plain = await buildStatic({ cwd: root, outDir: join(root, 'out-plain'), quiet: true });
    expect(plain.files).not.toContain('review.json');
    expect(await page('out-plain')).not.toContain('"review"');
  });

  test('several points: each catalog of `compare` gets the list since its own ref', async () => {
    await git('checkout', '-q', 'main');
    await git('tag', 'v1.0');
    await write('src/page.ts', PAGE.replace('[card()]', 'card()'));
    await commit('after the release');
    await git('checkout', '-q', '-b', 'points', 'main');
    await write('src/card.ts', CARD.replace('s.card', "'card'"));
    await commit('points');
    const outDir = join(root, 'out-points');
    const compare = [
      { url: './main', title: 'main' },
      { url: './v1', title: 'v1.0', ref: 'v1.0' },
      { url: './old', title: 'old' },
    ];
    const built = await buildStatic({ cwd: root, outDir, quiet: true, review: 'main', compare });
    const read = (file: string): Promise<unknown> => Bun.file(join(outDir, file)).json();
    // Since main: the card. Since the release: the page too, which main changed after it
    expect(await read('review.json')).toMatchObject({
      since: 'main',
      modified: ['card--basic'],
      affected: ['page--basic'],
    });
    expect(await read('review-v1-0.json')).toMatchObject({
      since: 'v1.0',
      modified: ['card--basic', 'page--basic'],
      affected: [],
    });
    expect(built.files).not.toContain('review-old.json');
    const page = await Bun.file(join(outDir, 'index.html')).text();
    expect(page).toContain('"review":true,"reviews":{"v1-0":"review-v1-0.json"}');
  });

  test('fails on a ref that git does not know, instead of showing an empty list', async () => {
    const outDir = join(root, 'out-unknown');
    const built = buildStatic({ cwd: root, outDir, quiet: true, review: 'nope' });
    expect(await built.catch(String)).toContain('--review: `nope` is not a git ref');
  });
});

describe('the docs pages in the list', () => {
  test('a changed, a new and a deleted page, each with its lines', async () => {
    await git('checkout', '-q', '-b', 'pages', 'main');
    await git('rm', '-q', 'docs/gone.md', 'notes/gone.md');
    await writeAll({ 'docs/guide.md': '# Guide\n\nNew words.\n', 'docs/new.md': '# New\n' });
    await commit('pages');
    const outDir = join(root, 'out-pages');
    await buildStatic({ cwd: root, outDir, quiet: true, review: 'main' });
    const list = parse(ChangedStories, await Bun.file(join(outDir, 'review.json')).json());
    expect(list).toMatchObject({ modified: [], unreachable: [] });
    expect(list.docs.map((d): string[] => [d.status, d.file])).toEqual([
      ['modified', 'docs/guide.md'],
      ['new', 'docs/new.md'],
      ['deleted', 'docs/gone.md'],
    ]);
    const [guide = '', added = '', gone = ''] = list.docs.map((d): string => d.patch);
    expect(guide).toContain('\n-Old words.\n+New words.\n');
    expect(added).toContain('\n+# New\n');
    expect(gone).toContain('\n-# Gone\n');
    // What draws them brings its own styles: the page still links those of the whole manager
    const page = await Bun.file(join(outDir, 'index.html')).text();
    expect(page).toMatch(/<link rel="stylesheet" href="\.\/assets\/manager-\w+\.css">/u);
  });

  test('the words of comments stay out of the catalog', async () => {
    await git('checkout', '-q', 'main');
    await writeAll({
      'docs/noted.md': '# Noted\n\n<!-- secret -->\n\nOld.\n',
      'docs/quiet.md': '# Quiet\n\n<!-- secret -->\n',
    });
    await commit('notes');
    await git('checkout', '-q', '-b', 'comments', 'main');
    await writeAll({
      'docs/noted.md': '# Noted\n\n<!-- secret,\nlonger -->\n\nNew. {/* secret */}\n',
      'docs/quiet.md': '# Quiet\n\n<!-- another secret -->\n\n<!-- secret -->\n',
      'docs/zero.md': '<!-- secret -->\n',
    });
    await commit('comments');
    const outDir = join(root, 'out-comments');
    await buildStatic({ cwd: root, outDir, quiet: true, review: 'main' });
    const text = await Bun.file(join(outDir, 'review.json')).text();
    expect(text).not.toContain('secret');
    // Nothing that shows changed in the other page
    const { docs } = parse(ChangedStories, JSON.parse(text));
    expect(docs.map((d): string => d.file)).toEqual(['docs/noted.md', 'docs/zero.md']);
    expect(docs[0]?.patch).toMatch(/^-Old\.\n(?:\+\n)*\+New\.$/mu);
  });

  test('a page has the changes to the pages it imports, whatever the git settings', async () => {
    await git('checkout', '-q', '-b', 'imported', 'main');
    // They change what `git diff` writes
    await git('config', 'diff.noprefix', 'true');
    await git('config', 'color.ui', 'always');
    await writeAll({ 'pages/ja/Made.mdx': 'あと\n', 'pages/日本 語.mdx': 'two\n' });
    await commit('imported');
    await write('pages/Untracked.mdx', '# Not added\n');
    const entries = ['Made', '日本 語', 'Untracked'].map((name) => ({
      id: name,
      title: name,
      name: 'Docs',
      exportName: '',
      importPath: `./pages/${name}.mdx`,
      type: 'docs' as const,
      tags: [],
    }));
    const index: StoryIndex = { v: 5, entries: Object.fromEntries(entries.map((e) => [e.id, e])) };
    const changed = await changedFiles(root, 'main');
    if (typeof changed === 'string') throw new Error(changed);
    const docs = await changedDocs({ root, stories: ['pages/*.mdx'], docs: [] }, index, changed);
    expect(docs.map((d) => [d.status, d.file])).toEqual([
      ['modified', 'pages/Made.mdx'],
      ['modified', 'pages/日本 語.mdx'],
      ['new', 'pages/Untracked.mdx'],
    ]);
    const [made, spaced, untracked] = docs.map((d) => d.patch);
    expect(made).toContain('--- a/pages/ja/Made.mdx\n+++ b/pages/ja/Made.mdx\n@@');
    expect(made).toContain('\n-まえ\n+あと\n');
    expect(spaced).toContain('\n-one\n+two\n');
    expect(untracked).toContain('\n+# Not added\n');
  });
});
