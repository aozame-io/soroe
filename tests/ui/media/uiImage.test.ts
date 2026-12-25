/** A picture: its name, its room, what stands there when it does not load, and showing it large. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const SRC = 'hills.png';
const img = (): HTMLImageElement => one('img') as HTMLImageElement;
const box = (): HTMLElement => one('.soroe-image');
const fire = (type: 'load' | 'error'): boolean => img().dispatchEvent(new Event(type));
/** What the browser would say about the file when the component first looks. */
function arrived(complete: boolean, naturalWidth = 0, decode?: () => Promise<void>): void {
  Object.defineProperty(HTMLImageElement.prototype, 'complete', {
    get: () => complete,
    configurable: true,
  });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', {
    get: () => naturalWidth,
    configurable: true,
  });
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    value: decode,
    configurable: true,
  });
}

describe('a picture', () => {
  test('is an img with its name, loaded when it comes near, in a box at the place it is given', () => {
    arrived(true, 640);
    draw(ui.Image, { src: SRC, alt: 'Hills', className: 'mine' });
    expect([img().getAttribute('src'), img().alt, img().getAttribute('loading')]).toEqual([
      SRC,
      'Hills',
      'lazy',
    ]);
    expect(box().className).toBe('soroe-image mine');
    expect(all('figure, button, dialog')).toEqual([]);
  });
  test('the main picture of a page loads at once, and the sizes of the file reach the img', () => {
    arrived(true, 640);
    draw(ui.Image, {
      src: SRC,
      alt: '',
      eager: true,
      width: 640,
      height: 360,
      srcSet: 'a.png 2x',
      sizes: '50vw',
    });
    expect(
      ['alt', 'loading', 'width', 'height', 'srcset', 'sizes'].map((name) =>
        img().getAttribute(name),
      ),
    ).toEqual(['', 'eager', '640', '360', 'a.png 2x', '50vw']);
  });
  test('other formats stand before the img in a picture, also in the large one unless it has its own file', () => {
    arrived(true, 640);
    const sources = [
      { src: 'hills.avif', type: 'image/avif' },
      { src: 'wide.webp 2x', type: 'image/webp', media: '(min-width: 600px)' },
    ];
    const read = (root: string): (string | null)[][] =>
      all(`${root} > source`).map((el) =>
        ['srcset', 'type', 'media'].map((name) => el.getAttribute(name)),
      );
    draw(ui.Image, { src: SRC, alt: 'Hills', sources, zoom: true });
    const written = [
      ['hills.avif', 'image/avif', null],
      ['wide.webp 2x', 'image/webp', '(min-width: 600px)'],
    ];
    expect(read('button > picture')).toEqual(written);
    expect(read('dialog picture')).toEqual(written);
    expect(one('button > picture > img').getAttribute('src')).toBe(SRC);
    draw(ui.Image, { src: SRC, alt: 'Hills', sources, zoom: true, zoomSrc: 'large.png' });
    expect(all('dialog picture')).toEqual([]);
    draw(ui.Image, { src: SRC, alt: 'Hills', sources: [] });
    expect(all('picture')).toEqual([]);
  });
  test('a ratio keeps the room, and contain shows the whole picture in it', () => {
    arrived(true, 640);
    draw(ui.Image, { src: SRC, alt: 'Hills', ratio: 2 });
    expect([box().className, box().style.aspectRatio]).toEqual(['soroe-image has-ratio', '2 / 1']);
    draw(ui.Image, { src: SRC, alt: 'Hills', ratio: 2, fit: 'contain' as const });
    expect(box().className).toBe('soroe-image has-ratio is-contain');
  });
  test('a caption makes it a figure, which then has the place on the page', () => {
    arrived(true, 640);
    draw(ui.Image, { src: SRC, alt: 'Hills', caption: 'In May', className: 'mine' });
    expect(one('figure').className).toBe('soroe-figure mine');
    expect(one('figcaption').textContent).toBe('In May');
    expect([box().className, img().alt]).toEqual(['soroe-image', 'Hills']);
  });
});

