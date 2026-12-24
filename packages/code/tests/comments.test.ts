/** Comments on lines of code: where they stand, also in a newer file, and how one is begun. */
import { afterEach, describe, expect, spyOn, test } from 'bun:test';

import { waitFor } from '../../../tests/dom';
import { all, draw, named, one } from '../../../tests/stage';
import {
  active,
  button,
  card,
  code,
  has,
  leave,
  note,
  pins,
  press,
  select,
  send,
} from './noteStage';

afterEach(leave);

const { CodeViewer } = await import('../src/index');
const TEXT = 'first line\nsecond line\n\nfourth line\nfifth line';

describe('in code', () => {
  test('without comments there is nothing about them', async () => {
    draw(CodeViewer, { text: TEXT });
    expect(all('[data-at], section')).toEqual([]);
  });

  test('stand at their lines, and a press opens the list there', async () => {
    await code({
      text: TEXT,
      comments: { threads: [note('a', { line: 2 }), note('b', { line: 5 }, true)] },
    });
    // The resolved one has left the file
    expect(pins()).toEqual(['2']);
    named('Comment by Ada: About a').click();
    await waitFor(() => active().includes('2'));
    expect(card('a')).toContain('Line 2');
  });

  test('follow their words in a newer file, and say when these are gone', async () => {
    const quote = { text: 'fourth line\nfifth line', before: 'second line\n\n' };
    await code({
      text: `new\nnew too\n${TEXT}`,
      comments: {
        threads: [
          note('moved', { line: 4, quote }),
          note('gone', { line: 1, quote: { text: 'a line that nobody wrote' } }),
        ],
      },
    });
    expect(pins()).toEqual(['6']);
    expect(card('moved')).toContain('Lines 6–7');
    expect(card('gone')).toContain('no longer in the file');
  });

  test('a line far down is drawn when it has a comment', async () => {
    const text = Array.from({ length: 1000 }, (_, at) => `line ${at + 1}`).join('\n');
    await code({ text, startLine: 11, comments: { threads: [note('far', { line: 700 })] } });
    expect(pins()).toEqual(['700']);
    expect(one('[data-at="700"]').textContent).toBe('line 690\n');
  });

  test('are written on the line that is pressed', async () => {
    const told: unknown[] = [];
    await code({
      text: TEXT,
      comments: { threads: [], onAdd: (text, place) => told.push([text, place]) },
    });
    named('Comments').click();
    await waitFor(() => all('[data-new]').length > 0);
    one('[data-new]').click();
    await waitFor(() => has('Comment on: Line 1'));
    one('[data-at="4"]').click();
    await send('Why?');
    await waitFor(() => told.length > 0);
    expect(told).toEqual([
      [
        'Why?',
        {
          line: 4,
          quote: {
            text: 'fourth line',
            before: 'first line\nsecond line\n\n',
            after: '\nfifth line',
          },
        },
      ],
    ]);
  });

  test('are written with the keyboard: the arrow keys choose the line', async () => {
    const lines: number[] = [];
    await code({
      text: TEXT,
      startLine: 9,
      comments: { threads: [], onAdd: (_, { line }) => lines.push(line) },
    });
    named('Comments').click();
    await waitFor(() => all('[data-new]').length > 0);
    one('[data-new]').click();
    await waitFor(() => has('Comment on: Line 9'));
    // Not above the first line
    press('ArrowUp');
    press('ArrowDown');
    await waitFor(() => has('Comment on: Line 10'));
    expect(active()).toEqual(['10']);
    expect(all('[role="status"]').some((el) => el.textContent === 'Line 10: second line')).toBe(
      true,
    );
    button('Comment on: Line 10').click();
    await send('Here');
    await waitFor(() => lines.length > 0);
    expect(lines).toEqual([10]);
  });

  test('take all the lines that are selected', async () => {
    await code({ text: TEXT, comments: { threads: [], onAdd: () => undefined } });
    named('Comments').click();
    await waitFor(() => all('[data-new]').length > 0);
    select('1', '4');
    one('[data-new]').click();
    await waitFor(() => all('textarea').length > 0);
    expect(active()).toEqual(['1', '2', '3', '4']);
    expect(one('section').textContent).toContain('Lines 1–4');
    // Up to the start of a line is not that line
    select('1', '4', 0);
    one('[data-new]').click();
    await waitFor(() => active().length === 2);
    expect(one('section').textContent).toContain('Lines 1–2');
  });

  test('are offered beside what is selected, and not above or below what is in sight', async () => {
    const rects = spyOn(Range.prototype, 'getClientRects');
    const at = (top: number): void => {
      const list = [new DOMRect(40, top, 100, 20)];
      rects.mockReturnValue(Object.assign(list, { item: (index: number) => list[index] ?? null }));
    };
    try {
      await code({ text: TEXT, comments: { threads: [], onAdd: () => undefined } });
      one('pre').getBoundingClientRect = () => new DOMRect(0, 0, 400, 300);
      at(500);
      select('2', '2');
      document.dispatchEvent(new Event('selectionchange'));
      await Bun.sleep(250);
      expect(has('Comment')).toBe(false);
      at(280);
      document.dispatchEvent(new Event('selectionchange'));
      await waitFor(() => has('Comment'));
      // No room below the selection: above it
      expect(button('Comment').style.top).toBe('236px');
      button('Comment').click();
      await waitFor(() => active().includes('2'));
    } finally {
      rects.mockRestore();
    }
  });
});
