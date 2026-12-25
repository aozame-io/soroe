/** The part that runs code: its button, what it shows of a run, and when it runs by itself. */
import { afterAll, afterEach, beforeAll, describe, expect, mock, spyOn, test } from 'bun:test';

import type { CodeResult, CodeRunnerProps } from '../../../packages/ui/jsx/index';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
// happy-dom loads no page into an iframe, and says so on the console each time
beforeAll(() => {
  spyOn(console, 'error').mockImplementation(() => undefined);
});
afterAll(() => {
  mock.restore();
});
const ui = await import('../../../packages/ui/jsx/index');
afterEach(clear);

const show = async (props: Partial<CodeRunnerProps> = {}): Promise<void> => {
  draw(ui.CodeRunner, { title: 'Sum', code: '1 + 1', ...props });
  await flush(60);
};
const button = (): HTMLElement => one('button');
const status = (): string => one('[role="status"]').textContent;
const frame = (): HTMLIFrameElement => one('iframe') as HTMLIFrameElement;
/** What the sandbox of the run says. */
const say = (data: unknown): void => {
  if (frame().contentWindow === null || !('isInside' in (frame().contentWindow ?? {})))
    Object.defineProperty(frame(), 'contentWindow', {
      value: { isInside: true, postMessage: () => undefined },
      configurable: true,
    });
  globalThis.dispatchEvent(new MessageEvent('message', { data, source: frame().contentWindow }));
};
const texts = (): string[] => all('[role="log"] > div').map((el) => el.textContent);

describe('the button', () => {
  test('runs the code, stops it, and runs it again from the start', async () => {
    const ends: CodeResult[] = [];
    await show({ onEnd: (result) => void ends.push(result) });
    expect(all('iframe')).toHaveLength(0);
    expect([button().textContent, status()]).toEqual(['Run', '']);
    button().click();
    await waitFor(() => status() === 'Running');
    expect(button().textContent).toBe('Stop');
    say({ kind: 'line', level: 'log', text: 'one' });
    await waitFor(() => texts().length === 1);
    button().click();
    await waitFor(() => status() === 'Stopped');
    expect(ends.map((end) => end.status)).toEqual(['stopped']);
    expect(all('iframe')).toHaveLength(0);
    button().click();
    await waitFor(() => status() === 'Running');
    expect(texts()).toEqual([]);
    say({ kind: 'done', text: '2', value: 2, ms: 3.4 });
    await waitFor(() => status() === 'Done in 3 ms');
    expect(texts()).toEqual(['Result:2']);
    expect(ends.at(-1)).toMatchObject({ status: 'done', value: 2 });
  });

  test('a new run ends the one before without a word', async () => {
    const ends: CodeResult[] = [];
    await show({ html: '', onEnd: (result) => void ends.push(result) });
    button().click();
    say({ kind: 'done', ms: 1 });
    await waitFor(() => ends.length === 1);
    button().click();
    await flush();
    expect(all('iframe')).toHaveLength(1);
    expect(ends).toHaveLength(1);
  });
});

