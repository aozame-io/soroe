/** `soroe test --changed [ref]`: which stories a git change concerns. */
import { afterAll, beforeAll, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cli } from '../../src/cli';
import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';
import { changedStories, onlyChanged } from '../../src/server/project/changedStories';
import { warmChrome } from '../support/chrome';

warmChrome();

/** A monorepo: the catalog is in `app/`, another package beside it. */
const repo = await realpath(await mkdtemp(join(tmpdir(), 'soroe-changed-stories-')));
const app = join(repo, 'app');
afterAll(() => rm(repo, { recursive: true, force: true }));

const story = (file: string): string =>
  `import { view } from './${file}';\nexport default { render: () => view() };\nexport const Basic = {};\nexport const Second = {};\n`;
const FILES: Record<string, string> = {
  'package.json': '{ "private": true }',
  'other/package.json': '{ "name": "other" }',
  'other/index.ts': 'export const other = 1;',
  'app/package.json': '{ "name": "app" }',
  'app/soroe.config.ts':
    "export default { renderer: 'vanilla', stories: ['src/**/*.stories.ts'], staticDirs: ['public'], addons: ['./addons/frame'] };\n",
  'app/addons/frame/preview.ts': "import './frame';\nexport const parameters = {};",
  'app/addons/frame/frame.ts': 'export const frame = 1;',
  'app/.soroe/preview.ts': "import './global.css';\nexport default {};",
  'app/.soroe/global.css': 'body { margin: 0; }',
  'app/.gitignore': 'node_modules\n',
  'app/public/logo.js': 'logo',
  'app/README.md': '# App',
  'app/tailwind.config.ts': 'export default {};',
  'app/src/data.json': '{}',
  'app/src/server.ts': 'export const server = 1;',
  'app/src/card.ts':
    "import './card.css';\nexport const view = () => document.createElement('hr');\n",
  'app/src/card.css':
    ".card { background: url('./card.svg'), url(data:image/png;base64,AA), url(https://x.test/a.png); }",
  'app/src/card.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>',
  'app/src/page.ts': "export { view } from './card';",
  'app/src/list.ts': "export const view = () => document.createElement('hr');\n",
  'app/src/Card.stories.ts': story('card'),
  'app/src/Page.stories.ts': story('page'),
  'app/src/List.stories.ts': story('list'),
};

async function git(...args: string[]): Promise<void> {
  const who = ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false'];
  await Bun.$`git ${who} ${args}`.cwd(repo).quiet();
}
const write = (path: string, text = '/* changed */'): Promise<number> =>
  Bun.write(join(repo, path), text);

const CARDS = ['card--basic', 'card--second', 'page--basic', 'page--second'];
const LISTS = ['list--basic', 'list--second'];

async function changed(since?: string) {
  const config = await loadConfig(app);
  const { index } = await buildIndex(config);
  const { ids, because } = await changedStories(config, index, since);
  return { ids: [...ids].toSorted((a, b) => a.localeCompare(b)), because };
}

beforeAll(async () => {
  await Promise.all(Object.entries(FILES).map(([path, text]) => write(path, text)));
  await git('init', '-q', '-b', 'main');
  await git('add', '.');
  await git('commit', '-q', '-m', 'init');
});
beforeEach(async () => {
  await git('checkout', '-q', '-f', 'main');
  await git('clean', '-fdq');
});

describe('the stories a change concerns', () => {
  test('none without a change', async () => {
    expect(await changed()).toEqual({ ids: [], because: undefined });
  });

  test('those that import the file, through components, style sheets and images', async () => {
    await write('app/src/card.svg', '<svg/>');
    expect(await changed()).toEqual({ ids: CARDS, because: undefined });
    await write('app/src/List.stories.ts', `${story('list')}// more\n`);
    expect(await changed()).toMatchObject({ ids: [...CARDS, ...LISTS].toSorted() });
  });

  test('a new file counts, and one moved or deleted', async () => {
    await write('app/src/New.stories.ts', story('list'));
    expect(await changed()).toMatchObject({ ids: ['new--basic', 'new--second'] });
    await rm(join(app, 'src/data.json'));
    expect(await changed()).toMatchObject({ because: 'app/src/data.json' });
  });

  test.each([
    'package.json',
    'bun.lock',
    'app/package.json',
    'app/tsconfig.json',
    'app/.soroe/global.css',
    'app/addons/frame/frame.ts',
    'app/public/logo.js',
    'app/tailwind.config.ts',
    'app/src/data.json',
    'app/src/__mocks__/session.ts',
  ])('every story for %s', async (file) => {
    await write(file, file.endsWith('.json') ? '{ "private": true, "x": 1 }' : undefined);
    expect(await changed()).toEqual({ ids: [...CARDS, ...LISTS].toSorted(), because: file });
  });

  test.each([
    'app/README.md',
    'app/src/server.ts',
    'other/package.json',
    'other/index.ts',
    'app/__visual__/linux/card--basic.png',
  ])('no story for %s', async (file) => {
    await write(file, '{ "x": 1 }');
    expect(await changed()).toEqual({ ids: [], because: undefined });
  });

  test('with a ref, what the branch committed, and not what the other branch did', async () => {
    await git('checkout', '-q', '-B', 'work');
    await write('app/src/list.ts', `${FILES['app/src/list.ts'] ?? ''}// work\n`);
    await git('commit', '-qam', 'work');
    expect(await changed()).toMatchObject({ ids: [] });
    await git('checkout', '-q', '-B', 'ahead', 'main');
    await write('app/src/card.css', '.card { color: red; }');
    await git('commit', '-qam', 'ahead');
    await git('checkout', '-q', 'work');
    expect(await changed('ahead')).toEqual({ ids: LISTS, because: undefined });
  });

  test('a ref git does not know stops the run', async () => {
    await expect(changed('nowhere')).rejects.toThrow('--changed: `nowhere` is not a git ref');
  });

  test('only narrows a choice made before', async () => {
    const config = await loadConfig(app);
    const { index } = await buildIndex(config);
    await write('app/src/card.svg', '<svg/>');
    const chosen = new Set(['card--basic', 'list--basic']);
    const only = await onlyChanged(true, chosen, index, async () => config);
    expect([...(only ?? [])]).toEqual(['card--basic']);
    // without --changed, the choice stays as it is and the config is not read
    const untouched = await onlyChanged(undefined, chosen, index, () => {
      throw new Error('not needed');
    });
    expect(untouched).toBe(chosen);
  });
});

test('the CLI runs them, with a ref or without, together with a filter', async () => {
  const out: string[] = [];
  const spy = spyOn(console, 'log').mockImplementation((...a: unknown[]) => {
    out.push(a.map(String).join(' '));
  });
  const run = async (...args: string[]): Promise<string> => {
    out.length = 0;
    await cli(['test', ...args, '--cwd', app]);
    return Bun.stripANSI(out.join('\n'));
  };
  try {
    expect(await run('--changed')).toContain('0 passed, 0 failed');
    await write('app/src/list.ts', `${FILES['app/src/list.ts'] ?? ''}// more\n`);
    expect(await run('--changed')).toContain('2 passed, 0 failed');
    expect(await run('second', '--changed', 'main')).toContain('1 passed, 0 failed');
    await write('app/public/logo.js');
    const all = await run('--changed');
    expect(all).toContain('every story: app/public/logo.js changed');
    expect(all).toContain('6 passed, 0 failed');
  } finally {
    spy.mockRestore();
    process.exitCode = 0;
  }
}, 60_000);
