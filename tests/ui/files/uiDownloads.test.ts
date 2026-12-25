/** Files that are downloaded: read piece by piece, kept as state, and drawn. */
import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test';

import type {
  Download,
  DownloadsOptions,
  DownloadsState,
  ReadProgress,
} from '../../../packages/ui/jsx/index';
import { jsx } from '../../../vendor/preact';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

/** An answer whose pieces the test hands out. */
function answer(headers: Record<string, string> = {}) {
  let pieces: ReadableStreamDefaultController<Uint8Array<ArrayBuffer>> | undefined;
  const body = new ReadableStream<Uint8Array<ArrayBuffer>>({
    start: (controller) => {
      pieces = controller;
    },
  });
  return {
    response: new Response(body, { headers }),
    send: (bytes: number) => pieces?.enqueue(new Uint8Array(bytes)),
    end: () => pieces?.close(),
  };
}

describe('reading an answer', () => {
  const read = async (headers: Record<string, string>, bytes: number): Promise<ReadProgress[]> => {
    const told: ReadProgress[] = [];
    const { response, send, end } = answer(headers);
    const reading = ui.readFile(response, (now) => {
      told.push(now);
    });
    send(bytes);
    end();
    const file = await reading;
    expect(file.size).toBe(bytes);
    return told;
  };

  test('tells how much has come, from nothing to all', async () => {
    const told = await read({ 'content-length': '40' }, 40);
    expect(told.at(0)).toEqual({ received: 0, total: 40 });
    expect(told.at(-1)).toEqual({ received: 40, total: 40 });
  });
  test('does not make up a size: none given, not a number, or that of a packed answer', async () => {
    const without = [
      {},
      { 'content-length': 'many' },
      { 'content-length': '40', 'content-encoding': 'gzip' },
    ];
    const told = await Promise.all(without.map((headers) => read(headers, 40)));
    expect(told.map((each) => each.at(-1))).toEqual(
      without.map(() => ({ received: 40, total: undefined })),
    );
    // Packed, by a server that does not say so: more comes than was said
    const packed = await read({ 'content-length': '10' }, 40);
    expect(packed.at(-1)).toEqual({
      received: 40,
      total: undefined,
    });
  });
  test('keeps the type, also of an answer without a body', async () => {
    const { response, end } = answer({ 'content-type': 'image/png' });
    end();
    const picture = await ui.readFile(response);
    expect(picture.type).toBe('image/png');
    const nothing = await ui.readFile(new Response(null, { status: 204 }));
    expect(nothing.size).toBe(0);
  });
  test('saves under the name it is given', () => {
    const clicked: string[] = [];
    const click = spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(this.download, this.href.split(':')[0] ?? '');
    });
    const revoke = spyOn(URL, 'revokeObjectURL');
    const later = spyOn(globalThis, 'setTimeout');
    ui.saveFile(new Blob(['x']), 'a.txt');
    click.mockRestore();
    // The browser reads the address after this turn
    expect(revoke).not.toHaveBeenCalled();
    const [free] = later.mock.calls.at(-1) ?? [];
    later.mockRestore();
    if (typeof free === 'function') free();
    expect(revoke).toHaveBeenCalledTimes(1);
    revoke.mockRestore();
    expect(clicked).toEqual(['a.txt', 'blob']);
    expect(all('a')).toEqual([]);
  });
});

