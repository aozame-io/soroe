/** What the dev server and the build tell the page: right data stays as it is, wrong parts are left out. */
import { expect, test } from 'bun:test';

import { packageDocgenHandler } from '../../src/compile/docgen/packageEndpoint';
import { AstroAnswer, AstroRequestModel } from '../../src/compile/frameworks/astro/messages';
import { read } from '../../src/shared/model/read';
import { INITIAL_STATE, type TestWidgetState } from '../../src/shared/status/testWidgetState';
import { ServerMessage } from '../../src/ui/manager/serverMessages';
import { setupDom } from '../support/dom';

setupDom(
  `<script type="application/json" id="soroe-config">${JSON.stringify({
    title: 'x'.repeat(600),
    dev: 'yes',
    features: { controls: false, bad: 1 },
    refs: [{ url: 'https://a.test' }, { id: 'b', url: 'https://b.test' }],
    wsToken: 'secret',
  })}</script>`,
);

const run: TestWidgetState = {
  ...INITIAL_STATE,
  status: 'crashed',
  fatalError: { message: 'no Chrome', stack: 'at x' },
  run: {
    triggeredBy: 'external:agent',
    total: 3,
    success: 1,
    error: 2,
    finishedAt: Date.UTC(2026, 11, 28),
    coverage: { percentage: 81, status: 'positive' },
  },
};

test('every message of the server is read as it was sent', () => {
  const sent = [
    { type: 'index', indexChanged: true, files: ['src/A.stories.ts'] },
    { type: 'error', errors: ['a.stories.ts: bad\n\nx'] },
    { type: 'reload' },
    { type: 'changes', changes: { 'a--b': 'status-value:new' } },
    { type: 'tests', state: INITIAL_STATE },
    { type: 'tests', state: run },
    { type: 'review', review: { current: null, pending: null } },
    { type: 'event', event: 'my/event', args: [1] },
  ];
  expect(sent.map((msg) => read(ServerMessage, msg))).toEqual(sent as never);
});

test('a wrong part of a message is left out, an unknown message as a whole', () => {
  expect(read(ServerMessage, { type: 'index', indexChanged: 1, files: ['', 'a.ts', 2] })).toEqual({
    type: 'index',
    indexChanged: false,
    files: ['a.ts'],
  } as never);
  expect(read(ServerMessage, { type: 'error' })).toEqual({ type: 'error', errors: [] });
  expect(
    read(ServerMessage, { type: 'changes', changes: { 'a--b': 'x', 'c--d': 'status-value:new' } }),
  ).toEqual({ type: 'changes', changes: { 'c--d': 'status-value:new' } } as never);
  expect(read(ServerMessage, { type: 'other' })).toBeUndefined();
});

test('the page opens with what is right in its config', async () => {
  const { pageConfig } = await import('../../src/ui/manager/pageConfig');
  expect(pageConfig).toMatchObject({ features: { controls: false }, wsToken: 'secret' });
  expect(pageConfig.dev).toBeUndefined();
  expect(pageConfig.title).toHaveLength(500);
  expect(pageConfig.refs?.map((ref) => String(ref.id))).toEqual(['b']);
});

test('docgen is only looked up for a whole question', async () => {
  const ask = (query: string): Promise<unknown> =>
    packageDocgenHandler(() => import.meta.dir)(new Request(`http://x/?${query}`)).json();
  expect(await ask('name=Button&from=')).toBeNull();
  expect(await ask(`spec=a&name=${'x'.repeat(1001)}&from=`)).toBeNull();
  expect(await ask('spec=a&name=B&from=../..')).toBeNull();
});

test('Astro: a request names its component, an answer is HTML or an error', () => {
  const request = { id: 'src/A.astro', props: { a: [1] }, slots: { default: '<b>x</b>' } };
  expect(read(AstroRequestModel, request)).toEqual(request as never);
  expect(read(AstroRequestModel, { ...request, props: [1] })).toBeUndefined();
  expect(read(AstroAnswer, { html: '', css: [] })).toEqual({ html: '', css: [] } as never);
  expect(read(AstroAnswer, { error: 'no' })).toEqual({ error: 'no' } as never);
  expect(read(AstroAnswer, { html: 1 })).toBeUndefined();
});
