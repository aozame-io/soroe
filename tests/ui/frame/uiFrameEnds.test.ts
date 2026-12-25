/** Who each end of the link to a frame listens to, and what it answers. */
import { describe, expect, test } from 'bun:test';

import { flush, ORIGIN, setupDom } from '../../dom';
import { code, frameLike, hello, kept, pair, said, windowLike } from './frameEnds';

setupDom();
const { connectFrame, connectParent, frameLink } =
  await import('../../../packages/ui/jsx/lib/frameChannel');

type Inside = { double: (n: number) => number; slow: () => Promise<string> };

describe('who the page around listens to', () => {
  test('a hello from another window, or from another origin than the frame is to have, gets no answer', () => {
    const inside = windowLike();
    const other = windowLike();
    kept(connectFrame(frameLike(inside.win, { src: 'https://inside.example/' })));
    said(hello(), other.win, 'https://inside.example');
    said(hello(), inside.win, 'https://evil.example');
    said({ 'soroe-frame': 'hello' }, inside.win, 'https://inside.example');
    said('hello', inside.win, 'https://inside.example');
    said(null, inside.win, 'https://inside.example');
    expect([inside.posted, other.posted]).toEqual([[], []]);
  });
  test('the answer goes only to the origin that said hello, with one end of a channel', () => {
    const inside = windowLike();
    kept(connectFrame(frameLike(inside.win, { src: 'https://inside.example/' })));
    said(hello(), inside.win, 'https://inside.example');
    expect(inside.posted).toHaveLength(1);
    expect(inside.posted[0]?.target).toBe('https://inside.example');
    expect(inside.posted[0]?.data).toEqual({
      'soroe-frame': 'welcome',
      version: 1,
      session: 'one',
    });
    expect(inside.posted[0]?.ports).toHaveLength(1);
  });
  test('a hello that is repeated is answered once; a page that was loaded again gets a new channel', () => {
    const inside = windowLike();
    kept(connectFrame(frameLike(inside.win, { src: 'https://inside.example/' })));
    said(hello('one'), inside.win, 'https://inside.example');
    said(hello('one'), inside.win, 'https://inside.example');
    expect(inside.posted).toHaveLength(1);
    said(hello('two'), inside.win, 'https://inside.example');
    expect(inside.posted).toHaveLength(2);
    expect(inside.posted[1]?.ports[0]).not.toBe(inside.posted[0]?.ports[0]);
  });
  test('a sandboxed page has no origin to name: it is answered as whoever is in the frame', () => {
    const inside = windowLike();
    kept(
      connectFrame(
        frameLike(inside.win, { src: 'https://inside.example/', sandbox: 'allow-scripts' }),
      ),
    );
    said(hello(), inside.win, 'https://inside.example');
    expect(inside.posted).toEqual([]);
    said(hello(), inside.win, 'null');
    expect(inside.posted[0]?.target).toBe('*');
  });
  test('an origin can be given, and `*` takes any', () => {
    const inside = windowLike();
    kept(
      connectFrame(frameLike(inside.win, { src: 'https://short.example/' }), {
        origin: 'https://long.example',
      }),
    );
    said(hello(), inside.win, 'https://short.example');
    expect(inside.posted).toEqual([]);
    said(hello(), inside.win, 'https://long.example');
    expect(inside.posted[0]?.target).toBe('https://long.example');
    const any = windowLike();
    kept(connectFrame(frameLike(any.win, { src: 'https://short.example/' }), { origin: '*' }));
    said(hello(), any.win, 'https://anywhere.example');
    expect(any.posted).toHaveLength(1);
  });
  test('calls that were sent fail when the page inside is loaded again; later ones go to the new page', async () => {
    const { frame } = pair();
    const link = kept(connectFrame<Inside>(frame, { timeout: 500 }));
    const first = kept(
      connectParent({
        origin: ORIGIN,
        height: false,
        methods: {
          slow: async () => {
            await Bun.sleep(300);
          },
          double: () => 1,
        },
      }),
    );
    await link.ready;
    const lost = code(link.remote.slow());
    await flush(5);
    first.close();
    kept(
      connectParent({ origin: ORIGIN, height: false, methods: { double: (n: number) => n * 2 } }),
    );
    expect(await lost).toBe('closed');
    expect(await link.remote.double(5)).toBe(10);
  });
  test('after `close` nothing is answered, and every call fails', async () => {
    const inside = windowLike();
    const link = connectFrame<Inside>(frameLike(inside.win, { src: 'https://inside.example/' }));
    const waiting = code(link.remote.double(1));
    link.close();
    said(hello(), inside.win, 'https://inside.example');
    expect(inside.posted).toEqual([]);
    expect(await waiting).toBe('closed');
    expect(await code(link.remote.double(1))).toBe('closed');
    expect(await code(link.ready)).toBe('closed');
  });
  test('a link without a frame waits, and lets go of a frame again', async () => {
    const inside = windowLike();
    const link = kept(frameLink<Inside>({ timeout: 30 }));
    const frame = frameLike(inside.win, { src: 'https://inside.example/' });
    link.attach(frame);
    link.attach(null);
    said(hello(), inside.win, 'https://inside.example');
    expect(inside.posted).toEqual([]);
    link.attach(frame);
    said(hello(), inside.win, 'https://inside.example');
    expect(inside.posted).toHaveLength(1);
    expect(await code(link.remote.double(1))).toBe('timeout');
  });
});

