/**
 * Comparing with catalogs that another version of Soroe built (`compare` in the config): what the
 * other side may not follow is said, instead of shown as a difference.
 */
import { beforeAll, expect, test } from 'bun:test';

import { deliver, flush, setupDom, waitFor } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  entry,
  managerConfigScript,
  type Boot,
} from '../../support/managerBoot';

setupDom(
  managerConfigScript({
    compare: [
      { url: 'https://old.example', title: 'v0.0.5' },
      { url: 'https://now.example', title: 'main' },
      { url: 'https://next.example', title: 'v9' },
      { url: '/next', title: 'v9 here' },
    ],
  }),
);

const MARKS: Record<string, unknown> = {
  'https://now.example/': { format: 1, version: '0.1.0' },
  'https://next.example/': { format: 99, version: '9.0.0' },
  '/next/': { format: 99, version: '9.0.0' },
};
const NEWER = 'was built with a newer Soroe';
const LOST = 'may still show its own value of label';

let booted: Boot;
const bar = (): string => $('.soroe-bar').textContent;
const frame = (): HTMLIFrameElement | null => $('.soroe-layer').querySelector('iframe');
const ready = (): void => {
  deliver({ type: 'previewReady', globalTypes: {}, initialGlobals: {} }, booted.preview.win);
};
const setLabel = async (label: string): Promise<void> => {
  const story = { id: 'button--primary', argTypes: {}, parameters: {}, storyGlobals: {} };
  deliver(
    { type: 'storyPrepared', ...story, args: { label }, initialArgs: { label: 'Save' } },
    booted.preview.win,
  );
  await flush();
};
const choose = async (title: string): Promise<void> => {
  $$('button')
    .find((b) => b.getAttribute('aria-label')?.startsWith('Compare with') === true)
    ?.click();
  await flush();
  $$('[role="listbox"] [role="option"]')
    .find((o) => o.textContent === title)
    ?.click();
  await waitFor(() => frame()?.title.startsWith(`${title}:`) === true);
};

beforeAll(async () => {
  booted = await bootManager({
    url: '/?path=/story/button--primary&compare=slider',
    entries: [entry('Button', 'Primary')],
    fetchOther: (url) => {
      const from = Object.keys(MARKS).find((start) => url.includes(start));
      if (from === undefined && !url.includes('old.example')) return undefined;
      const e = entry('Button', 'Primary');
      const mark = from === undefined ? {} : { soroe: MARKS[from] };
      return Response.json({ v: 5, ...mark, entries: { [e.id]: e } });
    },
  });
  ready();
  await setLabel('Save');
  await waitFor(() => frame() !== null);
});

test('an unmarked catalog on another site may drop text that is not ASCII, and the bar says so', async () => {
  await setLabel('Pay now');
  expect(bar()).not.toContain('“v0.0.5”');
  await setLabel('支払う');
  expect(bar()).toContain(`“v0.0.5” ${LOST}`);
  expect(bar()).not.toContain(NEWER);
});

test('a catalog of this format takes text of any language, but no address carries `<`', async () => {
  await choose('main');
  expect(bar()).not.toContain(LOST);
  await setLabel('<b>');
  expect(bar()).toContain(`“main” ${LOST}`);
});

test('a catalog of a newer format is named as one', async () => {
  await setLabel('支払う');
  await choose('v9');
  expect(bar()).toContain(`“v9” ${NEWER}`);
  expect(bar()).not.toContain(LOST);
});

test('a newer format on this site gets everything in its address, and no message', async () => {
  await choose('v9 here');
  ready(); // its frame says that it listens
  booted.preview.posted.length = 0;
  await setLabel('変える');
  await waitFor(() => frame()?.src.includes(encodeURIComponent('変える')) === true);
  const told = booted.preview.posted.filter(
    (m) => typeof m === 'object' && m !== null && 'type' in m && m.type === 'updateArgs',
  );
  expect(told).toEqual([]);
});
