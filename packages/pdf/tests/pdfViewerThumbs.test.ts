/** The viewer as it is drawn from src/: the column of small pictures of the pages. */
import { afterEach, describe, expect, test } from 'bun:test';

import { waitFor } from '../../../tests/dom';
import { all, clear, named, one } from '../../../tests/stage';
import { field, flush, show } from './drawn';
import { a4, fakeEngine } from './fakeEngine';

afterEach(clear);

const column = (): HTMLElement => one('nav');
const thumbs = (): HTMLElement[] => all('nav button');
const thumb = (page: number): HTMLElement => one(`nav button[data-thumb="${page}"]`);
const painted = (): string[] =>
  thumbs()
    .filter((button) => button.querySelector('canvas') !== null)
    .map((button) => button.dataset['thumb'] ?? '');
const press = (target: HTMLElement, key: string, more: KeyboardEventInit = {}): boolean =>
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }),
  );
/** happy-dom lays nothing out: the column gets a height, and each button its place, 200 pixels apart. */
async function layOut(height: number): Promise<void> {
  // The column is made once the file is open, which under load is later than `show` waits
  await waitFor(() => thumbs().length > 0);
  Object.defineProperty(column(), 'clientHeight', { value: height, configurable: true });
  for (const [index, button] of thumbs().entries()) {
    Object.defineProperty(button, 'offsetTop', { value: index * 200, configurable: true });
    Object.defineProperty(button, 'offsetHeight', { value: 190, configurable: true });
  }
}
async function scrollTo(top: number): Promise<void> {
  column().scrollTop = top;
  column().dispatchEvent(new Event('scroll'));
  await flush();
}

describe('the small pictures of the pages', () => {
  test('the button shows a column with a button for every page, and hides it again', async () => {
    await show();
    expect(column().hidden).toBe(true);
    expect(thumbs()).toHaveLength(0);
    expect(named('Pages').getAttribute('aria-pressed')).toBe('false');
    named('Pages').click();
    await flush();
    expect(named('Pages').getAttribute('aria-pressed')).toBe('true');
    expect(column().hidden).toBe(false);
    expect(column().getAttribute('aria-label')).toBe('Pages');
    expect(thumbs().map((button) => button.getAttribute('aria-label'))).toEqual(
      Array.from({ length: 12 }, (_, index) => `Page ${index + 1}`),
    );
    expect(thumbs().map((button) => button.textContent)).toContain('12');
    named('Pages').click();
    await flush();
    expect(column().hidden).toBe(true);
    expect(thumbs()).toHaveLength(0);
  });

  test('`show` of these tests waits for the column and its pictures too, however late the file arrives', async () => {
    const late = fakeEngine(a4(4), { held: true });
    setTimeout(late.arrive, 300);
    await show({ engine: late.engine, thumbnails: 'open' });
    expect(thumbs()).toHaveLength(4);
    // Nothing is laid out here: the column is one pixel high, and two pictures wait below the first
    expect(painted()).toEqual(['1', '2', '3']);
  });

  test('a press goes to the page, and the page the reader is on is marked', async () => {
    await show({ thumbnails: 'open' });
    expect(thumb(1).getAttribute('aria-current')).toBe('page');
    thumb(7).click();
    await waitFor(() => field().value === '7');
    expect(thumb(7).getAttribute('aria-current')).toBe('page');
    expect(all('nav [aria-current]')).toHaveLength(1);
    // Tab stops once in the column, on that page
    expect(thumbs().filter((button) => button.tabIndex === 0)).toEqual([thumb(7)]);
  });

  test('only the pictures in the column and near it are painted, small, and far ones are given up', async () => {
    const fake = fakeEngine(a4(60));
    await show({ engine: fake.engine, thumbnails: 'open' }, 60);
    await layOut(400);
    await scrollTo(0);
    // Two fit, and two more wait below
    expect(painted()).toEqual(['1', '2', '3', '4']);
    const small = fake.scales.filter(([, scale]) => scale < 0.5);
    expect(small.map(([page]) => page)).toEqual([1, 2, 3, 4]);
    // 120 pixels wide, whatever the page measures
    expect(small.every(([, scale]) => Math.abs(scale - 120 / 794) < 0.001)).toBe(true);
    expect((one('nav canvas') as HTMLCanvasElement).width).toBe(120);
    await scrollTo(40 * 200);
    expect(painted()).toEqual(['39', '40', '41', '42', '43', '44']);
    expect(thumb(1).querySelector('canvas')).toBeNull();
  });

  test('the arrow keys, Page Down, Home and End go through the buttons, and bring them into the column', async () => {
    await show({ thumbnails: 'open' }, 30);
    await layOut(400);
    thumb(1).focus();
    expect(press(thumb(1), 'ArrowDown')).toBe(false);
    expect(document.activeElement).toBe(thumb(2));
    press(thumb(2), 'ArrowUp');
    press(thumb(1), 'ArrowUp');
    expect(document.activeElement).toBe(thumb(1));
    // Two buttons fit in the column
    press(thumb(1), 'PageDown');
    expect(document.activeElement).toBe(thumb(3));
    // 190 + 400 from the top of the third fits only when the column has moved
    expect(column().scrollTop).toBe(2 * 200 + 190 - 400 + 8);
    press(thumb(3), 'PageUp');
    expect(document.activeElement).toBe(thumb(1));
    expect(column().scrollTop).toBe(0);
    press(thumb(1), 'End');
    expect(document.activeElement).toBe(thumb(30));
    press(thumb(30), 'Home');
    expect(document.activeElement).toBe(thumb(1));
    // Other keys, and keys with Ctrl, are left to the browser
    expect(press(thumb(1), 'a')).toBe(true);
    expect(press(thumb(1), 'End', { ctrlKey: true })).toBe(true);
    expect(document.activeElement).toBe(thumb(1));
    // The page changes only on a press
    expect(field().value).toBe('1');
  });

  test('the keyboard stays in the column when a press there changes the page', async () => {
    await show({ thumbnails: 'open' });
    thumb(4).focus();
    thumb(4).click();
    await waitFor(() => field().value === '4');
    await flush();
    expect(document.activeElement).toBe(thumb(4));
  });

  test('a page that cannot be painted keeps its empty sheet and its number', async () => {
    const fake = fakeEngine(a4(3), { broken: [2] });
    await show({ engine: fake.engine, thumbnails: 'open' }, 3);
    expect(painted()).toEqual(['1', '3']);
    expect(thumb(2).textContent).toBe('2');
  });

  test('another file gets its own pictures, and `thumbnails={false}` takes the button away', async () => {
    await show({ engine: fakeEngine(a4(4)).engine, thumbnails: 'open' });
    expect(thumbs()).toHaveLength(4);
    await show({ src: 'files/other.pdf', engine: fakeEngine(a4(2)).engine, thumbnails: 'open' });
    await waitFor(() => thumbs().length === 2);
    await show({ src: 'files/other.pdf', thumbnails: false });
    expect(thumbs()).toHaveLength(0);
    expect(all('button').map((button) => button.getAttribute('aria-label'))).not.toContain('Pages');
  });

  test('the names of the pages follow the language', async () => {
    await show({ thumbnails: 'open', locale: 'ja' }, 2);
    expect(column().getAttribute('aria-label')).toBe('ページの一覧');
    expect(thumb(2).getAttribute('aria-label')).toBe('2 ページ');
  });
});
