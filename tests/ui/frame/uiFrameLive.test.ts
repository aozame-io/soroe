/** A frame over time: the link it is given, the heights the page inside says, and what the browser tells it. */
import { afterAll, afterEach, beforeAll, describe, expect, mock, spyOn, test } from 'bun:test';

import type { FrameProps } from '../../../packages/ui/jsx/index';
import { jsx } from '../../../vendor/preact';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, one } from '../../stage';
import { code, hello, kept, said, windowLike } from './frameEnds';

setupDom();
// happy-dom loads no page into an iframe, and says so on the console each time
beforeAll(() => {
  spyOn(console, 'error').mockImplementation(() => undefined);
});
afterAll(() => {
  mock.restore();
});
const ui = await import('../../../packages/ui/jsx/index');
const { connectParent, frameScript } = await import('../../../packages/ui/jsx/lib/frameChannel');

const real = {
  watcher: globalThis.IntersectionObserver,
  resizer: globalThis.ResizeObserver,
};
afterEach(() => {
  clear();
  globalThis.IntersectionObserver = real.watcher;
  globalThis.ResizeObserver = real.resizer;
});

const INSIDE = 'https://inside.example';
const frame = (): HTMLIFrameElement => one('iframe') as HTMLIFrameElement;
const box = (): HTMLElement => one('.soroe-frame');
const styleOf = (el: HTMLElement): string => el.getAttribute('style') ?? '';

/** A frame with a link of the component that draws it, as an app writes it. */
function Linked(props: FrameProps) {
  const link = ui.useFrameLink({ methods: { twice: (count: number) => count * 2 } });
  return jsx(ui.Frame, { ...props, link });
}

const show = (props: FrameProps): void => {
  draw(Linked, props);
};

/** Draws the frame, and says hello as the page inside it: the port is that page's end of the channel. */
async function linked(props: Partial<FrameProps> = {}): Promise<MessagePort> {
  show({ title: 'Inside', src: `${INSIDE}/page`, loading: 'eager', ...props });
  const inside = windowLike();
  Object.defineProperty(frame(), 'contentWindow', { value: inside.win });
  await waitFor(() => {
    if (inside.posted.length === 0) said(hello(), inside.win, INSIDE);
    return inside.posted.length === 1;
  });
  const [port] = inside.posted[0]?.ports ?? [];
  if (port === undefined) throw new Error('no channel');
  return port;
}

describe('a frame with a link', () => {
  test('a frame that waits for the link is shown when the page inside has said hello', async () => {
    show({ title: 'Inside', src: `${INSIDE}/page`, loading: 'eager', awaitLink: true });
    frame().dispatchEvent(new Event('load'));
    await waitFor(() => all('[role="status"]').length === 1);
    await linked({ awaitLink: true });
    await waitFor(() => all('[role="status"]').length === 0);
  });
  test('the page inside calls what the component offers', async () => {
    const port = await linked();
    const answer = new Promise<unknown>((resolve) => {
      port.addEventListener('message', (event) => resolve(event.data), { once: true });
    });
    port.start();
    port.postMessage({ id: 1, call: 'twice', args: [4] });
    expect(await answer).toEqual({ id: 1, ok: true, value: 8 });
  });
  test('a frame that fits takes the heights the page says; after a row of growths it waits a moment for the last', async () => {
    const port = await linked({ fit: true });
    port.postMessage({ height: 120 });
    await waitFor(() => styleOf(box()).includes('120px'));
    [200, 300, 400, 500, 600].forEach((height) => {
      port.postMessage({ height });
    });
    await flush(100);
    expect(styleOf(box())).not.toContain('600px');
    await waitFor(() => styleOf(box()).includes('600px'));
  });
});

