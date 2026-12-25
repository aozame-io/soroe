/** `runCode` seen from the app: what it makes of the messages from the sandbox, which nobody vouches for. */
import { afterAll, afterEach, beforeAll, describe, expect, mock, spyOn, test } from 'bun:test';

import type { CodeLine, CodeRun, RunCodeOptions } from '../../../packages/ui/jsx/index';
import { setupDom, waitFor } from '../../dom';

setupDom();
// happy-dom loads no page into an iframe, and says so on the console each time
beforeAll(() => {
  spyOn(console, 'error').mockImplementation(() => undefined);
});
afterAll(() => {
  mock.restore();
});
const { runCode } = await import('../../../packages/ui/jsx/index');

let last: CodeRun | undefined;
afterEach(() => last?.stop());

/** A run whose sandbox is played by the test: `say` is what comes from it, `posted` what went there. */
function start(options: RunCodeOptions = {}) {
  const lines: CodeLine[] = [];
  const posted: unknown[] = [];
  const run = runCode('1 + 1', { onLine: (line) => void lines.push(line), ...options });
  last = run;
  const inside = { postMessage: (data: unknown) => void posted.push(data) };
  Object.defineProperty(run.frame, 'contentWindow', { value: inside });
  const say = (data: unknown, source: unknown = inside): void => {
    globalThis.dispatchEvent(
      new MessageEvent('message', { data, source: source as MessageEventSource }),
    );
  };
  return { run, lines, posted, say };
}

describe('a run', () => {
  test('is in a sandbox without the origin of the app, and out of sight without a page', () => {
    const { run } = start({ title: 'Sum' });
    expect(run.frame.getAttribute('sandbox')).toBe('allow-scripts allow-forms');
    expect(run.frame.hidden).toBe(true);
    expect(run.frame.title).toBe('Sum');
    expect(run.frame.isConnected).toBe(true);
    const box = document.createElement('div');
    const shown = runCode('1', { html: '', into: box });
    expect(box.firstElementChild).toBe(shown.frame);
    expect(shown.frame.hidden).toBe(false);
    shown.stop();
    expect(box.children).toHaveLength(0);
  });

  test('sends its order once it is greeted, and gives what came of it', async () => {
    const { run, posted, say, lines } = start({ values: { n: 1 }, maxLines: 3 });
    say({ kind: 'hello' }, {});
    expect(posted).toEqual([]);
    say({ kind: 'hello' });
    say({ kind: 'hello' });
    expect(posted).toEqual([{ code: '1 + 1', values: { n: 1 }, maxLines: 3, html: undefined }]);
    say({ kind: 'line', level: 'warn', text: 'w' });
    say({ kind: 'done', text: '2', value: 2, ms: 1.5 });
    say({ kind: 'failed', error: { name: 'Late', message: '' }, ms: 1 });
    expect(await run.result).toEqual({ status: 'done', text: '2', value: 2, ms: 1.5 });
    // A timer of the code writes on
    say({ kind: 'line', level: 'error', text: 'e', line: 3 });
    expect(lines).toEqual([
      { level: 'warn', text: 'w' },
      { level: 'error', text: 'e', line: 3 },
    ]);
    run.stop();
    run.stop();
    expect(await run.ended).toBe('stopped');
    say({ kind: 'line', level: 'log', text: 'after' });
    expect(lines).toHaveLength(2);
  });

  test('takes nothing that looks wrong for what it is', async () => {
    const { run, say, lines } = start();
    say({ kind: 'hello' });
    [null, 'done', 1, {}, { kind: 'line', level: 'html', text: 'x' }].forEach((data) => {
      say(data);
    });
    say({ kind: 'line', level: 'log', text: { a: 1 }, line: 'x' });
    expect(lines).toEqual([{ level: 'log', text: '' }]);
    say({ kind: 'failed', error: 'x', ms: 'x' });
    expect(await run.result).toEqual({ status: 'failed', error: { name: '', message: '' }, ms: 0 });
  });

  test('tells a cleared and a full console', () => {
    const told: string[] = [];
    const { say } = start({
      onClear: () => void told.push('clear'),
      onFull: () => void told.push('full'),
    });
    say({ kind: 'clear' });
    say({ kind: 'full' });
    expect(told).toEqual(['clear', 'full']);
  });

  test('copies the values at once, and refuses what cannot be copied', () => {
    const values = { list: [1] };
    const { posted, say } = start({ values });
    values.list.push(2);
    say({ kind: 'hello' });
    expect(posted[0]).toMatchObject({ values: { list: [1] } });
    expect(() => runCode('1', { values: { f: () => 1 } })).toThrow();
    expect(() => runCode('1', { allow: { network: ['nowhere'] } })).toThrow(TypeError);
  });
});

describe('the end of a run', () => {
  test('comes after the timeout, and takes the frame away', async () => {
    const { run, say } = start({ timeout: 30 });
    say({ kind: 'hello' });
    expect(await run.result).toMatchObject({ status: 'timeout' });
    expect(run.frame.isConnected).toBe(false);
  });
  test('comes quietly for the timers of a worker whose code was done', async () => {
    const { run, say } = start({ timeout: 30 });
    say({ kind: 'hello' });
    say({ kind: 'done', ms: 1 });
    expect(await run.result).toEqual({ status: 'done', value: undefined, ms: 1 });
    expect(await run.ended).toBe('done');
  });
  test('comes when the sandbox may not run, or sends far too much', async () => {
    const blocked = start();
    blocked.say({ kind: 'blocked' });
    expect(await blocked.run.result).toMatchObject({ status: 'blocked' });
    const flood = start();
    flood.say({ kind: 'flood' });
    expect(await flood.run.result).toMatchObject({ status: 'stopped' });
  });
  test('comes when the outer page is loaded and stays silent', async () => {
    const { run } = start();
    run.frame.dispatchEvent(new Event('load'));
    expect(await run.result).toMatchObject({ status: 'blocked' });
  });
  test('comes when a page answers no more after its code, and not while it does', async () => {
    const { run, say, posted } = start({ html: '', timeout: 500 });
    say({ kind: 'hello' });
    say({ kind: 'done', ms: 1 });
    await waitFor(() => posted.length === 2);
    expect(posted[1]).toBe('ask');
    say({ kind: 'alive' });
    expect(run.frame.isConnected).toBe(true);
    expect(await run.ended).toBe('timeout');
    expect(await run.result).toMatchObject({ status: 'done' });
  });
  test('never comes by itself with a timeout of 0', async () => {
    const { run, say } = start({ html: '', timeout: 0 });
    say({ kind: 'hello' });
    say({ kind: 'done', ms: 1 });
    await Bun.sleep(20);
    expect(run.frame.isConnected).toBe(true);
  });
});