describe('what it shows', () => {
  test('lines with their weight, errors with their line, and a full console', async () => {
    await show({ maxLines: 5 });
    button().click();
    say({ kind: 'line', level: 'log', text: 'gone' });
    say({ kind: 'clear' });
    say({ kind: 'line', level: 'warn', text: 'careful' });
    say({ kind: 'line', level: 'error', text: 'Error: late', line: 4 });
    say({ kind: 'full' });
    say({ kind: 'failed', error: { name: 'TypeError', message: 'no', line: 2 }, ms: 1 });
    await waitFor(() => status() === 'Stopped by an error');
    expect(texts()).toEqual([
      'careful',
      'Error: lateline 4',
      'Only the first 5 lines are shown.',
      'TypeError: noline 2',
    ]);
    expect(all('.is-warn svg, .is-error svg')).toHaveLength(3);
  });

  test('that the code took too long, or may not run here', async () => {
    await show({ timeout: 20 });
    button().click();
    say({ kind: 'hello' });
    await waitFor(() => status() === 'Ended: it took too long');
    button().click();
    await flush();
    say({ kind: 'blocked' });
    await waitFor(() => status() === 'This page does not allow code to run here.');
  });

  test('a page that was done and later answers no more', async () => {
    await show({ html: '', timeout: 100 });
    button().click();
    say({ kind: 'hello' });
    say({ kind: 'done', ms: 1 });
    await waitFor(() => status() === 'Done in 1 ms');
    await waitFor(() => status() === 'Ended: it took too long');
  });

  test('a mistake of the app, where it is seen', async () => {
    const ends: CodeResult[] = [];
    await show({ allow: { network: ['nowhere'] }, onEnd: (result) => void ends.push(result) });
    button().click();
    await waitFor(() => status() === 'Stopped by an error');
    expect(texts()[0]).toContain('allow.network takes origins');
    expect(ends).toHaveLength(1);
  });

  test('the page of the code, with the theme where it is asked for', async () => {
    await show({ html: '<p>hi', height: '10rem' });
    const page = (): HTMLElement => one('.soroe-page');
    expect(page().hidden).toBe(false);
    expect(page().getAttribute('style')).toContain('10rem');
    button().click();
    expect(frame().title).toBe('Sum');
    let sent = '';
    Object.defineProperty(frame(), 'contentWindow', {
      value: { isInside: true, postMessage: (data: { html: string }) => (sent = data.html) },
      configurable: true,
    });
    say({ kind: 'hello' });
    expect(sent).toBe('<p>hi');
    await show({ html: '<p>hi', theme: true });
    button().click();
    await waitFor(() => status() === 'Stopped');
    button().click();
    await flush();
    Object.defineProperty(frame(), 'contentWindow', {
      value: { isInside: true, postMessage: (data: { html: string }) => (sent = data.html) },
      configurable: true,
    });
    say({ kind: 'hello' });
    expect(sent).toMatch(/^<style.*color-scheme.*<\/style><p>hi$/u);
  });

  test('the newest line, until the reader scrolls back', async () => {
    await show();
    button().click();
    say({ kind: 'line', level: 'log', text: 'one' });
    await waitFor(() => texts().length === 1);
    const log = one('[role="log"]');
    let height = 500;
    Object.defineProperty(log, 'scrollHeight', { get: () => height });
    Object.defineProperty(log, 'clientHeight', { value: 100 });
    say({ kind: 'line', level: 'log', text: 'two' });
    await waitFor(() => log.scrollTop === 500);
    log.scrollTop = 0;
    log.dispatchEvent(new Event('scroll'));
    height = 600;
    say({ kind: 'line', level: 'log', text: 'three' });
    await waitFor(() => texts().length === 3);
    expect(log.scrollTop).toBe(0);
  });
});

describe('with `auto`', () => {
  test('it runs at once, and again when the code has stood still', async () => {
    await show({ auto: true });
    await waitFor(() => all('iframe').length === 1);
    const first = frame();
    await show({ auto: true, code: '2' });
    await show({ auto: true, code: '2 + 2' });
    expect(frame()).toBe(first);
    await waitFor(() => all('iframe').length === 1 && frame() !== first);
  });
});

test('a runner that goes away takes its run with it', async () => {
  const ends: CodeResult[] = [];
  await show({ onEnd: (result) => void ends.push(result) });
  button().click();
  const { isConnected } = frame();
  const run = frame();
  clear();
  await flush();
  expect([isConnected, run.isConnected, ends.length]).toEqual([true, false, 0]);
});

test('says how long it took, where, and what is left out in Japanese and Chinese', () => {
  const said = [ui.ja, ui.zhHans].map((words) => [
    words.codeDone(3),
    words.codeLine(2),
    words.codeFull(1000),
  ]);
  expect(said).toEqual([
    ['3 ms で完了', '2 行目', '最初の 1000 行だけを表示しています。'],
    ['已完成，用时 3 毫秒', '第 2 行', '仅显示前 1000 行。'],
  ]);
});