describe('what the browser tells a frame', () => {
  test('the time of a frame far down the page counts from when it is near the screen', async () => {
    let near: ((entries: { isIntersecting: boolean }[]) => void) | undefined;
    globalThis.IntersectionObserver = class {
      constructor(seen: typeof near) {
        near = seen;
      }
      observe(): void {}
      disconnect(): void {}
    } as never;
    draw(ui.Frame, { title: 'Far', src: `${INSIDE}/page`, timeout: 20 });
    await waitFor(() => near !== undefined);
    near?.([{ isIntersecting: false }]);
    await flush(80);
    expect(all('button')).toEqual([]);
    near?.([{ isIntersecting: true }]);
    await waitFor(() => all('button').length === 1);
  });
  test('a page shown smaller follows the room its frame has', async () => {
    let resized: (() => void) | undefined;
    globalThis.ResizeObserver = class {
      constructor(seen: () => void) {
        resized = seen;
      }
      observe(): void {}
      disconnect(): void {}
    } as never;
    draw(ui.Frame, { title: 'Wide', html: '<p>Hi</p>', pageWidth: 1000 });
    await waitFor(() => resized !== undefined);
    Object.defineProperty(box(), 'clientWidth', { value: 500 });
    resized?.();
    await waitFor(() => styleOf(frame()).includes('scale(0.5)'));
  });
});

describe('the page inside', () => {
  test('what is not a call and not an answer is left alone', async () => {
    const around = windowLike();
    Object.defineProperty(globalThis, 'parent', { value: around.win, configurable: true });
    const inside = kept(connectParent({ origin: 'https://app.example', height: false }));
    const { session } = (around.posted[0]?.data ?? {}) as { session?: string };
    const channel = new MessageChannel();
    said({ 'soroe-frame': 'welcome', version: 1, session }, around.win, 'https://app.example', [
      channel.port2,
    ]);
    expect(await code(inside.ready)).toBe('no error');
    channel.port1.postMessage({ note: 'hi' });
    await flush(20);
    expect(await code(inside.ready)).toBe('no error');
    channel.port1.close();
  });
});

describe('a frame with something to put in', () => {
  const plain = (props: FrameProps): void => {
    draw(ui.Frame, props);
  };
  afterEach(() => {
    document.querySelectorAll('style[data-test]').forEach((style) => {
      style.remove();
    });
    delete document.documentElement.dataset['soroeTheme'];
  });
  test('HTML is written with the CSS and the scripts', async () => {
    const script = frameScript((name: string) => name, 'a');
    plain({ title: 'Mail', html: '<p>Hi</p>', css: 'p{color:red}', scripts: [script] });
    await flush(80);
    expect(frame().getAttribute('srcdoc')).toBe(
      `<p>Hi</p><style data-soroe-frame="css">p{color:red}</style><script>${script.code}</script>`,
    );
  });
  test('HTML gets the theme of where the frame is, again when light and dark change', async () => {
    const style = document.createElement('style');
    style.dataset['test'] = 'tokens';
    style.textContent = '.soroe-frame{--soroe-test-size: 4px}';
    document.head.append(style);
    plain({ title: 'Mail', html: '<p>Hi</p>', theme: true });
    await waitFor(() => (frame().getAttribute('srcdoc') ?? '').includes('--soroe-test-size:4px'));
    style.textContent = '.soroe-frame{--soroe-test-size: 8px}';
    document.documentElement.dataset['soroeTheme'] = 'dark';
    await waitFor(() => (frame().getAttribute('srcdoc') ?? '').includes('--soroe-test-size:8px'));
    delete document.documentElement.dataset['soroeTheme'];
    plain({ title: 'Mail', html: '<p>Hi</p>' });
    await waitFor(() => frame().getAttribute('srcdoc') === '<p>Hi</p>');
  });
  test('a page from an address gets it through the link, again for each page that comes', async () => {
    const wanted: unknown[] = [];
    const link = { attach: () => undefined, inject: (next: unknown) => wanted.push(next) };
    const props = {
      title: 'Page',
      src: 'https://inside.example/page',
      loading: 'eager',
      link,
    } as const;
    plain({ ...props, css: 'p{}' });
    await waitFor(() => wanted.length === 1);
    expect(wanted[0]).toEqual({ css: 'p{}', theme: undefined, scripts: undefined });
    expect(frame().hasAttribute('srcdoc')).toBe(false);
    frame().dispatchEvent(new Event('load'));
    await waitFor(() => wanted.length === 2);
    plain({ ...props, css: 'p{}' });
    await flush(80);
    expect(wanted).toHaveLength(2);
  });
});