describe('downloads as state', () => {
  let state: DownloadsState;
  function App({ options }: { options: DownloadsOptions }) {
    state = ui.useDownloads(options);
    const { items, cancel: onCancel, retry: onRetry, remove: onRemove } = state;
    return jsx(ui.DownloadList, { label: 'Downloads', items, onCancel, onRetry, onRemove });
  }
  const show = async (options: DownloadsOptions = {}): Promise<void> => {
    draw(App, { options });
    await flush(60);
  };

  test('shows how far it is, hands the file on, and says that it arrived', async () => {
    const onArrive = mock<(file: Blob, name: string) => void>();
    await show({ onArrive });
    const { response, send, end } = answer({ 'content-length': '2000000' });
    state.start(() => Promise.resolve(response), 'a.zip');
    // Two pieces at once, and then a pause: both are counted
    send(500_000);
    send(500_000);
    // Drawn when the piece has been read, which a busy machine takes its time for
    const isHalf = (): boolean => all('.soroe-detail').some((el) => el.textContent.endsWith('50%'));
    // oxlint-disable-next-line no-restricted-syntax, eslint/no-await-in-loop -- looks again until it is there
    for (let left = 100; left > 0 && !isHalf(); left -= 1) await Bun.sleep(10);
    expect(one('progress').getAttribute('aria-label')).toBe('Downloading a.zip');
    expect(one('.soroe-detail').textContent).toBe('2 MB50%');
    send(1_000_000);
    end();
    await flush(60);
    expect(all('progress')).toEqual([]);
    expect(one('.soroe-detail').textContent).toBe('2 MBDownloaded');
    expect(onArrive.mock.calls.map(([file, name]) => [file.size, name])).toEqual([
      [2_000_000, 'a.zip'],
    ]);
    expect(one('[role="status"]').textContent.trim()).toBe('a.zip downloaded');
    named('Remove a.zip').click();
    await flush();
    expect(state.items).toEqual([]);
  });
  test('stops when it is cancelled, and keeps nothing', async () => {
    const onArrive = mock<(file: Blob, name: string) => void>();
    await show({ onArrive });
    const { response, send, end } = answer();
    const signals: AbortSignal[] = [];
    state.start((signal) => {
      signals.push(signal);
      return Promise.resolve(response);
    }, 'a.zip');
    await flush(60);
    named('Cancel the download of a.zip').focus();
    named('Cancel the download of a.zip').click();
    send(10);
    end();
    await flush(60);
    expect(signals.map(({ aborted }) => aborted)).toEqual([true]);
    expect(state.items).toEqual([]);
    expect(document.activeElement).toBe(one('ul'));
    expect(onArrive).not.toHaveBeenCalled();
  });
  test('says why it did not arrive, and starts again from the same place', async () => {
    const answers = [new Response('', { status: 403 }), new Response('ok')];
    const get = spyOn(globalThis, 'fetch').mockImplementation(
      Object.assign(() => Promise.resolve(answers.shift() ?? new Response('')), {
        preconnect: () => undefined,
      }),
    );
    const describeError = (reason: unknown): string | undefined =>
      reason instanceof Response ? `Refused (${String(reason.status)}).` : undefined;
    await show({ onArrive: () => undefined, describeError });
    state.start('/a.zip', 'a.zip');
    await flush(60);
    expect(one('.soroe-error').textContent).toBe('Refused (403).');
    named('Try again, a.zip').click();
    await flush(60);
    expect(get.mock.calls.map(([url]) => url)).toEqual(['/a.zip', '/a.zip']);
    get.mockRestore();
    expect(state.items).toEqual([{ id: '1', name: 'a.zip', detail: '2 byte', done: true }]);
    state.retry({ id: 'gone' });
    state.start(() => Promise.reject(new TypeError('offline')), 'b.zip');
    await flush(60);
    expect(one('.soroe-error').textContent).toBe('It could not be downloaded.');
  });
  test('stops everything when its component goes away', async () => {
    await show();
    const signals: AbortSignal[] = [];
    state.start((signal) => {
      signals.push(signal);
      return Promise.resolve(answer().response);
    }, 'a.zip');
    clear();
    await flush(60);
    expect(signals.map(({ aborted }) => aborted)).toEqual([true]);
  });
});

describe('one download', () => {
  const FILE: Download = { id: 'a', name: 'a.zip', busy: true };

  test('takes no room without one, and says the end of the one it had', async () => {
    draw(ui.DownloadStatus, { item: undefined });
    expect(one('div').textContent).toBe('');
    draw(ui.DownloadStatus, { item: FILE });
    await flush(60);
    expect(one('[role="img"]').getAttribute('aria-label')).toBe('Downloading a.zip');
    draw(ui.DownloadStatus, { item: { ...FILE, busy: false, error: 'Offline.' } });
    await flush(60);
    expect(one('[role="status"]').textContent.trim()).toBe('a.zip: Offline.');
  });
  test('keeps the focus when "Try again" goes away', () => {
    const onRetry = mock<(item: Download) => void>();
    draw(ui.DownloadStatus, { item: { id: 'a', name: 'a.zip', error: 'Offline.' }, onRetry });
    named('Try again, a.zip').click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(document.activeElement?.getAttribute('tabindex')).toBe('-1');
  });
  test('is said in the language of the app', () => {
    const saidIn = (locale: string): string[] => {
      draw(ui.UiProvider, {
        locale,
        words: { ja: ui.ja, zh: ui.zhHans },
        children: jsx(ui.DownloadStatus, {
          item: { ...FILE, progress: 0.5 },
          onCancel: () => undefined,
        }),
      });
      const said = ['progress', 'button'].map((el) => one(el).getAttribute('aria-label') ?? '');
      clear();
      return said;
    };
    expect(saidIn('ja')).toEqual(['a.zipをダウンロード中', 'a.zipのダウンロードをやめる']);
    expect(saidIn('zh-CN')).toEqual(['正在下载 a.zip', '取消下载 a.zip']);
    expect([ui.ja.downloadDone, ui.zhHans.downloadDone]).toEqual(['ダウンロード済み', '已下载']);
    const ended = [ui.ja, ui.zhHans].map(({ downloaded }) => downloaded('a.zip'));
    expect(ended).toEqual(['a.zipをダウンロードしました', 'a.zip 已下载']);
  });
});
