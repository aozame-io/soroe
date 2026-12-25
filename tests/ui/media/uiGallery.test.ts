/** Pictures in a grid, and the row of large ones that a press opens. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';
import { laidOut, scrolled, setupRows } from './rows';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

setupRows();
afterEach(clear);

const count = (): string => one('.soroe-count').textContent;

describe('a gallery', () => {
  const PICTURES = [
    { src: 'a.png', alt: 'Hills', caption: 'In May', thumb: 'a-small.png' },
    { src: 'b.png', alt: 'Sails', sources: [{ src: 'b.avif', type: 'image/avif' }] },
    { src: 'c.png', alt: 'Houses' },
  ];
  const dialog = (): HTMLDialogElement => one('dialog') as HTMLDialogElement;
  const key = (name: string): boolean =>
    dialog().dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }),
    );
  async function opened(at: number): Promise<void> {
    draw(ui.Gallery, { label: 'Trip', pictures: PICTURES });
    await flush(60);
    laidOut('.soroe-pages');
    all('.soroe-thumb')[at]?.click();
    await waitFor(() => count() === `${String(at + 1)} of 3`);
  }
  test('is a named list of buttons, each named with its picture, showing the small file', () => {
    draw(ui.Gallery, {
      label: 'Trip',
      pictures: PICTURES,
      column: 'l' as const,
      ratio: 2,
      className: 'mine',
    });
    expect([
      one('.soroe-gallery').className,
      one('ul').className,
      one('ul').getAttribute('aria-label'),
    ]).toEqual(['soroe-gallery mine', 'soroe-grid is-l', 'Trip']);
    expect(
      all('.soroe-thumb').map((b) => [b.getAttribute('aria-label'), b.getAttribute('type')]),
    ).toEqual([
      ['Hills, Enlarge', 'button'],
      ['Sails, Enlarge', 'button'],
      ['Houses, Enlarge', 'button'],
    ]);
    expect(
      all('.soroe-thumb img').map((img) => [img.getAttribute('src'), img.getAttribute('alt')]),
    ).toEqual([
      ['a-small.png', ''],
      ['b.png', ''],
      ['c.png', ''],
    ]);
    expect(one('.soroe-thumb').style.aspectRatio).toBe('2 / 1');
    expect(dialog().hasAttribute('open')).toBe(false);
  });
  test('a small file that does not load leaves its name in the grid', async () => {
    draw(ui.Gallery, { label: 'Trip', pictures: PICTURES });
    one('.soroe-thumb img').dispatchEvent(new Event('error'));
    await flush(60);
    expect(all('.soroe-thumb img').length).toBe(2);
    expect(one('.soroe-thumb .soroe-failed').textContent).toBe('Hills');
  });
  test('a press opens the dialog at that picture, with every picture, its name, formats and caption', async () => {
    await opened(1);
    expect([dialog().hasAttribute('open'), dialog().getAttribute('aria-label')]).toEqual([
      true,
      'Trip',
    ]);
    expect(
      all('.soroe-page').map((page) => [
        page.getAttribute('aria-label'),
        page.querySelector('img')?.getAttribute('alt'),
      ]),
    ).toEqual([
      ['1 of 3', 'Hills'],
      ['2 of 3', 'Sails'],
      ['3 of 3', 'Houses'],
    ]);
    expect(
      all('.soroe-page img').map((img) => [img.getAttribute('src'), img.getAttribute('loading')]),
    ).toEqual([
      ['a.png', 'lazy'],
      ['b.png', 'lazy'],
      ['c.png', 'lazy'],
    ]);
    expect(
      all('.soroe-page source').map((el) => [el.getAttribute('srcset'), el.getAttribute('type')]),
    ).toEqual([['b.avif', 'image/avif']]);
    expect(all('.soroe-caption').map((el) => el.textContent)).toEqual(['In May']);
    expect(one('.soroe-count').getAttribute('aria-live')).toBe('polite');
  });
  test('the buttons and the arrow keys turn to the others, and stop at the ends', async () => {
    await opened(0);
    expect(named('Previous').getAttribute('aria-disabled')).toBe('true');
    named('Next').click();
    await waitFor(() => count() === '2 of 3');
    expect(key('ArrowRight')).toBe(false);
    await waitFor(() => count() === '3 of 3');
    expect(named('Next').getAttribute('aria-disabled')).toBe('true');
    key('ArrowLeft');
    key('ArrowLeft');
    await waitFor(() => count() === '1 of 3');
    named('Next').click();
    named('Previous').click();
    await flush(200);
    expect(count()).toBe('1 of 3');
    // Other keys are left to the browser
    expect(key('a')).toBe(true);
  });
  test('where text runs from the right, the arrow keys are the other way round', async () => {
    await opened(0);
    dialog().style.direction = 'rtl';
    one('.soroe-pages').style.direction = 'rtl';
    key('ArrowLeft');
    await flush(200);
    // The row in this test is laid out from the left, so only the way is checked
    expect(scrolled.get(one('.soroe-pages'))).not.toBe(0);
  });
  test('the button and a press beside the picture close it; a press on the picture does not', async () => {
    await opened(0);
    one('.soroe-page img').click();
    expect(dialog().hasAttribute('open')).toBe(true);
    one('.soroe-page').click();
    expect(dialog().hasAttribute('open')).toBe(false);
    all('.soroe-thumb')[0]?.click();
    expect(dialog().hasAttribute('open')).toBe(true);
    named('Close').click();
    expect(dialog().hasAttribute('open')).toBe(false);
  });
  test('one picture has no buttons to turn', () => {
    draw(ui.Gallery, { label: 'Trip', pictures: PICTURES.slice(0, 1) });
    expect(all('.soroe-arrow')).toEqual([]);
  });
});
