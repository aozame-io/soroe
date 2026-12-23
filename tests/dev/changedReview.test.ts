/** `soroe build --review <ref>`: the list of the stories that a branch changed, in the built catalog. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildStatic } from '../../src/build/static';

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
  'src/page.ts': "export { view } from './card';",
  'src/Card.stories.ts': story('card'),
  'src/Page.stories.ts': story('page'),
  'src/unused.css': 'p { margin: 0; }',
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
  test('lists new, modified and related stories, with the commit that was built', async () => {
    const review = await reviewOf('component', {
      'src/card.ts': `${CARD}// changed\n`,
      'src/New.stories.ts': story('page'),
    });
    expect(review).toEqual({
      since: 'main',
      head: await git('rev-parse', 'HEAD'),
      new: ['new--basic'],
      modified: ['card--basic'],
      affected: ['page--basic'],
      shared: [],
      unreachable: [],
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
    await write('src/page.ts', "export { view } from './card';\n// after the release\n");
    await commit('after the release');
    await git('checkout', '-q', '-b', 'points', 'main');
    await write('src/card.ts', `${CARD}// on the branch\n`);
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
