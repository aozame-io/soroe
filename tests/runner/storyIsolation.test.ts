/**
 * `soroe test` runs many stories on one page. What one story leaves behind must not change the
 * verdict of the next, against a real headless Chrome.
 */
import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { runTests } from '../../src/server/runner/runner';
import { openView, runStory } from '../../src/server/runner/runnerPage';
import type { IndexEntry } from '../../src/shared/types';
import { warmChrome } from '../support/chrome';

warmChrome();

// Sorted by name, so each `…Left` story runs right before the one that must not see its leftovers.
const STORIES = `
const same = (actual, expected) => {
  if (actual !== expected) throw new Error('expected ' + expected + ', got ' + actual);
};
export default { title: 'Left' };
export const A1ToastLeft = {
  render: () => '<p>saves</p>',
  play: () => {
    const toast = document.createElement('img');
    toast.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
    toast.style.cssText = 'position:fixed;top:300px;left:0;width:200px;height:50px';
    document.body.append(toast);
    const style = document.createElement('style');
    style.textContent = 'p { margin: 0 }';
    document.body.append(style);
  },
};
export const A2Clean = {
  render: () => '<p>clean</p>',
  play: () => {
    same(localStorage.getItem('theme'), 'dark');
    same(document.querySelectorAll('body > img').length, 0);
    // a style sheet in <body> is how some libraries style themselves: it stays
    same(document.querySelectorAll('body > style').length, 1);
  },
};
const tall = [(story) => '<div style="height:3000px">' + story() + '</div>'];
export const B1StorageLeft = {
  render: () => '<p>stores</p>',
  decorators: tall,
  play: () => {
    localStorage.setItem('cart', '3');
    sessionStorage.setItem('step', '2');
    localStorage.removeItem('theme');
    window.scrollTo(0, 500);
  },
};
export const B2Fresh = {
  render: () => '<p>fresh</p>',
  decorators: tall,
  play: () => {
    same(localStorage.getItem('cart'), null);
    same(sessionStorage.getItem('step'), null);
    // what the preview stored before any story is put back
    same(localStorage.getItem('theme'), 'dark');
    same(window.scrollY, 0);
  },
};
export const C1NotAwaited = {
  render: () => '<p>forgot to await</p>',
  play: () => {
    // like \`void expect(promise).resolves.toBe(2)\`: it rejects a few microtasks after play returned
    void Promise.resolve()
      .then(() => {})
      .then(() => same(1, 2));
  },
};
export const C2Innocent = { render: () => '<p>innocent</p>' };
// a library takes its portal out of <body> itself when the story goes: it must still find it there
export const C3Portal = {
  render: () => '<p>opens a dialog</p>',
  beforeEach: () => {
    const dialog = document.createElement('div');
    dialog.textContent = 'dialog';
    document.body.append(dialog);
    return () => document.body.removeChild(dialog);
  },
};
export const C4AfterPortal = { render: () => '<p>next</p>' };
export const D1Leaves = {
  render: () => '<a href="/nowhere.html">away</a>',
  play: ({ canvasElement }) => {
    canvasElement.querySelector('a').click();
    return new Promise(() => {});
  },
};
export const D2After = { render: () => '<p>after</p>' };
`;

let dir: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-left-'));
  await Bun.write(join(dir, 'src/Left.stories.js'), STORIES);
  await Bun.write(join(dir, '.soroe/preview.ts'), "localStorage.setItem('theme', 'dark');\n");
  (['log', 'warn', 'error'] as const).forEach((method) => {
    spyOn(console, method).mockImplementation(() => {});
  });
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

test('what a story leaves on the page does not reach the next story', async () => {
  const started = performance.now();
  const summary = await runTests({ cwd: dir, renderer: 'vanilla', maxWorkers: 1, timeout: 8000 });
  const errors = Object.fromEntries(
    summary.results.map((r) => [
      r.id.replace('left--', ''),
      r.error ?? r.a11y.map((v) => v.id).join(','),
    ]),
  );
  expect(Object.keys(errors)).toHaveLength(10);
  expect(errors['a-2-clean']).toBe('');
  expect(errors['b-2-fresh']).toBe('');
  // the assertion nobody awaited fails its own story, not a later one
  expect(errors['c-1-not-awaited']).toContain('expected');
  expect(errors['c-2-innocent']).toBe('');
  expect(errors['c-3-portal']).toBe('');
  expect(errors['c-4-after-portal']).toBe('');
  // leaving the page fails that story, at once, and the next one runs on a new page
  expect(errors['d-1-leaves']).toContain('/nowhere.html');
  expect(errors['d-2-after']).toBe('');
  expect(performance.now() - started).toBeLessThan(8000);
}, 60_000);

test('a story that left the page fails alone, also when the way back is cut off by what it opened', async () => {
  // The runtime of the preview, as far as runStory asks for it
  const catalog = `<body><script>
    globalThis.__SOROE__ = { test: () => { location.href = '/nowhere.html'; return new Promise(() => {}); } };
  </script>`;
  const server = Bun.serve({
    port: 0,
    fetch: ({ url }) =>
      url.endsWith('/iframe.html')
        ? new Response(catalog, { headers: { 'content-type': 'text/html' } })
        : new Response('Not found', { status: 404 }),
  });
  const home = `${server.url.href}iframe.html`;
  const view = await openView(home, undefined, 8000);
  try {
    // Chrome does this once in some hundred times, when the page the story opened is still settling
    const cutOff = spyOn(view, 'navigate').mockRejectedValueOnce(
      new Error('Inspected target navigated or closed'),
    );
    const entry = { type: 'story', id: 'leaves', name: 'Leaves', title: 'T', importPath: './T.js' };
    const result = await runStory(view, entry as IndexEntry, 8000, { visual: false, a11y: false });
    expect(result.error).toContain('/nowhere.html');
    expect(cutOff).toHaveBeenCalledTimes(2);
    expect(await view.evaluate<string>('location.href')).toBe(home);
    // Anything else that keeps the page from coming back is still said
    cutOff.mockRejectedValueOnce(new Error('the browser is gone'));
    await expect(
      runStory(view, entry as IndexEntry, 8000, { visual: false, a11y: false }),
    ).rejects.toThrow('the browser is gone');
  } finally {
    view.close();
    await server.stop(true);
  }
}, 60_000);
