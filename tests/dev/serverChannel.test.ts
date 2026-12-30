/**
 * The dev server's half of the channel and of the status store: an addon's
 * `experimental_serverChannel`, `@soroe/soroe/core-server`, and what the pages' sockets get.
 */
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { experimental_getStatusStore, internal_fullStatusStore } from '../../src/coreServer';
import { startDevServer, type DevServer } from '../../src/server/dev/server';
import { read } from '../../src/shared/model/read';
import { StatusPatchModel } from '../../src/shared/status/pageMessages';
import { applyPatch, diffStatuses } from '../../src/shared/status/statusPatch';
import type { Status } from '../../src/shared/status/statusStore';

const TYPE = 'acme/lint';
const status = (storyId: string, value: Status['value'], typeId = TYPE): Status => ({
  storyId,
  typeId,
  value,
  title: 'Lint',
  description: '',
});
const ERROR = status('a--b', 'status-value:error');

describe('status patches', () => {
  test('carry only what changed, and rebuild the other copy', () => {
    const kept = status('a--c', 'status-value:success');
    const before = { 'a--b': { [TYPE]: ERROR, other: { ...ERROR, typeId: 'other' } } };
    const after = { 'a--b': { other: before['a--b'].other }, 'a--c': { [TYPE]: kept } };
    const patch = diffStatuses(before, after);
    expect(patch).toEqual({ set: [kept], unset: [['a--b', TYPE]] });
    expect(applyPatch(before, patch ?? { set: [], unset: [] })).toEqual(after);
    expect(diffStatuses(after, after)).toBeUndefined();
  });

  test('git changes and reviews are left out: every page gets them by their own messages', () => {
    const own = ['storybook/change-detection', 'storybook/review'];
    const state = {
      'a--b': Object.fromEntries(own.map((t) => [t, status('a--b', 'status-value:new', t)])),
    };
    expect(diffStatuses({}, state)).toBeUndefined();
    expect(diffStatuses(state, {})).toBeUndefined();
  });

  test('anything else in a message is dropped', () => {
    const unset: unknown[] = [['a--b', TYPE], ['a--b'], 1];
    expect(
      read(StatusPatchModel, { set: [ERROR, { ...ERROR, value: 'nope' }, 1], unset }),
    ).toEqual<unknown>({
      set: [ERROR],
      unset: [['a--b', TYPE]],
    });
    expect(read(StatusPatchModel, undefined)).toEqual({ set: [], unset: [] });
  });
});

