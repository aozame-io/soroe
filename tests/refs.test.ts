import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildManager } from '../src/builder';
import { loadConfig } from '../src/config';
import { managerHtml } from '../src/managerHtml';
import {
  composeRefIndex,
  indexUrls,
  mergeIndexes,
  refIframeUrl,
  toRefs,
  type Ref,
} from '../src/refs';
import { serveDir, serverUrl } from '../src/serveStatic';
import type { StoryIndex } from '../src/types';

const design: Ref = {
  id: 'design',
  title: 'Design system',
  url: 'https://ds.example',
  expanded: true,
};

describe('toRefs', () => {
  test('validates entries, trims the url and drops disabled refs', () => {
    expect(
      toRefs({
        'Design System': { title: 'DS', url: 'https://ds.example/', expanded: false },
        noTitle: { url: '/other' },
        off: false,
        noUrl: { title: 'x' },
        emptyUrl: { title: 'x', url: '' },
      }),
    ).toEqual([
      { id: 'design-system', title: 'DS', url: 'https://ds.example', expanded: false },
      { id: 'notitle', title: 'noTitle', url: '/other', expanded: true },
    ]);
    expect(toRefs(undefined)).toEqual([]);
    expect(toRefs(['x'])).toEqual([]);
  });
});

describe('composeRefIndex', () => {
  test('reads a web-catalog / Storybook 7+ index', () => {
    const { entries, refEntries } = composeRefIndex(design, {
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
    const { entries } = composeRefIndex(design, {
      v: 3,
      stories: { 'a--b': { id: 'a--b', kind: 'A', story: 'B', parameters: {} } },
    });
    expect(entries.map((e) => [e.id, e.title, e.name, e.type])).toEqual([
      ['design_a--b', 'Design system/A', 'B', 'story'],
    ]);
  });

  test('gives nothing for an unknown shape', () => {
    expect(composeRefIndex(design, 'nope').entries).toEqual([]);
    expect(composeRefIndex(design, { entries: [] }).entries).toEqual([]);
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
  const { entries } = composeRefIndex(design, {
    entries: { x: { id: 'x', title: 'X', name: 'Y' } },
  });
  const collide = { ...local.entries['a--b'], title: 'Other' } as (typeof entries)[number];
  const merged = mergeIndexes(local, [...entries, collide]);
  expect(Object.keys(merged.entries)).toEqual(['a--b', 'design_x']);
  expect(merged.entries['a--b']?.title).toBe('A');
});

test('refs from the config reach the manager page', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'wc-refs-'));
  try {
    await Bun.write(
      join(dir, 'web-catalog.config.ts'),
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

test('a served catalog lets other origins read its index', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'wc-refs-serve-'));
  const server = serveDir(dir, { port: 0, hostname: '127.0.0.1' });
  try {
    await Bun.write(join(dir, 'index.json'), '{"v":1,"entries":{}}');
    await Bun.write(join(dir, 'index.html'), '<p>hi</p>');
    const json = await fetch(`${serverUrl(server)}index.json`);
    expect(json.headers.get('access-control-allow-origin')).toBe('*');
    const page = await fetch(serverUrl(server));
    expect(page.headers.get('access-control-allow-origin')).toBeNull();
  } finally {
    await server.stop(true);
    await rm(dir, { recursive: true, force: true });
  }
});
