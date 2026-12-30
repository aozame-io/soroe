/** The page in the canvas does not start, and starts after all (happy-dom). */
import { beforeAll, expect, spyOn, test } from 'bun:test';

import { TELL_FAILURES } from '../../../src/server/build/iframe';
import { deliver, flush, setupDom } from '../../support/dom';
import { $, bootManager, entry, managerConfigScript, type Boot } from '../../support/managerBoot';

setupDom(managerConfigScript());

let booted: Boot;
const sign = (): string => $('.soroe-canvas-sign').textContent;
const panel = (): string => $('.soroe-panel-body').textContent;

beforeAll(async () => {
  booted = await bootManager({
    url: '/?path=/story/button--one',
    entries: [entry('Button', 'One', { tags: ['dev', 'play-fn'] })],
  });
});

test('until the story comes, the panels do not say what it lacks', () => {
  expect(panel()).toBe('Loading…');
  $('[data-panel="interactions"]').click();
  expect(panel()).toBe('Loading…');
  $('[data-panel="controls"]').click();
});

test('what the page itself reports is a message that the manager takes', async () => {
  const sent: Record<string, unknown>[] = [];
  const around = {
    postMessage: (msg: Record<string, unknown>) => {
      sent.push(msg);
    },
  };
  const listeners: Record<string, (e: unknown) => void> = {};
  // oxlint-disable-next-line typescript/no-implied-eval, eslint/no-new-func -- ページに書き出す文そのものを動かす
  const page = new Function('parent', 'window', 'location', 'addEventListener', TELL_FAILURES);
  const run = (...args: unknown[]): unknown => Reflect.apply(page, undefined, args);
  run(around, {}, { origin: 'https://x' }, (type: string, fn: (e: unknown) => void) => {
    listeners[type] = fn;
  });
  const script = document.createElement('script');
  script.src = 'https://x/ads.js';
  listeners['error']?.({ target: script }); // one of the project's own, often blocked
  expect(sent).toEqual([]);
  script.type = 'module';
  script.src = 'https://x/iframe.js';
  listeners['error']?.({ target: script });
  listeners['error']?.({ target: null, message: 'theme is not defined' });
  listeners['unhandledrejection']?.({ reason: new Error('no index') });
  listeners['unhandledrejection']?.({ reason: 'plain' });
  expect(sent.map((msg) => msg['message'])).toEqual([
    'Could not load https://x/iframe.js',
    'theme is not defined',
    'no index',
    'plain',
  ]);
  // On its own page there is nobody to tell
  run(around, around, {}, () => {
    throw new Error('listens');
  });

  deliver(sent[0] ?? {}, booted.preview.win);
  await Bun.sleep(1050);
  expect(sign()).toContain('The page that shows the stories could not start.');
  expect(sign()).toContain('Could not load https://x/iframe.js');
  expect(panel()).toContain('Could not load https://x/iframe.js');
});

test('trying again loads the page anew, and what fails then does not count once the page runs', async () => {
  $('.soroe-canvas-sign button').click();
  expect(sign()).toBe('');
  expect(panel()).toContain('Loading…');
  deliver({ type: 'previewFailed', message: 'analytics blocked' }, booted.preview.win);
  await Bun.sleep(1050);
  expect(sign()).toContain('analytics blocked');
  expect(panel()).toContain('analytics blocked');
  deliver({ type: 'previewReady', globalTypes: {}, initialGlobals: {} }, booted.preview.win);
  await flush();
  // The story is still on its way
  expect(sign()).not.toContain('analytics blocked');
  expect(panel()).toBe('Loading…');
  await Bun.sleep(350);
  expect(sign()).toContain('Loading “Button / One”…');
  // From now on an error is the story's own business
  deliver({ type: 'previewFailed', message: 'late' }, booted.preview.win);
  deliver({ type: 'storyRendered', id: 'button--one', ms: 3 }, booted.preview.win);
  await flush();
  await Bun.sleep(1050);
  expect(sign()).toBe('');
});

test('a list of stories that does not come is said over the canvas, with a way to try again', async () => {
  const { loadFirstIndex } = await import('../../../src/ui/manager/sidebar/loadIndex');
  const app = { renderSidebar: () => undefined };
  const told = spyOn(console, 'error').mockImplementation(() => undefined);
  const answer = new Error('./index.json answered 500');
  expect(await loadFirstIndex(app, Promise.reject(answer), () => undefined)).toBe(false);
  expect(told).toHaveBeenLastCalledWith('[soroe] could not load the list of stories', answer);
  told.mockRestore();
  await Bun.sleep(5);
  expect(sign()).toContain('The list of stories could not be loaded.');
  expect(sign()).toContain('./index.json answered 500');
  const reload = spyOn(location, 'reload').mockImplementation(() => undefined);
  $('.soroe-canvas-sign button').click();
  expect(reload).toHaveBeenCalledTimes(1);
  reload.mockRestore();
});
