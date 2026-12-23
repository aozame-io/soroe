/** The viewer as it is drawn from src/: the row that searches the file. */
import { afterEach, describe, expect, test } from 'bun:test';

import { waitFor } from '../../../tests/dom';
import { all, clear, named, one } from '../../../tests/stage';
import { flush, scroller, show } from './drawn';
import { a4, fakeEngine } from './fakeEngine';

afterEach(clear);

const words = (page: number): string =>
  page % 2 === 0 ? `An apple on ${page}` : `None on ${page}`;
const engine = (): ReturnType<typeof fakeEngine>['engine'] => fakeEngine(a4(6), { words }).engine;
const field = (): HTMLInputElement => named('Text to find') as HTMLInputElement;
const status = (): string => one('[role="search"] [role="status"]').textContent;

async function type(text: string): Promise<void> {
  field().value = text;
  field().dispatchEvent(new Event('input', { bubbles: true }));
  // Typing pauses before the file is searched
  await waitFor(() => status() !== '' || text === '');
  await flush();
}

const press = (target: HTMLElement, key: string, more: KeyboardEventInit = {}): void => {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }),
  );
};

describe('the search of the viewer', () => {
  test('the button opens a row with a field that has the keyboard, and closes it again', async () => {
    await show({ engine: engine() });
    expect(all('[role="search"]')).toHaveLength(0);
    const button = named('Find in the file');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    button.click();
    await flush();
    expect(named('Find in the file').getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(field());
    named('Find in the file').click();
    await flush();
    expect(all('[role="search"]')).toHaveLength(0);
  });

  test('says how many places were found, and Enter and the buttons go through them', async () => {
    await show({ engine: engine() });
    named('Find in the file').click();
    await flush();
    await type('apple');
    expect(status()).toBe('1 of 3');
    press(field(), 'Enter');
    await flush();
    expect(status()).toBe('2 of 3');
    press(field(), 'Enter', { shiftKey: true });
    await flush();
    expect(status()).toBe('1 of 3');
    named('Next match').click();
    named('Next match').click();
    await flush();
    expect(status()).toBe('3 of 3');
    named('Previous match').click();
    await flush();
    expect(status()).toBe('2 of 3');
  });

  test('nothing found is said, and the buttons have nowhere to go', async () => {
    await show({ engine: engine() });
    named('Find in the file').click();
    await flush();
    await type('pear');
    expect(status()).toBe('Nothing found');
    expect((named('Next match') as HTMLButtonElement).disabled).toBe(true);
  });

  test('Escape closes the row, ends the search and gives the keyboard to the pages', async () => {
    await show({ engine: engine() });
    named('Find in the file').click();
    await flush();
    await type('apple');
    press(field(), 'Escape');
    await flush();
    expect(all('[role="search"]')).toHaveLength(0);
    expect(document.activeElement).toBe(scroller());
    named('Find in the file').click();
    await flush();
    expect(status()).toBe('');
  });

  test('Ctrl+F and ⌘F in the viewer open it; other keys and other places do not', async () => {
    await show({ engine: engine() });
    press(scroller(), 'f');
    press(scroller(), 'f', { ctrlKey: true, shiftKey: true });
    await flush();
    expect(all('[role="search"]')).toHaveLength(0);
    const event = new KeyboardEvent('keydown', {
      key: 'f',
      metaKey: true,
      bubbles: true,
      cancelable: true,
    });
    scroller().dispatchEvent(event);
    await flush();
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(field());
    // Once more, in the field: the browser's own search is not kept away
    const again = new KeyboardEvent('keydown', {
      key: 'f',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    field().dispatchEvent(again);
    expect(again.defaultPrevented).toBe(false);
  });

  test('search={false} takes the button and the shortcut away', async () => {
    await show({ engine: engine(), search: false });
    expect(all('[aria-label="Find in the file"]')).toHaveLength(0);
    press(scroller(), 'f', { ctrlKey: true });
    await flush();
    expect(all('[role="search"]')).toHaveLength(0);
  });

  test('the words are Japanese where the viewer says so', async () => {
    await show({ engine: engine(), locale: 'ja' });
    named('ファイル内を検索').click();
    await flush();
    const japanese = named('検索する文字') as HTMLInputElement;
    japanese.value = 'apple';
    japanese.dispatchEvent(new Event('input', { bubbles: true }));
    await waitFor(() => status() === '1 / 3 件');
    japanese.value = 'pear';
    japanese.dispatchEvent(new Event('input', { bubbles: true }));
    await waitFor(() => status() === '見つかりません');
  });
});
