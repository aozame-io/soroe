/** Change detection of the dev server: git changes become statuses, pushed to the manager. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';
import { changeBaseline } from '../../src/server/dev/changeBaseline';
import {
  changeDetection,
  scanChanges,
  type ChangesMessage,
} from '../../src/server/dev/changeDetection';
import { startDevServer, type DevServer } from '../../src/server/dev/server';
import type { StoryIndex } from '../../src/shared/types';
import { pick } from '../support/helpers';

let dir: string;
let srv: DevServer;

const git = async (...args: string[]): Promise<void> => {
  await Bun.$`git -c user.name=t -c user.email=t@t ${args}`.cwd(dir).quiet();
};

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-changes-'));
  await Bun.write(join(dir, 'soroe.config.js'), "export default { renderer: 'vanilla' };\n");
  await Bun.write(
    join(dir, 'src/button.js'),
    "export const button = () => '<button>Hi</button>';\n",
  );
  await Bun.write(
    join(dir, 'src/card.js'),
    "import { button } from './button.js';\nimport './card.css';\nexport const card = () => '<div>' + button() + '</div>';\n",
  );
  await Bun.write(join(dir, 'src/card.css'), 'div { color: blue; }');
  await Bun.write(
    join(dir, 'src/Button.stories.js'),
    "import { button } from './button.js';\nexport default { title: 'Button' };\nexport const Primary = { render: button };\n",
  );
  await Bun.write(
    join(dir, 'src/Card.stories.js'),
    "import { card } from './card.js';\nexport default { title: 'Card' };\nexport const Basic = { render: card };\n",
  );
  await Bun.write(join(dir, '.gitignore'), 'node_modules\ncache-*\n');
  await git('init', '-q');
  await git('add', '.');
  await git('commit', '-qm', 'init');
  srv = await startDevServer({ cwd: dir, renderer: 'vanilla', port: 16_406 });
});
afterAll(async () => {
  await srv.close();
  await rm(dir, { recursive: true, force: true });
});

const changes = async (): Promise<unknown> => {
  const res = await fetch(`${srv.url}__soroe/changes`);
  return res.json();
};

/** The changes once they settle on `expected` (scans run a moment after files change). */
async function until(expected: unknown): Promise<unknown> {
  const deadline = Date.now() + 5000;
  let last: unknown;
  // oxlint-disable-next-line no-restricted-syntax -- 待つあいだ繰り返し読む
  for (;;) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    last = await changes();
    if (JSON.stringify(last) === JSON.stringify(expected) || Date.now() > deadline) return last;
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(50);
  }
}

test('a clean tree has no changes', async () => {
  expect(await changes()).toEqual({});
});

test('an edit marks the closest stories modified, those further away related, new files new', async () => {
  const ws = new WebSocket(`${srv.url.replace('http', 'ws')}__soroe/ws`);
  const opened = Promise.withResolvers<undefined>();
  ws.addEventListener('open', () => opened.resolve(undefined), { once: true });
  await opened.promise;
  const pushed = Promise.withResolvers<unknown>();
  ws.addEventListener('message', (e) => {
    const msg: unknown = JSON.parse(String(e.data));
    if (pick(msg, 'type') === 'changes') pushed.resolve(msg);
  });
  await Bun.write(
    join(dir, 'src/button.js'),
    "export const button = () => '<button>Hey</button>';\n",
  );
  await Bun.write(
    join(dir, 'src/Badge.stories.js'),
    "export default { title: 'Badge' };\nexport const Basic = { render: () => '<b>1</b>' };\n",
  );
  const expected = {
    'badge--basic': 'status-value:new',
    'button--primary': 'status-value:modified',
    'card--basic': 'status-value:affected',
  };
  expect(await until(expected)).toEqual(expected);
  expect(pick(await pushed.promise, 'type')).toBe('changes');
  ws.close();
});

test('a story added to a file that had stories is new (not in the baseline index)', async () => {
  await Bun.write(
    join(dir, 'src/Card.stories.js'),
    "import { card } from './card.js';\nexport default { title: 'Card' };\nexport const Basic = { render: card };\nexport const Wide = { render: card };\n",
  );
  const expected = {
    'badge--basic': 'status-value:new',
    'button--primary': 'status-value:modified',
    'card--wide': 'status-value:new',
    // Still because of the button: the story itself is as it was
    'card--basic': 'status-value:affected',
  };
  expect(await until(expected)).toEqual(expected);
});

