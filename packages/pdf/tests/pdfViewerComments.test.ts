/** The viewer as it is drawn from src/: comments on words, on places and on whole pages. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { waitFor } from '../../../tests/dom';
import { all, clear, named, one } from '../../../tests/stage';
import type { PdfPlace } from '../src/commentPlaces';
import type { PdfViewerProps } from '../src/pdfViewer';
import { flush, scroller, show } from './drawn';
import { a4, fakeEngine } from './fakeEngine';

afterEach(() => {
  document.getSelection()?.removeAllRanges();
  clear();
});

type Comments = NonNullable<PdfViewerProps['comments']>;
type Thread = Comments['threads'][number];

const thread = (id: string, place: PdfPlace, resolved = false): Thread => ({
  id,
  place,
  resolved,
  entries: [{ id: `${id}-1`, name: 'Ada', text: `About ${id}` }],
});
const words = (page: number): string => `Text of page ${page}, with a total of ${page * 100}.`;
const place = (page: number, now = page): PdfPlace => ({
  page,
  quote: { text: `${now * 100}`, before: `page ${now}, with a total of `, after: '.' },
});

async function open(comments: Comments, pages = 4): Promise<void> {
  await show({ engine: fakeEngine(a4(pages), { words }).engine, comments });
}
const click = async (target: HTMLElement): Promise<void> => {
  target.click();
  await flush();
};
const button = (text: string): HTMLElement => {
  const found = all('button').find((el) => el.textContent === text);
  if (found === undefined) throw new Error(`no button ${text}`);
  return found;
};
const pins = (page: number): string[] =>
  all(`[data-page="${page}"] [data-pin]`).map((pin) => pin.dataset['pin'] ?? '');
const card = (id: string): string => one(`[data-comment="${id}"]`).textContent;
const GONE = 'no longer in the file';

function select(page: number, text: string): void {
  const node = one(`[data-page="${page}"] span`).firstChild;
  if (node === null) throw new Error('no text');
  const start = node.textContent?.indexOf(text) ?? 0;
  const range = document.createRange();
  range.setStart(node, start);
  range.setEnd(node, start + text.length);
  document.getSelection()?.removeAllRanges();
  document.getSelection()?.addRange(range);
  document.dispatchEvent(new Event('selectionchange'));
}

describe('the marks', () => {
  test('stand on the pages that are painted, each a button with the name of its comment', async () => {
    await open({
      threads: [thread('one', place(1)), thread('spot', { page: 1, x: 0.5, y: 0.25 })],
    });
    expect(pins(1)).toEqual(['one', 'spot']);
    const spot = one('[data-pin="spot"]');
    expect(spot.getAttribute('aria-label')).toBe('Comment by Ada: About spot');
    expect(spot.style.getPropertyValue('--x')).toBe('50.000%');
    expect(spot.style.getPropertyValue('--y')).toBe('25.000%');
  });

  test('a press opens the list at the comment', async () => {
    await open({ threads: [thread('one', place(1))] });
    await click(one('[data-pin="one"]'));
    expect(document.activeElement).toBe(one('[data-comment="one"] button'));
    expect(one('[data-pin="one"]').getAttribute('aria-pressed')).toBe('true');
  });

  test('a resolved one has none until it is chosen', async () => {
    await open({ threads: [thread('one', place(1), true), thread('two', place(1))] });
    expect(pins(1)).toEqual(['two']);
    await click(named('1 open comment'));
    const resolved = all('section input[type="radio"]')[1];
    await click(resolved ?? scroller());
    await click(one('[data-comment="one"] button'));
    expect(pins(1)).toEqual(['one', 'two']);
  });

  test('without `comments` there is no button for them and no mark', async () => {
    await show();
    expect(all('[aria-label="Comments"]')).toHaveLength(0);
    expect(all('[data-pin]')).toHaveLength(0);
  });
});

describe('in a newer file', () => {
  test('a comment goes with its words to another page, and one whose words are gone says so', async () => {
    await open({
      threads: [
        thread('stays', place(2)),
        thread('moved', place(1, 3)),
        thread('gone', place(2, 9)),
      ],
    });
    await click(named('3 open comments'));
    await waitFor(() => card('gone').includes(GONE));
    expect(card('stays')).toContain('Page 2');
    expect(card('stays')).not.toContain(GONE);
    expect(card('moved')).toContain('Page 3');
    expect(card('moved')).not.toContain(GONE);
  });

  test('a page that the file does not have any more is gone too', async () => {
    await open({
      threads: [thread('point', { page: 9, x: 0, y: 0 }), thread('page', { page: 2 })],
    });
    await click(named('2 open comments'));
    expect(card('point')).toContain(GONE);
    expect(card('page')).not.toContain(GONE);
  });

  test('the places are looked for again when another file is opened', async () => {
    const threads = [thread('one', place(1))];
    await open({ threads });
    await click(named('1 open comment'));
    expect(card('one')).not.toContain(GONE);
    const { engine } = fakeEngine(a4(4), { words: () => 'Nothing of it' });
    await show({ src: 'files/newer.pdf', engine, comments: { threads } });
    await waitFor(() => card('one').includes(GONE));
    expect(pins(1)).toEqual([]);
  });
});

describe('a new comment', () => {
  test('selected words are its place, with the text around them', async () => {
    const onAdd = mock((_text: string, _place: PdfPlace) => undefined);
    await open({ threads: [], onAdd });
    await click(named('Comments'));
    select(1, 'total of 100');
    await click(named('Add a comment'));
    const field = named('New comment') as HTMLTextAreaElement;
    expect(document.activeElement).toBe(field);
    field.value = 'Which one?';
    field.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    await flush();
    expect(onAdd.mock.calls).toEqual([
      [
        'Which one?',
        {
          page: 1,
          quote: { text: 'total of 100', before: 'Text of page 1, with a ', after: '.' },
        },
      ],
    ]);
  });

  test('with nothing selected, the next press on a page is the place, also on a mark', async () => {
    const onAdd = mock((_text: string, _place: PdfPlace) => undefined);
    await open({ threads: [thread('one', { page: 1, x: 0.5, y: 0.5 })], onAdd });
    await click(named('1 open comment'));
    await click(named('Add a comment'));
    await click(one('[data-pin="one"]'));
    expect(one('[data-comment="one"] button').getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(named('New comment'));
    // The place that is being commented on is marked, and is no button
    expect(all('[data-page="1"] [aria-hidden="true"]').length).toBeGreaterThan(0);
    await click(button('Cancel'));
    expect(all('textarea')).toHaveLength(0);
  });

  test('the keyboard can take the page it is on', async () => {
    const onAdd = mock((_text: string, _place: PdfPlace) => undefined);
    await open({ threads: [], onAdd });
    await click(named('Comments'));
    await click(named('Add a comment'));
    await click(button('Comment on page 1'));
    const field = named('New comment') as HTMLTextAreaElement;
    field.value = 'All of it';
    field.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        metaKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    await flush();
    expect(onAdd.mock.calls).toEqual([['All of it', { page: 1 }]]);
  });
});
