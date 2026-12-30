/** The list of changed stories follows names: which part of a file changed, and which story uses it. */
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';
import { listChanged, storyUsage } from '../../src/server/project/listChanged';
import { changedReviews } from '../../src/server/review/changed';

const root = await realpath(await mkdtemp(join(tmpdir(), 'soroe-changed-parts-')));
afterAll(() => rm(root, { recursive: true, force: true }));

/** Every component comes from one entry, `ui/index.ts`, as in most libraries. */
const FILES: Record<string, string> = {
  'soroe.config.ts': "export default { renderer: 'vanilla', stories: ['src/**/*.stories.ts'] };\n",
  '.soroe/preview.ts':
    "import { words } from '../ui';\nexport default { parameters: { words } };\n",
  'ui/index.ts':
    "import './reset.css';\nexport { Badge, type BadgeProps } from './badge';\nexport * from './button';\nexport { Card as Panel } from './card';\nexport { default as Chip } from './Chip.vue';\nexport { words } from './words';\nexport const VERSION = 1;\n",
  'ui/reset.css': '* { margin: 0; }',
  'ui/badge.ts':
    "import s from './badge.module.css';\nexport type BadgeProps = { tone: string };\nexport const Badge = () => s.badge;\n",
  'ui/badge.module.css': '.badge { color: red; }',
  'ui/button.ts':
    "import './button.css';\nimport { size } from './size';\nexport const Button = () => size();\nexport const IconButton = () => 'icon';\nButton.label = 'button';\n",
  'ui/wide.ts': "export const Button = () => 'wide';\nexport const IconButton = Button;\n",
  'ui/button.css': 'button { color: red; }',
  'ui/size.ts':
    "export const size = () => LARGE;\nconst LARGE = 'large';\nexport const small = () => 'small';\n",
  'ui/card.ts':
    "import { Badge } from './badge';\nexport function Card() {\n  return Badge();\n}\n",
  'ui/Chip.vue': "<script setup>\nimport { small } from './size';\n</script>\n",
  'ui/words.ts': "export const words = { ok: 'OK' };\n",
  'src/Badge.stories.ts':
    "import { Badge } from '../ui';\nconst meta = { component: Badge };\nexport default meta;\nexport const Basic = {};\n",
  'src/Button.stories.ts':
    "import { Button, IconButton } from '../ui';\nexport default { component: Button };\nexport const Basic = {};\nexport const Icon = { render: () => IconButton() };\nIcon.args = { on: true };\n",
  'src/Panel.stories.ts':
    "import { Panel } from '../ui';\nexport default { component: Panel };\nexport const Basic = {};\n",
  'src/Page.stories.ts':
    "import * as ui from '../ui/badge';\nexport default { title: 'Page' };\nexport const Basic = { render: () => ui.Badge() };\nexport const Later = { render: () => import('../ui/size') };\n",
  'src/Chip.stories.ts':
    "import { Chip } from '../ui';\nexport default { component: Chip };\nexport const Basic = {};\n",
};

async function git(...args: string[]): Promise<void> {
  const who = ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false'];
  await Bun.$`git ${who} ${args}`.cwd(root).quiet();
}

beforeAll(async () => {
  await Promise.all(Object.entries(FILES).map(([path, text]) => Bun.write(join(root, path), text)));
  await git('init', '-q', '-b', 'main');
  await git('add', '.');
  await git('commit', '-q', '-m', 'init');
});
beforeEach(async () => {
  await git('checkout', '-q', '-f', 'main');
  await git('clean', '-fdq');
});

/** Changes one file, and gives the stories by how they are listed. */
async function changed(path: string, from: string, to: string) {
  const before = FILES[path] ?? '';
  expect(before).toContain(from);
  await Bun.write(join(root, path), before.replace(from, to));
  const config = await loadConfig(root);
  const { index } = await buildIndex(config);
  const [review] = await changedReviews(config, index, [{ since: 'main' }]);
  return review;
}
const NONE = { new: [], modified: [], affected: [], shared: [], unreachable: [] };
const ALL = [
  'badge--basic',
  'button--basic',
  'button--icon',
  'chip--basic',
  'page--basic',
  'page--later',
  'panel--basic',
];

