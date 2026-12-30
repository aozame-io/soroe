/** `@soroe/soroe/playwright` without a browser: the address it opens, and what it says when it fails. */
import { describe, expect, test } from 'bun:test';

import { gotoStory, urlParam } from '../../bin/playwright';
import type { StoryPage } from '../../src/playwright';
import { buildArgsParam } from '../../src/shared/csf/urlArgs';

const INDEX = {
  v: 5,
  entries: {
    'forms-button--docs': {
      id: 'forms-button--docs',
      title: 'Forms/Button',
      name: 'Docs',
      type: 'docs',
    },
    'forms-button--primary': {
      id: 'forms-button--primary',
      title: 'Forms/Button',
      name: 'Primary',
      type: 'story',
    },
    custom: { id: 'custom', title: 'Forms/Button', name: 'On / off', type: 'story' },
  },
};

type Fake = { opened?: unknown; status?: number; pageError?: string };

/** Playwright's page, as far as `gotoStory` uses it. */
function fakePage({ opened = { status: 'passed' }, status = 200, pageError }: Fake = {}) {
  const visited: string[] = [];
  const listeners = new Set<(error: Error) => void>();
  const answer = { ok: () => status < 400, status: () => status };
  const page: StoryPage<string> = {
    goto: (url) => {
      visited.push(url);
      if (pageError !== undefined)
        listeners.forEach((listen) => {
          listen(new Error(pageError));
        });
      return Promise.resolve(answer);
    },
    waitForFunction: () =>
      opened instanceof Error
        ? Promise.reject(opened)
        : Promise.resolve({ jsonValue: () => Promise.resolve(opened) }),
    locator: (selector) => selector,
    on: (_, listener) => listeners.add(listener),
    off: (_, listener) => listeners.delete(listener),
    request: {
      get: (url) => {
        visited.push(url);
        return Promise.resolve({ ...answer, json: () => Promise.resolve(INDEX) });
      },
    },
  };
  return { page, visited, listeners };
}

const params = (address = ''): Record<string, string> =>
  Object.fromEntries(new URL(address, 'http://localhost').searchParams);

describe('gotoStory', () => {
  test('opens an id under baseURL and returns the story root', async () => {
    const { page, visited, listeners } = fakePage();
    expect(await gotoStory(page, 'forms-button--primary')).toBe('#storybook-root');
    expect(visited).toEqual(['./iframe.html?viewMode=story&id=forms-button--primary']);
    expect(listeners.size).toBe(0);
  });

  test('finds a story by its name in the sidebar', async () => {
    const { page, visited } = fakePage();
    await gotoStory(page, 'forms/button/Primary', { url: 'http://localhost:6006/ui/' });
    expect(visited[0]).toBe('http://localhost:6006/ui/index.json');
    expect(visited[1]).toStartWith('http://localhost:6006/ui/iframe.html?');
    expect(params(visited[1])).toEqual({ viewMode: 'story', id: 'forms-button--primary' });
    await gotoStory(page, 'Forms/Button/On / off');
    expect(params(visited.at(-1))['id']).toBe('custom');
  });

  test('puts args and globals into the address', async () => {
    const { page, visited } = fakePage();
    await gotoStory(page, 'a--b', {
      args: { label: 'Buy now', disabled: true },
      globals: { theme: 'dark' },
    });
    expect(params(visited[0])).toMatchObject({
      args: 'label:Buy now;disabled:!true',
      globals: 'theme:dark',
    });
  });

  test('a name that no story has lists those of its component', async () => {
    const { page } = fakePage();
    await expect(gotoStory(page, 'Forms/Button/Secondary')).rejects.toThrow(
      'no story is named "Forms/Button/Secondary". Its component has: Forms/Button/Primary, Forms/Button/On / off.',
    );
    await expect(gotoStory(page, 'Nothing/Here')).rejects.toThrow('Write it as in the sidebar');
  });

  test('a story that failed fails the test with its error', async () => {
    const { page, listeners } = fakePage({ opened: { status: 'failed', error: 'no button' } });
    await expect(gotoStory(page, 'a--b')).rejects.toThrow('"a--b" failed: no button');
    expect(listeners.size).toBe(0);
  });

  test('says when the address is not a catalog', async () => {
    const { page } = fakePage({ status: 404 });
    await expect(gotoStory(page, 'a--b')).rejects.toThrow('answered 404 for iframe.html');
    await expect(gotoStory(page, 'A/B')).rejects.toThrow('answered 404 for ./index.json');
  });

  test('a story that never gets ready is reported with the errors of the page', async () => {
    const timedOut = Object.assign(new Error('Timeout'), { name: 'TimeoutError' });
    const { page } = fakePage({ opened: timedOut, pageError: 'preview.ts is broken' });
    await expect(gotoStory(page, 'a--b', { timeout: 5 })).rejects.toThrow(
      /was not ready after 5 ms[^]*preview\.ts is broken/u,
    );
    const closed = fakePage({ opened: new Error('page closed') });
    await expect(gotoStory(closed.page, 'a--b')).rejects.toThrow(/^page closed$/u);
  });
});

describe('urlParam', () => {
  test('writes what the catalog itself writes into its URL', () => {
    const values = {
      gone: undefined,
      label: 'Hi_there-2',
      count: -1.5,
      version: '1.5',
      on: false,
      none: null,
      color: '#ff0000',
      list: ['a', { b: 1 }],
      box: { size: { w: 2 } },
    };
    // The catalog encodes on its own what gotoStory leaves to URLSearchParams
    const own = new URLSearchParams(`v=${buildArgsParam({ gone: 1 }, values)}`).get('v');
    expect(urlParam('args', values)).toBe(own ?? '');
  });

  test('refuses what the URL would lose', () => {
    ['<b>', 'a:b', Number.NaN, () => 1, new Map(), [], {}, { 'a.b': 1 }].forEach((value) => {
      expect(() => urlParam('args', { value })).toThrow('args.value cannot be written');
    });
    expect(() => urlParam('globals', { 'a;b': 1 })).toThrow('"a;b" cannot be a key of globals');
  });
});