describe('in the dev server', () => {
  let srv: DevServer;
  let dir: string;
  let token: string;

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'soroe-channel-'));
    const files = {
      'soroe.config.ts': `export default { stories: ['*.stories.ts'], renderer: 'vanilla', port: 0, addons: [{ name: './lint', options: { answer: 'pong' } }] };`,
      'a.stories.ts': 'export default { title: "A" }; export const B = { render: () => "b" };',
      'lint/preset.ts': `
        export const experimental_serverChannel = async (channel, options) => {
          const onPing = (n) => channel.emit('acme/' + options.answer, n + 1);
          channel.on('acme/ping', onPing);
          channel.once('acme/once', () => channel.emit('acme/first'));
          channel.on('acme/stop', () => channel.off('acme/ping', onPing));
          channel.on('acme/throw', () => { throw new Error('boom'); });
          return channel;
        };`,
    };
    await Promise.all(Object.entries(files).map(([f, text]) => Bun.write(join(dir, f), text)));
    srv = await startDevServer({ cwd: dir });
    const res = await fetch(srv.url);
    const page = await res.text();
    token = /"wsToken":"(?<t>[^"]+)"/u.exec(page)?.groups?.['t'] ?? '';
    expect(page).toContain('"serverChannel":true');
  });
  afterEach(() => {
    internal_fullStatusStore.unset();
  });
  afterAll(async () => {
    await srv.close();
    await rm(dir, { recursive: true, force: true });
  });

  type Message = Record<string, unknown>;
  async function connect(withToken = token) {
    const ws = new WebSocket(
      `${srv.url.replace('http', 'ws')}__soroe/ws?token=${encodeURIComponent(withToken)}`,
    );
    const got: Message[] = [];
    ws.addEventListener('message', (ev) => {
      got.push(JSON.parse(String(ev.data)) as Message);
    });
    await new Promise((resolve) => {
      ws.addEventListener('open', resolve, { once: true });
    });
    const of = (type: string): Message[] => got.filter((m) => m['type'] === type);
    return {
      send: (msg: unknown): void => {
        ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg));
      },
      of,
      /** The first `n` messages of a kind. */
      wait: async (type: string, n = 1): Promise<Message[]> => {
        // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- ポーリングなので順番に待つ
        for (let i = 0; i < 200 && of(type).length < n; i += 1) await Bun.sleep(5);
        return of(type);
      },
      close: (): void => {
        ws.close();
      },
    };
  }

  test("a page's event reaches the preset's listener, and the answer comes back", async () => {
    const page = await connect();
    page.send('not json');
    page.send([1]);
    page.send({ type: 'event', event: 'acme/throw' });
    page.send({ type: 'event', event: 'acme/once' });
    page.send({ type: 'event', event: 'acme/once' });
    page.send({ type: 'event', event: 'acme/ping', args: [1] });
    expect(await page.wait('event', 2)).toEqual([
      { type: 'event', event: 'acme/first', args: [] },
      { type: 'event', event: 'acme/pong', args: [2] },
    ]);
    page.close();
  });

  test("the sidebar's test widget talks to the server on the same socket", async () => {
    const [one, two] = [await connect(), await connect()];
    // つないだときに届く今の状態を待ってから数える
    const first = await two.wait('tests');
    one.send({ type: 'nobody', action: 'config' });
    one.send({ type: 'tests', action: 'config', config: { coverage: true, a11y: false } });
    const messages = await two.wait('tests', first.length + 1);
    expect(messages.at(-1)).toMatchObject({
      state: { config: { coverage: true, a11y: false } },
    });
    one.close();
    two.close();
  });

  test('statuses set on the server reach every page, also one that opens later', async () => {
    const early = await connect();
    experimental_getStatusStore(TYPE).set([ERROR]);
    const sent = { type: 'statuses', patch: { set: [ERROR], unset: [] } };
    expect(await early.wait('statuses')).toEqual([sent]);
    const late = await connect();
    expect(await late.wait('statuses')).toEqual([sent]);
    experimental_getStatusStore(TYPE).unset();
    const messages = await late.wait('statuses', 2);
    expect(messages[1]).toEqual({
      type: 'statuses',
      patch: { set: [], unset: [['a--b', TYPE]] },
    });
    early.close();
    late.close();
  });

  test("a page's statuses reach the server and the other pages, not the page itself", async () => {
    const [one, two] = [await connect(), await connect()];
    const seen: string[] = [];
    const stop = experimental_getStatusStore(TYPE).onAllStatusChange((now) => {
      seen.push(...Object.keys(now));
    });
    one.send({ type: 'statuses', patch: { set: [ERROR], unset: [] } });
    expect(await two.wait('statuses')).toHaveLength(1);
    expect(seen).toEqual(['a--b']);
    expect(internal_fullStatusStore.getAll()).toEqual({ 'a--b': { [TYPE]: ERROR } });
    expect(one.of('statuses')).toEqual([]);
    stop();
    one.close();
    two.close();
  });

  test('a socket without the token of the page is read-only', async () => {
    const [stranger, page] = [await connect('wrong'), await connect()];
    stranger.send({ type: 'statuses', patch: { set: [ERROR], unset: [] } });
    stranger.send({ type: 'event', event: 'acme/ping', args: [1] });
    page.send({ type: 'event', event: 'acme/ping', args: [5] });
    expect(await page.wait('event')).toEqual([{ type: 'event', event: 'acme/pong', args: [6] }]);
    expect(internal_fullStatusStore.getAll()).toEqual({});
    stranger.close();
    page.close();
  });
});
