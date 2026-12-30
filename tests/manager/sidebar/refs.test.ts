import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildManager } from '../../../src/server/build/builder';
import { managerHtml } from '../../../src/server/build/managerHtml';
import { serveDir, serverUrl } from '../../../src/server/build/serveStatic';
import { autoRefs } from '../../../src/server/config/autoRefs';
import { loadConfig } from '../../../src/server/config/config';
import { read } from '../../../src/shared/model/read';
import { CatalogAnswer, composeRefIndex } from '../../../src/shared/options/catalogIndex';
import {
  indexUrls,
  mergeIndexes,
  refHeaders,
  refIframeUrl,
  toRefs,
  type Ref,
} from '../../../src/shared/options/refs';
import type { StoryIndex } from '../../../src/shared/types';

const design: Ref = {
  id: 'design',
  title: 'Design system',
  url: 'https://ds.example',
  expanded: true,
};

/** Another catalog's index as `design` shows it. */
function compose(index: unknown): ReturnType<typeof composeRefIndex> {
  const answer = read(CatalogAnswer, index);
  return composeRefIndex(design, answer?.kind === 'index' ? answer.entries : []);
}

describe('toRefs', () => {
  test('validates entries, trims the url and drops disabled refs', () => {
    expect(
      toRefs({
        'Design System': { title: 'DS', url: 'https://ds.example/', expanded: false },
        noTitle: { url: '/other' },
        off: false,
        disabled: { url: 'https://x.example', disable: true },
        noUrl: { title: 'x' },
        emptyUrl: { title: 'x', url: '' },
      }),
    ).toEqual([
      { id: 'design-system', title: 'DS', url: 'https://ds.example', expanded: false },
      { id: 'notitle', title: 'No Title', url: '/other', expanded: true },
    ]);
    expect(toRefs(undefined)).toEqual([]);
    expect(toRefs(['x'])).toEqual([]);
  });
});

describe('private catalogs', () => {
  test('the user and password in a url become an Authorization header', () => {
    const [ref] = toRefs({ design: { url: 'https://me:p%40ss@ds.example/ui/' } });
    if (ref === undefined) throw new Error('no ref');
    const authorization = `Basic ${btoa('me:p@ss')}`;
    expect(ref).toMatchObject({ url: 'https://ds.example/ui', authorization });
    expect(refHeaders(ref)).toEqual({ accept: 'application/json', authorization });
    expect(refHeaders(design)).toEqual({ accept: 'application/json' });
    // The manager reads the refs back from its page
    expect(toRefs({ [ref.id]: ref })).toEqual([ref]);
    // Not percent-encoded: sent as written
    const [plain] = toRefs({ design: { url: 'https://me:100%@ds.example' } });
    expect(plain?.authorization).toBe(`Basic ${btoa('me:100%')}`);
  });

  test('an answer with a loginUrl instead of an index', () => {
    const loginUrl = 'https://ds.example/login';
    expect(read(CatalogAnswer, { loginUrl })).toMatchObject({ kind: 'login', loginUrl });
    expect(read(CatalogAnswer, { loginUrl: 'ftp://ds.example' })).toBeUndefined();
    expect(read(CatalogAnswer, { loginUrl, entries: {} })).toMatchObject({ kind: 'index' });
  });
});

describe('composeRefIndex', () => {
  test('reads a soroe / Storybook 7+ index', () => {
    const { entries, refEntries } = compose({
      v: 5,
      entries: {
        'button--primary': {
          type: 'story',
          id: 'button--primary',
          title: 'Button',
          name: 'Primary',
          importPath: './Button.stories.tsx',
          tags: ['dev', 'test'],
        },
        'intro--docs': { type: 'docs', id: 'intro--docs', title: 'Intro', name: 'Docs' },
        broken: { id: 'broken' },
      },
    });
    expect(entries).toEqual([
      {
        id: 'design_button--primary',
        title: 'Design system/Button',
        name: 'Primary',
        exportName: '',
        importPath: './Button.stories.tsx',
        type: 'story',
        tags: ['dev', 'test'],
      },
      {
        id: 'design_intro--docs',
        title: 'Design system/Intro',
        name: 'Docs',
        exportName: '',
        importPath: '',
        type: 'docs',
        tags: [],
      },
    ]);
    expect(refEntries.get('design_intro--docs')).toEqual({
      ref: design,
      id: 'intro--docs',
      type: 'docs',
    });
  });

  test('reads a Storybook 6 stories.json (kind / story, no type)', () => {
    const { entries } = compose({
      v: 3,
      stories: { 'a--b': { id: 'a--b', kind: 'A', story: 'B', parameters: {} } },
    });
    expect(entries.map((e) => [e.id, e.title, e.name, e.type])).toEqual([
      ['design_a--b', 'Design system/A', 'B', 'story'],
    ]);
  });

  test('an unknown shape is no index', () => {
    expect(read(CatalogAnswer, 'nope')).toBeUndefined();
    expect(read(CatalogAnswer, { entries: [] })).toBeUndefined();
  });
});

test('urls of a ref', () => {
  expect(indexUrls(design)).toEqual([
    'https://ds.example/index.json',
    'https://ds.example/stories.json',
  ]);
  expect(refIframeUrl({ ref: design, id: 'button--primary', type: 'story' })).toBe(
    'https://ds.example/iframe.html?id=button--primary&viewMode=story',
  );
});