describe('while a picture loads and when it does not', () => {
  test('a file that is not there yet is marked as loading until it arrives', async () => {
    arrived(false);
    const onLoad = mock();
    draw(ui.Image, { src: SRC, alt: 'Hills', onLoad });
    await flush(60);
    expect(box().className).toBe('soroe-image is-loading');
    fire('load');
    await flush(60);
    expect(box().className).toBe('soroe-image');
    expect(onLoad).toHaveBeenCalledTimes(1);
  });
  test('a file that is there is never marked', async () => {
    arrived(true, 640);
    draw(ui.Image, { src: SRC, alt: 'Hills' });
    await flush(60);
    expect(box().className).toBe('soroe-image');
  });
  test('when it fails, an icon and the alt stand in the box, and the app is told', async () => {
    arrived(false);
    const onError = mock();
    draw(ui.Image, { src: SRC, alt: 'Hills', ratio: 1, zoom: true, onError });
    await flush(60);
    fire('error');
    await flush(60);
    expect(box().className).toBe('soroe-image has-ratio');
    expect(one('.soroe-failed').textContent).toBe('Hills');
    expect(all('.soroe-failed svg').length).toBe(1);
    expect(all('img, button, dialog')).toEqual([]);
    expect(onError).toHaveBeenCalledTimes(1);
  });
  test('a picture without a name leaves only the icon, and a fallback replaces both', async () => {
    arrived(false);
    draw(ui.Image, { src: SRC, alt: '' });
    fire('error');
    await flush(60);
    expect([one('.soroe-failed').textContent, all('.soroe-failed svg').length]).toEqual(['', 1]);
    clear();
    draw(ui.Image, { src: SRC, alt: 'Hills', fallback: 'Gone' });
    fire('error');
    await flush(60);
    expect([one('.soroe-failed').textContent, all('.soroe-failed svg').length]).toEqual([
      'Gone',
      0,
    ]);
  });
  test('with onRetry a button tries the same file again and tells the app', async () => {
    arrived(false);
    const onRetry = mock();
    draw(ui.Image, { src: SRC, alt: 'Hills', onRetry });
    fire('error');
    await flush(60);
    expect(one('.soroe-failed button').textContent).toBe('Try again');
    one('.soroe-failed button').focus();
    one('.soroe-failed button').click();
    await flush(60);
    expect([img().getAttribute('src'), all('.soroe-failed').length]).toEqual([SRC, 0]);
    // The button is gone, and the focus is at the picture
    expect(document.activeElement?.contains(img())).toBe(true);
    expect(document.activeElement).not.toBe(document.body);
    expect(onRetry).toHaveBeenCalledTimes(1);
    fire('error');
    await flush(60);
    draw(ui.Image, { src: SRC, alt: 'Hills', onRetry, retryLabel: 'Again' });
    expect(one('.soroe-failed button').textContent).toBe('Again');
  });
  test('another file gets its own try', async () => {
    arrived(false);
    draw(ui.Image, { src: SRC, alt: 'Hills' });
    fire('error');
    await flush(60);
    expect(all('img')).toEqual([]);
    draw(ui.Image, { src: 'cup.png', alt: 'Cup' });
    await flush(60);
    expect([img().getAttribute('src'), box().className]).toEqual([
      'cup.png',
      'soroe-image is-loading',
    ]);
  });
  test('a file that failed before anyone listened is found by asking', async () => {
    arrived(true, 0, () => Promise.reject(new Error('broken')));
    draw(ui.Image, { src: SRC, alt: 'Hills' });
    await flush(60);
    expect(all('.soroe-failed').length).toBe(1);
  });
  test('a drawing without a size is 0 wide and still fine; a browser that cannot be asked is left alone', async () => {
    arrived(true, 0, () => Promise.resolve());
    draw(ui.Image, { src: SRC, alt: 'Hills' });
    await flush(60);
    expect(all('.soroe-failed').length).toBe(0);
    clear();
    arrived(true, 0);
    draw(ui.Image, { src: SRC, alt: 'Hills' });
    await flush(60);
    expect(all('.soroe-failed').length).toBe(0);
  });
});

describe('a picture that can be shown large', () => {
  const dialog = (): HTMLDialogElement => one('dialog') as HTMLDialogElement;
  test('is a button named with the picture and what a press does, which opens the dialog', () => {
    arrived(true, 640);
    draw(ui.Image, { src: SRC, alt: 'Hills', zoom: true });
    const button = one('button.soroe-zoom');
    expect([button.getAttribute('aria-label'), button.getAttribute('type')]).toEqual([
      'Hills, Enlarge',
      'button',
    ]);
    expect([button.getAttribute('command'), button.getAttribute('commandfor')]).toEqual([
      'show-modal',
      dialog().id,
    ]);
    // The button has the name: the picture in it is not said twice
    expect(one('button.soroe-zoom img').getAttribute('alt')).toBe('');
  });
  test('the dialog is named with the picture and holds it, with a button that closes it', () => {
    arrived(true, 640);
    draw(ui.Image, { src: SRC, alt: 'Hills', zoom: true, zoomSrc: 'large.png', caption: 'In May' });
    const large = one('dialog img');
    expect(dialog().getAttribute('aria-label')).toBe('Hills');
    expect(['src', 'alt', 'loading'].map((name) => large.getAttribute(name))).toEqual([
      'large.png',
      'Hills',
      'lazy',
    ]);
    expect(one('dialog figcaption').textContent).toBe('In May');
    const close = one('dialog button');
    expect([
      close.getAttribute('aria-label'),
      close.getAttribute('command'),
      close.getAttribute('commandfor'),
    ]).toEqual(['Close', 'close', dialog().id]);
  });
  test('without a larger file it shows the same one, and without a name both still have one', () => {
    arrived(true, 640);
    draw(ui.Image, { src: SRC, alt: '', zoom: true });
    expect(one('dialog img').getAttribute('src')).toBe(SRC);
    expect(all('dialog figcaption')).toEqual([]);
    expect([
      one('button.soroe-zoom').getAttribute('aria-label'),
      dialog().getAttribute('aria-label'),
    ]).toEqual(['Enlarge', 'Picture']);
  });
  test('the names of the two buttons can be given', () => {
    arrived(true, 640);
    draw(ui.Image, { src: SRC, alt: 'Hills', zoom: true, zoomLabel: 'Bigger', closeLabel: 'Back' });
    expect(one('button.soroe-zoom').getAttribute('aria-label')).toBe('Hills, Bigger');
    expect(one('dialog button').getAttribute('aria-label')).toBe('Back');
  });
  test('a press beside the picture closes it, a press on the picture does not', () => {
    arrived(true, 640);
    draw(ui.Image, { src: SRC, alt: 'Hills', zoom: true });
    const close = mock<() => void>(() => undefined);
    dialog().close = close;
    one('dialog img').click();
    expect(close).toHaveBeenCalledTimes(0);
    dialog().click();
    expect(close).toHaveBeenCalledTimes(1);
  });
});