describe('the stories of a change to a component behind one entry', () => {
  test('its styles: its own stories first, then those that show it', async () => {
    expect(await changed('ui/badge.module.css', 'red', 'blue')).toMatchObject({
      modified: ['badge--basic'],
      affected: ['page--basic', 'panel--basic'],
      shared: [],
    });
  });

  test('a style sheet imported for its effect belongs to the component beside it', async () => {
    expect(await changed('ui/button.css', 'red', 'blue')).toMatchObject({
      modified: ['button--basic', 'button--icon'],
      affected: [],
    });
  });

  test('one of two components in a file, or a story', async () => {
    expect(await changed('ui/button.ts', "'icon'", "'i'")).toMatchObject({
      modified: ['button--icon'],
      affected: [],
    });
    await git('checkout', '-q', '-f', 'main');
    expect(await changed('src/Button.stories.ts', 'on: true', 'on: false')).toMatchObject({
      modified: ['button--icon'],
      affected: [],
    });
  });

  test('a property set after the declaration is a part of it', async () => {
    expect(await changed('ui/button.ts', "'button'", "'b'")).toMatchObject({
      modified: ['button--basic', 'button--icon'],
    });
  });

  test('a function that it calls, and what that one uses', async () => {
    expect(await changed('ui/size.ts', "'large'", "'l'")).toMatchObject({
      modified: ['page--later'],
      affected: ['button--basic', 'button--icon'],
    });
  });

  test('a single-file component', async () => {
    expect(await changed('ui/size.ts', "'small'", "'s'")).toMatchObject({
      modified: ['page--later'],
      affected: ['chip--basic'],
    });
    await git('checkout', '-q', '-f', 'main');
    expect(await changed('ui/Chip.vue', '</script>', '</script><b/>')).toMatchObject({
      modified: ['chip--basic'],
      affected: [],
    });
  });
});

describe('a change that no story shows', () => {
  test.each([
    ['a comment', 'ui/badge.ts', 'export const', '// why\nexport const'],
    ['a comment in a style sheet', 'ui/badge.module.css', '.badge', '/* why */\n.badge'],
    ['a type', 'ui/badge.ts', 'tone: string', "tone: 'a' | 'b'"],
    ['the formatting', 'ui/badge.ts', '() => s.badge', '() =>\n  s.badge'],
    [
      'a new export',
      'ui/index.ts',
      'export const VERSION',
      'export const NEW = 2;\nexport const VERSION',
    ],
    ['an export that no story takes', 'ui/index.ts', 'VERSION = 1', 'VERSION = 2'],
  ])('%s', async (_, path, from, to) => {
    expect(await changed(path, from, to)).toMatchObject(NONE);
  });
});

describe('a change to what runs when the entry loads', () => {
  test.each([
    ['its style sheet', 'ui/reset.css', '0', '1px'],
    [
      'a statement',
      'ui/index.ts',
      'export const VERSION',
      'globalThis.ui = 1;\nexport const VERSION',
    ],
    [
      'one in a component nobody took',
      'ui/words.ts',
      'export',
      "customElements.define('x-a', A);\nexport",
    ],
  ])('%s: every story that loads it', async (_, path, from, to) => {
    const review = await changed(path, from, to);
    // The page takes the badge from its own file, not from the entry
    const page = new Set(['page--basic', 'page--later']);
    expect([...(review?.modified ?? []), ...(review?.affected ?? [])].toSorted()).toEqual(
      ALL.filter((id) => !page.has(id)),
    );
    expect(review?.shared).toEqual([path]);
  });
});

test('what the preview uses is named, not listed for every story', async () => {
  expect(await changed('ui/words.ts', "'OK'", "'Yes'")).toMatchObject({
    ...NONE,
    shared: ['ui/words.ts'],
  });
});

test('an export that now comes from another file', async () => {
  await Bun.write(join(root, 'ui/badge2.ts'), 'export const Badge = () => 2;\n');
  const review = await changed('ui/index.ts', "from './badge'", "from './badge2'");
  expect(review).toMatchObject({ modified: ['badge--basic'], affected: [], unreachable: [] });
});

test('an `export *` that now leads to a file that was there already', async () => {
  expect(await changed('ui/index.ts', "'./button'", "'./wide'")).toMatchObject({
    modified: ['button--basic', 'button--icon'],
    affected: [],
  });
});

test('a module that does not parse counts whole', async () => {
  expect(
    await changed('ui/badge.ts', 'export const Badge', 'export const = ; Badge'),
  ).toMatchObject({ modified: ['badge--basic'], affected: ['page--basic', 'panel--basic'] });
});

test('without a change, the project is not read', async () => {
  const config = await loadConfig(root);
  const { index } = await buildIndex(config);
  let read = 0;
  const usage = () => {
    read += 1;
    return storyUsage(root, index);
  };
  const project = { root, index, usage, configFiles: [] };
  expect(await listChanged(project, undefined)).toMatchObject({ stories: [] });
  expect(read).toBe(0);
});