test('mergeIndexes keeps local entries first and wins on collisions', () => {
  const local: StoryIndex = {
    v: 5,
    entries: {
      'a--b': {
        id: 'a--b',
        title: 'A',
        name: 'B',
        exportName: 'B',
        importPath: 'x',
        type: 'story',
        tags: [],
      },
    },
  };
  const { entries } = compose({
    entries: { x: { id: 'x', title: 'X', name: 'Y' } },
  });
  const collide = { ...local.entries['a--b'], title: 'Other' } as (typeof entries)[number];
  const merged = mergeIndexes(local, [...entries, collide]);
  expect(Object.keys(merged.entries)).toEqual(['a--b', 'design_x']);
  expect(merged.entries['a--b']?.title).toBe('A');
});

test('refs from the config reach the manager page', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-refs-'));
  try {
    await Bun.write(
      join(dir, 'soroe.config.ts'),
      `export default { renderer: 'vanilla', refs: { ds: { title: 'DS', url: 'http://localhost:7007/' }, old: false } };`,
    );
    const config = await loadConfig(dir);
    expect(config.refs).toEqual([
      { id: 'ds', title: 'DS', url: 'http://localhost:7007', expanded: true },
    ]);
    expect(managerHtml(config, false, await buildManager(config))).toContain(
      '"refs":[{"id":"ds","title":"DS","url":"http://localhost:7007","expanded":true}]',
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

describe('refs of dependencies (package.json storybook.url)', () => {
  let dir: string;
  const pkg = (name: string, storybook?: unknown): Promise<number> =>
    Bun.write(
      join(dir, 'node_modules', name, 'package.json'),
      JSON.stringify({ name, version: '1.0.0', storybook, exports: './index.js' }),
    );
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'soroe-auto-refs-'));
    await Bun.write(
      join(dir, 'package.json'),
      JSON.stringify({
        dependencies: { '@acme/design-system': '1', plain: '1', missing: '1' },
        devDependencies: { icons: '1', addon: '1', script: '1', relative: '1' },
      }),
    );
    await Promise.all([
      pkg('@acme/design-system', { url: 'https://ds.example/', title: 'Acme DS' }),
      pkg('icons', { url: 'https://icons.example' }),
      pkg('plain'),
      // addon metadata, not a catalog
      pkg('addon', { displayName: 'Addon' }),
      // installed, but not a dependency of the project itself
      pkg('transitive', { url: 'https://no.example' }),
      // a package's own text is not trusted with more than a web address
      pkg('script', { url: ['java', 'script:alert(document.domain)//'].join('') }),
      pkg('relative', { url: '/admin' }),
    ]);
  });
  afterAll(() => rm(dir, { recursive: true, force: true }));

  let configs = 0;
  const refsWith = async (refs: string, overrides = {}): Promise<Ref[]> => {
    // A new folder each time: a config written twice in one millisecond is imported once
    configs += 1;
    const configDir = `config-${String(configs)}`;
    await Bun.write(join(dir, configDir, 'soroe.config.ts'), `export default { refs: ${refs} };`);
    const config = await loadConfig(dir, { ...overrides, configDir });
    return config.refs;
  };

  test('direct dependencies are composed by themselves', async () => {
    expect(await refsWith('undefined')).toEqual([
      { id: 'acme-design-system', title: 'Acme DS', url: 'https://ds.example', expanded: true },
      { id: 'icons', title: 'Icons', url: 'https://icons.example', expanded: true },
    ]);
  });

  test('the config replaces them or turns them off, and adds its own', async () => {
    const refs = await refsWith(
      `{ '@acme/design-system': { url: 'http://localhost:7007', title: 'Local' }, icons: { disable: true }, other: { url: '/o' } }`,
    );
    expect(refs.map((r) => [r.id, r.title, r.url])).toEqual([
      ['acme-design-system', 'Local', 'http://localhost:7007'],
      ['other', 'Other', '/o'],
    ]);
    const withoutIcons = await refsWith('{ icons: false }');
    expect(withoutIcons.map((r) => r.id)).toEqual(['acme-design-system']);
  });

  test('a build for tests composes nothing', async () => {
    expect(await refsWith('{ other: { url: "/o" } }', { test: true })).toEqual([]);
  });

  test('a catalog in a subfolder uses the package around it', async () => {
    const inside = join(dir, 'catalog/nested');
    await Bun.write(join(inside, 'x.txt'), '');
    expect(Object.keys(await autoRefs(inside))).toEqual(['@acme/design-system', 'icons']);
  });
});

test('a served catalog lets a catalog on another port of this machine read its index', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-refs-serve-'));
  const server = serveDir(dir, { port: 0, hostname: '127.0.0.1' });
  try {
    await Bun.write(join(dir, 'index.json'), '{"v":1,"entries":{}}');
    await Bun.write(join(dir, 'index.html'), '<p>hi</p>');
    const json = await fetch(`${serverUrl(server)}index.json`, {
      headers: { origin: 'http://localhost:6006' },
    });
    expect(json.headers.get('access-control-allow-origin')).toBe('http://localhost:6006');
    const page = await fetch(serverUrl(server));
    expect(page.headers.get('access-control-allow-origin')).toBeNull();
  } finally {
    await server.stop(true);
    await rm(dir, { recursive: true, force: true });
  }
});
