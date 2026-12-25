/** Comments in the Word viewer as it is drawn: the marks, a new one, and one whose words are gone. */
import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test';

import { flush } from '../../../tests/dom';
import { all, clear, draw, named, one } from '../../../tests/stage';
import { DOCUMENT } from '../../ui-catalog/stories/office/files';
import type { DocxPlace } from '../src/docxPlaces';
import type { DocxViewerProps } from '../src/docxViewer';
import { DocxViewer, settled } from './drawn';

const spies: { mockRestore: () => void }[] = [];
afterEach(() => {
  spies.splice(0).forEach((spy) => {
    spy.mockRestore();
  });
  document.getSelection()?.removeAllRanges();
  clear();
});

type Comments = NonNullable<DocxViewerProps['comments']>;
type Thread = Comments['threads'][number];

const thread = (id: string, place: DocxPlace, resolved = false): Thread => ({
  id,
  place,
  resolved,
  entries: [{ id: `${id}-1`, name: 'Ada', text: `About ${id}` }],
});
const WORDS = thread('words', { block: 2, quote: { text: 'three of five shops' } });

async function show(comments?: Comments): Promise<void> {
  draw(DocxViewer, {
    src: DOCUMENT,
    label: 'The report',
    ...(comments === undefined ? {} : { comments }),
  });
  await settled();
}
const click = async (target: Element, at: MouseEventInit = {}): Promise<void> => {
  target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...at }));
  await settled();
};
const pins = (): string[] =>
  all('.soroe-paper button').map((pin) => pin.getAttribute('aria-label') ?? '');
const card = (id: string): string => one(`[data-comment="${id}"]`).textContent;
const button = (text: string): HTMLElement => {
  const found = all('button').find((element) => element.textContent.trim() === text);
  if (found === undefined) throw new Error(`no button ${text}`);
  return found;
};
/** Writes in the field for a new comment, and sends it. */
async function write(text: string): Promise<void> {
  const field = one('textarea[aria-label="New comment"]');
  if (!(field instanceof HTMLTextAreaElement)) throw new Error('not a field');
  field.value = text;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  await flush();
  field.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true }),
  );
  await settled();
}
/** Gives words a line on the page, which happy-dom does not lay out. */
function laidOut(): void {
  spies.push(
    spyOn(Range.prototype, 'getClientRects').mockImplementation(
      () => [new DOMRect(100, 200, 80, 20)] as unknown as DOMRectList,
    ),
    spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, 0, 800, 600),
    ),
  );
}

describe('the marks', () => {
  test('without `comments` there is nothing about them', async () => {
    await show();
    expect(all('[title="Comments"]')).toHaveLength(0);
    expect(pins()).toEqual([]);
  });

  test('are buttons that say whose comment it is, and a press opens the list there', async () => {
    await show({ threads: [WORDS, thread('picture', { block: 7 })] });
    expect(pins().toSorted()).toEqual([
      'Comment by Ada: About picture',
      'Comment by Ada: About words',
    ]);
    await click(named('Comment by Ada: About words'));
    expect(card('words')).toContain('Paragraph 2');
    expect(one('[data-comment="words"]').contains(document.activeElement)).toBe(true);
  });

  test('two on one line stand one below the other', async () => {
    laidOut();
    await show({ threads: [WORDS, thread('more', WORDS.place)] });
    const tops = all('.soroe-paper button').map((pin) => pin.style.top);
    expect(new Set(tops).size).toBe(2);
  });

  test('a press on the words is one on their button, but not while text is selected', async () => {
    laidOut();
    await show({ threads: [WORDS] });
    await click(one('h1'), { clientX: 10, clientY: 10 });
    expect(all('[aria-pressed="true"]')).toHaveLength(0);
    await click(one('h1'), { clientX: 120, clientY: 210 });
    expect(named('Comment by Ada: About words').getAttribute('aria-pressed')).toBe('true');
  });

  test('a resolved one has none, and one whose words are gone says so in the list', async () => {
    const gone = thread('gone', { block: 14, quote: { text: '$40,000' } });
    await show({ threads: [thread('done', { block: 1 }, true), gone] });
    expect(pins()).toEqual([]);
    await click(one('[title="Comments"]'));
    expect(card('gone')).toContain('no longer in the file');
  });

  test('a table and a note have names of their own', async () => {
    await show({
      threads: [
        thread('table', { block: 9 }),
        thread('note', { block: 14, quote: { text: 'without the online shop' } }),
      ],
    });
    await click(one('[title="Comments"]'));
    expect(card('table')).toContain('Table');
    expect(card('note')).toContain('Note 1');
    await click(one('[data-comment="table"] button'));
    expect(named('Comment by Ada: About table').getAttribute('aria-pressed')).toBe('true');
  });
});

describe('a new comment', () => {
  test('goes on the paragraph that is pressed, and a link in it is not followed', async () => {
    const onAdd = mock<NonNullable<Comments['onAdd']>>();
    await show({ threads: [], onAdd });
    await click(one('[title="Comments"]'));
    await click(one('[data-new]'));
    const link = new MouseEvent('click', { bubbles: true, cancelable: true });
    one('a[target="_blank"]').dispatchEvent(link);
    expect(link.defaultPrevented).toBe(true);
    await settled();
    await write('Which numbers?');
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd.mock.calls[0]).toMatchObject([
      'Which numbers?',
      { block: 2, quote: { before: '\nShops in the first quarter\n' } },
    ]);
    expect(onAdd.mock.calls[0]?.[1].quote?.text).toStartWith('Sales went up in three of five');
  });

  test('without pointing it goes on the paragraph at the top', async () => {
    const onAdd = mock<NonNullable<Comments['onAdd']>>();
    laidOut();
    await show({ threads: [], onAdd });
    await click(one('[title="Comments"]'));
    await click(one('[data-new]'));
    await click(button('Comment on Paragraph 1'));
    await write('A better title?');
    expect(onAdd.mock.calls[0]?.[1]).toMatchObject({
      block: 1,
      quote: { text: 'Shops in the first quarter' },
    });
  });

  test('selected words get a button beside them', async () => {
    const onAdd = mock<NonNullable<Comments['onAdd']>>();
    laidOut();
    await show({ threads: [], onAdd });
    const title = one('h1').querySelector('span')?.firstChild ?? one('h1');
    document.getSelection()?.setBaseAndExtent(title, 0, title, 5);
    document.dispatchEvent(new Event('selectionchange'));
    await Bun.sleep(260);
    await settled();
    await click(button('Comment'));
    await write('All of them?');
    expect(onAdd.mock.calls[0]?.[1]).toMatchObject({ block: 1, quote: { text: 'Shops' } });
  });
});