test('a change to a style sheet alone marks the stories of its component', async () => {
  await git('add', '.');
  await git('commit', '-qm', 'styles');
  expect(await until({})).toEqual({});
  await Bun.write(join(dir, 'src/card.css'), 'div { color: red; }');
  const expected = {
    'card--basic': 'status-value:modified',
    'card--wide': 'status-value:modified',
  };
  expect(await until(expected)).toEqual(expected);
});

test('a commit (watched in the git folder) clears them', async () => {
  await git('add', '.');
  await git('commit', '-qm', 'next');
  expect(await until({})).toEqual({});
});

test('the baseline of a clean commit is kept in the cache, a dirty start takes the index', async () => {
  const cacheDir = join(dir, 'cache-test');
  const index = (...ids: string[]): StoryIndex => ({
    v: 5,
    entries: Object.fromEntries(
      ids.map((id) => [
        id,
        {
          id,
          title: 'T',
          name: id,
          exportName: id,
          importPath: './x.js',
          type: 'story' as const,
          tags: [],
        },
      ]),
    ),
  });
  const first = changeBaseline(dir, cacheDir);
  expect(await first.newIds(index('a--b'))).toEqual([]);
  // a restart on the same commit compares with the saved entries
  const again = changeBaseline(dir, cacheDir);
  expect(await again.newIds(index('a--b', 'a--c'))).toEqual(['a--c']);
  await Bun.write(join(dir, 'dirty.txt'), 'x');
  // a commit while the tree is dirty keeps the baseline
  await again.gitChanged(index('a--b', 'a--c', 'a--d'));
  expect(await again.newIds(index('a--b', 'a--c', 'a--d'))).toEqual(['a--c', 'a--d']);
  const dirty = changeBaseline(dir, join(dir, 'cache-dirty'));
  expect(await dirty.newIds(index('x--y'))).toEqual([]);
  expect(await dirty.newIds(index('x--y', 'x--z'))).toEqual(['x--z']);
  await rm(join(dir, 'dirty.txt'));
});

test('outside a git repository there is nothing to detect', async () => {
  const plain = await mkdtemp(join(tmpdir(), 'soroe-nogit-'));
  try {
    await Bun.write(
      join(plain, 'a.stories.js'),
      "export default { title: 'A' };\nexport const B = {};\n",
    );
    const config = await loadConfig(plain, { renderer: 'vanilla' });
    const { index } = await buildIndex(config);
    expect(await scanChanges(config, index)).toEqual({});
    const sent: ChangesMessage[] = [];
    const detection = changeDetection(
      () => Promise.resolve({ config, index }),
      (m) => {
        sent.push(m);
      },
    );
    await detection.start(plain);
    detection.schedule();
    await detection.rescan();
    const res = await detection.respond(
      new Request('http://x/__soroe/changes'),
      '/__soroe/changes',
    );
    expect(await res?.json()).toEqual({});
    expect(await detection.respond(new Request('http://x/'), '/other')).toBeUndefined();
    expect(sent).toEqual([]);
    expect(await changeBaseline(plain, join(plain, 'c')).newIds(index)).toEqual([]);
    detection.close();
  } finally {
    await rm(plain, { recursive: true, force: true });
  }
});

test('a change during a scan is scanned once more, and nothing is pushed after closing', async () => {
  const config = await loadConfig(dir);
  const { index } = await buildIndex(config);
  const pushed: ChangesMessage[] = [];
  let scans = 0;
  const during = Promise.withResolvers<undefined>();
  const detection = changeDetection(
    async () => {
      scans += 1;
      await during.promise;
      return { config, index };
    },
    (msg) => {
      pushed.push(msg);
    },
  );
  const first = detection.rescan();
  const second = detection.rescan();
  const third = detection.rescan();
  expect(scans).toBe(1);
  during.resolve(undefined);
  await Promise.all([first, second, third]);
  expect(scans).toBe(2);
  await detection.rescan();
  expect(scans).toBe(3);
  const before = pushed.length;
  await Bun.write(join(dir, 'src/Late.stories.js'), "export default { title: 'Late' };\n");
  await Bun.write(join(dir, 'src/button.js'), "export const button = () => 'late';\n");
  detection.close();
  await detection.rescan();
  expect(pushed).toHaveLength(before);
});
