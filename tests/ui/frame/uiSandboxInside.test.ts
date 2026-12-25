/**
 * What runs the code inside the sandbox of `runCode`, with a stand-in for the window around it. That the
 * sandbox holds is tested in a real Chrome (packages/ui/tests/codeRunner.test.ts).
 */
import { describe, expect, test } from 'bun:test';

import type { Order } from '../../../packages/ui/jsx/lib/sandboxHost';
import { codeInside } from '../../../packages/ui/jsx/lib/sandboxInside';
import { textOf } from '../../../packages/ui/jsx/lib/sandboxText';
import { setupDom, waitFor } from '../../dom';
import { around, fire, kinds, put, sent, standIn, type Message } from './sandboxStand';

setupDom();
standIn();

describe('the inside, that runs the code', () => {
  const order = (code: string, more: Partial<Order> = {}): Order => ({
    code,
    values: {},
    maxLines: 100,
    ...more,
  });
  const run = async (code: string, more: Partial<Order> = {}): Promise<Message> => {
    codeInside({ isPage: false, isOpen: false }, textOf);
    expect(sent).toEqual([{ kind: 'here' }]);
    sent.length = 0;
    fire('message', { data: order(code, more) });
    await waitFor(() => kinds().some((kind) => kind === 'done' || kind === 'failed'));
    return sent.find(({ kind }) => kind === 'done' || kind === 'failed') ?? {};
  };
  const lines = (): unknown[] =>
    sent.flatMap(({ kind, level, text }) =>
      kind === 'line' ? [`${String(level)} ${String(text)}`] : [],
    );

  test('an expression gives its value, also with a semicolon after it or a comment', async () => {
    expect(await run('1 + 1;')).toMatchObject({ kind: 'done', text: '2', value: 2 });
  });
  test('statements give what they return, and may wait', async () => {
    expect(
      await run('const a = await Promise.resolve(2);\nreturn a * n', { values: { n: 21 } }),
    ).toMatchObject({
      text: '42',
    });
  });
  test('without a value there is no text', async () => {
    expect(await run('let a = 1')).toMatchObject({ kind: 'done', text: undefined });
  });
  test('what cannot be copied comes as text only', async () => {
    put('postMessage', (data: Message) => {
      if (typeof data['value'] === 'function') throw new Error('DataCloneError');
      sent.push(data);
    });
    const done = await run('() => 1');
    expect(done['text']).toBe('ƒ ()');
    expect('value' in done).toBe(false);
  });
  test('what is thrown is told, also when it is no error, and when it is no JavaScript', async () => {
    expect(await run('null.x')).toMatchObject({ kind: 'failed', error: { name: 'TypeError' } });
  });
  test('a thrown text', async () => {
    expect(await run('throw "no"')).toMatchObject({ error: { name: '', message: '"no"' } });
  });
  test('no JavaScript', async () => {
    expect(await run('let = = 1')).toMatchObject({ error: { name: 'SyntaxError' } });
  });
  test('an error that cannot be read is still an error', async () => {
    const code =
      'const e = new Error(); Object.defineProperty(e, "message", { get() { throw 1 } }); throw e';
    expect(await run(code)).toMatchObject({ error: { message: '[unreadable]' } });
  });

  test('the console tells its lines', async () => {
    await run(`
      console.log('a', 1, { b: 2 }); console.info('i'); console.debug('d'); console.warn('w'); console.error('e');
      console.dir([1]); console.table([2]); console.assert(true, 'x'); console.assert(false, 'y');
      console.count(); console.count(); console.time('t'); console.timeLog('t'); console.timeEnd('t'); console.timeEnd('t');
      console.clear();`);
    const [timeLog, timeEnd] = lines().splice(10, 2);
    expect(timeLog).toMatch(/^log t: [\d.]+ ms$/u);
    expect(timeEnd).toMatch(/^log t: [\d.]+ ms$/u);
    expect(lines().toSpliced(10, 2)).toEqual([
      'log a 1 { b: 2 }',
      'info i',
      'debug d',
      'warn w',
      'error e',
      'log [1]',
      'log [2]',
      'error Assertion failed y',
      'log default: 1',
      'log default: 2',
      'log t: not started',
    ]);
    expect(kinds()).toContain('clear');
  });
  test('the console takes so many lines and says once that it is full', async () => {
    await run('for (let i = 0; i < 50; i += 1) { console.log(i); console.clear() }', {
      maxLines: 4,
    });
    expect(kinds()).toEqual(['line', 'clear', 'line', 'clear', 'full', 'done']);
  });

  test('what is thrown later is a line too', async () => {
    await run('setTimeout(() => { throw new RangeError("late") }, 1); let a');
    await waitFor(() => lines().length === 1);
    expect(lines()).toEqual(['error RangeError: late']);
    fire('error', { error: new Error('event') });
    fire('error', { error: null, message: 'Script error.' });
    fire('error', { error: null, message: '' });
    fire('unhandledrejection', { reason: 'nobody' });
    expect(lines().slice(1)).toEqual([
      'error Error: event',
      'error Script error.',
      'error "nobody"',
    ]);
  });
  test('it runs one order, and answers when it is asked', async () => {
    await run('1');
    fire('message', { data: order('2') });
    fire('message', { data: 'ask' });
    await Bun.sleep(5);
    expect(kinds()).toEqual(['done', 'alive']);
  });

  test('in a page it listens to the page around it only', () => {
    put('parent', around);
    put('RTCPeerConnection', () => undefined);
    codeInside({ isPage: true, isOpen: true }, textOf);
    expect(Reflect.get(globalThis, 'RTCPeerConnection')).toBeDefined();
    fire('message', { data: 'ask', source: {} });
    expect(kinds()).toEqual(['here']);
    fire('message', { data: 'ask', source: around });
    expect(kinds()).toEqual(['here', 'alive']);
  });
  test('in a page that may not reach every address there is no WebRTC, which no policy would hold back', () => {
    put('parent', around);
    put('RTCPeerConnection', () => undefined);
    codeInside({ isPage: true, isOpen: false }, textOf);
    expect(Reflect.get(globalThis, 'RTCPeerConnection')).toBeUndefined();
  });
  test('where text may not be run, it says so', async () => {
    const real = globalThis.Function;
    codeInside({ isPage: false, isOpen: false }, textOf);
    globalThis.Function = (() => {
      throw new EvalError('no unsafe-eval');
    }) as unknown as FunctionConstructor;
    try {
      fire('message', { data: order('1') });
    } finally {
      globalThis.Function = real;
    }
    await waitFor(() => kinds().includes('blocked'));
  });
});
