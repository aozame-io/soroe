/** What is in a file: the viewer for it, its bytes, and what stands there until or unless they come. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import type { FileContentProps, FileSource, FileViewer } from '../../../packages/ui/jsx/index';
import { bytesOf, TooLargeError, viewerFor } from '../../../packages/ui/jsx/lib/fileReading';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
});
afterEach(clear);

const text = (more: Partial<Pick<FileViewer, 'endings' | 'maxBytes'>> = {}): FileViewer => ({
  endings: ['txt', 'dockerfile', '.env'],
  read: 'text',
  view: (content, { name }) => `${name}: ${content}`,
  ...more,
});
const bytes = (...values: number[]): Uint8Array<ArrayBuffer> => new Uint8Array(values);

describe('the viewer for a file', () => {
  test('goes by the end of the name or the whole of it, in any case, and the first one wins', () => {
    const [first, second] = [text(), text({ endings: ['txt', 'log'] })];
    const found = ['a.TXT', 'a.log', 'Dockerfile', '.env', 'txt.zip', 'a.dockerfile.zip'].map(
      (name) => viewerFor(name, [first, second]),
    );
    expect(found).toEqual([first, second, first, first, undefined, undefined]);
    expect(viewerFor('a.txt', undefined)).toBeUndefined();
  });
});

describe('the text in bytes', () => {
  test('is UTF-8 without its mark, or UTF-16 with one', () => {
    expect(ui.decodeText(new TextEncoder().encode('\uFEFF揃え'))).toBe('揃え');
    expect(ui.decodeText(bytes(0xff, 0xfe, 0x42, 0x30))).toBe('あ');
    expect(ui.decodeText(bytes(0xfe, 0xff, 0x30, 0x42))).toBe('あ');
    expect(ui.decodeText(bytes())).toBe('');
  });
  test('is else in the older encoding of the language', () => {
    expect(ui.decodeText(bytes(0x82, 0xa0), 'ja-JP')).toBe('あ');
    expect(ui.decodeText(bytes(0xd6, 0xd0), 'zh-Hans')).toBe('中');
    expect(ui.decodeText(bytes(0xa4, 0xa4), 'zh-TW')).toBe('中');
    expect(ui.decodeText(bytes(0xe9))).toBe('é');
  });
});

describe('the bytes of a file', () => {
  const read = (source: FileSource, most = 10): Promise<Uint8Array<ArrayBuffer>> =>
    bytesOf(source, most, new AbortController().signal, () => {});
  /** What it throws. */
  const failure = async (reading: Promise<unknown>): Promise<unknown> => {
    try {
      await reading;
      return undefined;
    } catch (error) {
      return error;
    }
  };
  test('come from a Blob or an answer', async () => {
    expect(await read(new Blob([bytes(1, 2)]))).toEqual(bytes(1, 2));
    expect(await read(async () => new Response(bytes(3)))).toEqual(bytes(3));
  });
  test('are not taken from an answer that is a failure', async () => {
    const error = await failure(read(async () => new Response('no', { status: 404 })));
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(TooLargeError);
  });
  test('stop when there are too many: as said by the server, or as counted', async () => {
    let asked: AbortSignal | undefined;
    const said = read(async (signal) => {
      asked = signal;
      return new Response(bytes(1), { headers: { 'content-length': '11' } });
    });
    expect(await failure(said)).toBeInstanceOf(TooLargeError);
    expect(asked?.aborted).toBe(true);
    expect(await failure(read(async () => new Response(new Uint8Array(11))))).toBeInstanceOf(
      TooLargeError,
    );
    expect(await failure(read(new Blob([new Uint8Array(11)])))).toBeInstanceOf(TooLargeError);
    const most = await read(new Blob([new Uint8Array(10)]));
    expect(most.length).toBe(10);
  });
});

describe('what is in a file', () => {
  const show = (more: Partial<FileContentProps>): void => {
    draw(ui.FileContent, {
      file: { id: 'a', name: 'a.txt' },
      source: new Blob(['hello']),
      viewer: text(),
      ...more,
    });
  };
  const shown = (): string => document.body.textContent;

  test('is drawn by the viewer, as text or as bytes', async () => {
    show({});
    expect(all('[aria-busy="true"]').length).toBe(1);
    await waitFor(() => shown() === 'a.txt: hello');
    show({
      file: { id: 'b', name: 'b.bin' },
      viewer: {
        endings: ['bin'],
        read: 'bytes',
        view: (content) => `${String(content.length)} bytes`,
      },
    });
    await waitFor(() => shown() === '5 bytes');
  });
  test('says how much has come, when that is known', async () => {
    const body = new ReadableStream<Uint8Array<ArrayBuffer>>({
      start: (controller) => controller.enqueue(bytes(1, 2, 3)),
    });
    show({
      source: async () => new Response(body, { headers: { 'content-length': '6' } }),
    });
    await waitFor(() => all('progress')[0]?.getAttribute('value') === '3');
  });
  test('says that it did not come, and tries again', async () => {
    let tries = 0;
    show({
      source: async () => {
        tries += 1;
        return tries === 1 ? new Response(null, { status: 500 }) : new Response('there');
      },
    });
    await waitFor(() => shown().includes('The file could not be loaded.'));
    one('button').click();
    await waitFor(() => shown() === 'a.txt: there');
  });
  test('is not fetched when it is known to be too large', async () => {
    const source = mock(async () => new Response('x'));
    show({ file: { id: 'a', name: 'a.txt', size: 9 }, viewer: text({ maxBytes: 8 }), source });
    await waitFor(() => shown() === 'This file is too large to show here.');
    expect(source).not.toHaveBeenCalled();
  });
  test('stops being fetched when another file comes, and is not fetched again for a new function', async () => {
    const signals: AbortSignal[] = [];
    const source = (signal: AbortSignal): Promise<Response> => {
      signals.push(signal);
      return new Promise(() => {});
    };
    show({ source });
    await waitFor(() => signals.length === 1);
    show({ source: (signal) => source(signal) });
    await flush(60);
    expect(signals.length).toBe(1);
    show({ file: { id: 'b', name: 'b.txt' }, source });
    await waitFor(() => signals.length === 2);
    expect(signals.map(({ aborted }) => aborted)).toEqual([true, false]);
  });
  test('is opened in a preview by its viewers, after what the app draws itself', async () => {
    const items = [
      { id: 'a', name: 'a.txt' },
      { id: 'b', name: 'b.txt' },
      { id: 'c', name: 'c.zip' },
    ];
    const source = mock((): FileSource => new Blob(['hello']));
    const preview = (current: string): void =>
      draw(ui.FilePreview, {
        items,
        current,
        onCurrent: () => {},
        children: ({ id }: { id: string }) => (id === 'b' ? 'mine' : undefined),
        viewers: [text()],
        source,
      });
    preview('a');
    await waitFor(() => one('.soroe-content').textContent === 'a.txt: hello');
    expect(one('.soroe-content').classList.contains('is-filled')).toBe(true);
    source.mockClear();
    preview('b');
    await waitFor(() => one('.soroe-content').textContent === 'mine');
    preview('c');
    await waitFor(() =>
      one('.soroe-content').textContent.includes('There is no preview for this file.'),
    );
    expect(source).not.toHaveBeenCalled();
  });
});
