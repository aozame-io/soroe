/** A picture in a format the browser cannot show, with a decoder from the app. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const img = (): HTMLImageElement => one('img') as HTMLImageElement;
const fire = (type: 'load' | 'error'): boolean => img().dispatchEvent(new Event(type));
const settle = async (): Promise<void> => flush(120);

describe('a picture with a decoder', () => {
  test('is not decoded while the browser shows the file itself', async () => {
    const decode = mock(async () => 'made.png');
    draw(ui.Image, { src: 'hills.png', alt: 'Hills', decode });
    fire('load');
    await settle();
    expect(decode).not.toHaveBeenCalled();
    expect(img().getAttribute('src')).toBe('hills.png');
  });
  test('after the browser failed, shows what the decoder made, and is not a failure', async () => {
    const onError = mock(() => {});
    const work = Promise.withResolvers<string>();
    const decode = mock(async () => work.promise);
    draw(ui.Image, {
      src: 'hills.heic',
      alt: 'Hills',
      srcSet: 'hills.heic 2x',
      sources: [{ src: 'hills.jxl', type: 'image/jxl' }],
      decode,
      onError,
    });
    fire('error');
    await settle();
    expect(one('.soroe-image').className).toContain('is-loading');
    expect(all('.soroe-failed')).toEqual([]);
    work.resolve('made.png');
    await settle();
    expect(decode.mock.calls).toEqual([['hills.heic']] as never);
    expect([img().getAttribute('src'), img().getAttribute('srcset')]).toEqual(['made.png', null]);
    expect(all('source, .soroe-failed')).toEqual([]);
    fire('load');
    await settle();
    expect(one('.soroe-image').className).toBe('soroe-image');
    expect(onError).not.toHaveBeenCalled();
  });
  test('bytes from the decoder are shown from an address of the page, let go with the picture', async () => {
    const made = mock(() => 'blob:made');
    const gone = mock(() => {});
    Object.assign(URL, { createObjectURL: made, revokeObjectURL: gone });
    const bytes = new Blob(['png'], { type: 'image/png' });
    draw(ui.Image, { src: 'scan.tiff', alt: 'A scan', decode: async () => bytes });
    fire('error');
    await settle();
    expect(made.mock.calls).toEqual([[bytes]] as never);
    expect(img().getAttribute('src')).toBe('blob:made');
    clear();
    await settle();
    expect(gone.mock.calls).toEqual([['blob:made']] as never);
  });
  test('a decoder that gives up, or whose file fails too, leaves the failure, told once', async () => {
    const onError = mock(() => {});
    const onRetry = mock(() => {});
    let works = false;
    const decode = mock(async () => {
      if (!works) throw new Error('not a picture');
      return 'made.png';
    });
    draw(ui.Image, { src: 'hills.heic', alt: 'Hills', decode, onError, onRetry });
    fire('error');
    await settle();
    expect(one('.soroe-failed').textContent).toBe('HillsTry again');
    expect(onError).toHaveBeenCalledTimes(1);
    works = true;
    one('.soroe-failed button').click();
    await settle();
    fire('error');
    await settle();
    expect(decode).toHaveBeenCalledTimes(2);
    expect(img().getAttribute('src')).toBe('made.png');
    fire('error');
    await settle();
    expect(all('.soroe-failed')).toHaveLength(1);
    expect(onError).toHaveBeenCalledTimes(2);
  });
});