describe('who the page inside listens to', () => {
  test('it says hello until it is answered, to whoever holds it, with nothing secret', async () => {
    const around = windowLike();
    Object.defineProperty(globalThis, 'parent', { value: around.win, configurable: true });
    const inside = kept(connectParent({ origin: 'https://app.example', height: false }));
    await flush(120);
    expect(around.posted.length).toBeGreaterThan(1);
    expect(around.posted[0]?.target).toBe('*');
    expect(Object.keys(around.posted[0]?.data as object).toSorted()).toEqual([
      'session',
      'soroe-frame',
      'version',
    ]);
    const { session } = (around.posted[0]?.data ?? {}) as { session?: string };
    const welcome = { 'soroe-frame': 'welcome', version: 1, session };
    const port = (): MessagePort[] => [new MessageChannel().port2];
    // Not the parent, not an allowed origin, not this page's hello, no channel
    said(welcome, windowLike().win, 'https://app.example', port());
    said(welcome, around.win, 'https://evil.example', port());
    said({ ...welcome, session: 'other' }, around.win, 'https://app.example', port());
    said(welcome, around.win, 'https://app.example');
    const waited = (): Promise<unknown> => Promise.race([code(inside.ready), flush(5)]);
    expect(await waited()).toBeUndefined();
    said(welcome, around.win, 'https://app.example', port());
    expect(await waited()).toBe('no error');
    const count = around.posted.length;
    await flush(150);
    expect(around.posted).toHaveLength(count);
  });
  test('several origins can be allowed, and `*` allows any', async () => {
    const { frame } = pair('https://b.example');
    kept(connectFrame(frame));
    const inside = kept(
      connectParent({ origin: ['https://a.example', 'https://b.example'], height: false }),
    );
    expect(await code(inside.ready)).toBe('no error');
    const any = pair('https://c.example');
    kept(connectFrame(any.frame));
    expect(await code(kept(connectParent({ origin: '*', height: false })).ready)).toBe('no error');
  });
  test('a page that is not in a frame, or is never answered, says so', async () => {
    Object.defineProperty(globalThis, 'parent', { value: globalThis.window, configurable: true });
    expect(await code(kept(connectParent({ origin: '*' })).ready)).toBe('closed');
    const around = windowLike();
    Object.defineProperty(globalThis, 'parent', { value: around.win, configurable: true });
    expect(await code(kept(connectParent({ origin: '*', timeout: 30 })).ready)).toBe('timeout');
    const closed = connectParent({ origin: '*' });
    closed.close();
    expect(await code(closed.ready)).toBe('closed');
  });
});
