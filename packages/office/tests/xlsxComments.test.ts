/** Comments in the Excel viewer: which cell they are on in a newer file, their marks, and a new one. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { all, clear, draw, named, one } from '../../../tests/stage';
import { WORKBOOK } from '../../ui-catalog/stories/office/files';
import { sampleXlsx } from '../../ui-catalog/stories/office/samples';
import { openWorkbook } from '../src/workbook';
import {
  firstOf,
  locateCells,
  placeOfCell,
  type CellSpot,
  type Sheet,
  type XlsxPlace,
} from '../src/xlsxPlaces';
import type { XlsxViewerProps } from '../src/xlsxViewer';
import { settled, XlsxViewer } from './drawn';

afterEach(clear);

type Comments = NonNullable<XlsxViewerProps['comments']>;
type Thread = Comments['threads'][number];

const row = (cells: readonly (string | number)[], at: number): string =>
  `<row r="${at + 1}">${cells
    .map((value) =>
      typeof value === 'number'
        ? `<c><v>${value}</v></c>`
        : `<c t="inlineStr"><is><t>${value}</t></is></c>`,
    )
    .join('')}</row>`;
async function sheetOf(
  rows: readonly (readonly (string | number)[])[],
  after = '',
): Promise<Sheet> {
  const xml = `<sheetData>${rows.map(row).join('')}</sheetData>${after}`;
  const book = await openWorkbook(sampleXlsx({ sheets: [{ name: 'One', xml }] }));
  return { book, data: await book.sheet(0) };
}
const { signal } = new AbortController();
async function find(sheet: Sheet, place: XlsxPlace): Promise<CellSpot | undefined> {
  const located = await locateCells(sheet, [{ id: 'one', place }], signal);
  return located.get('one');
}

describe('in a newer file', () => {
  const ROWS = [
    ['Shop', 'Returns', 'Lost'],
    ['Harbor by the sea', 0, 0],
    ['Station and market', 0, 0],
  ];

  test('a comment on a zero goes with its row, and not to the zero of another', async () => {
    const place = placeOfCell(await sheetOf(ROWS), 'One', { row: 2, column: 1 });
    expect(place).toMatchObject({ sheet: 'One', cell: 'B3', quote: { text: '0' } });
    const newer = await sheetOf([['A title'], ['Airport in the hills', 0, 0], ...ROWS]);
    expect(await find(newer, place)).toEqual({ row: 4, column: 1 });
  });

  test('a value that was changed is lost, and so is an empty cell past the end', async () => {
    const place = placeOfCell(await sheetOf(ROWS), 'One', { row: 1, column: 0 });
    const newer = await sheetOf([['Shop'], ['Harbour', 0, 0]]);
    expect(await find(newer, place)).toBe('lost');
    expect(await find(newer, { sheet: 'One', cell: 'Z99' })).toBe('lost');
    expect(await find(newer, { sheet: 'One', cell: 'no cell' })).toBe('lost');
    expect(await find(newer, { sheet: 'One', cell: 'B1' })).toEqual({ row: 0, column: 1 });
  });

  test('cells that are one are told by the first of them', async () => {
    const sheet = await sheetOf(ROWS, '<mergeCells><mergeCell ref="A2:B3"/></mergeCells>');
    expect(firstOf(sheet, { row: 2, column: 1 })).toEqual({ row: 1, column: 0 });
    expect(firstOf(sheet, { row: 2, column: 2 })).toEqual({ row: 2, column: 2 });
  });
});

const thread = (id: string, place: XlsxPlace, resolved = false): Thread => ({
  id,
  place,
  resolved,
  entries: [{ id: `${id}-1`, name: 'Ada', text: `About ${id}` }],
});
async function show(comments: Comments, props: Partial<XlsxViewerProps> = {}): Promise<void> {
  draw(XlsxViewer, { src: WORKBOOK, label: 'Shops', comments, ...props });
  await settled();
}
const click = async (target: HTMLElement): Promise<void> => {
  target.click();
  await settled();
};
const card = (id: string): string => one(`[data-comment="${id}"]`).textContent;
const pins = (): (string | null)[] =>
  all('[role="grid"] button').map((pin) => pin.getAttribute('aria-label'));

describe('the viewer', () => {
  test('marks a cell once, also where cells are one, and says which cell it is', async () => {
    await show({
      threads: [
        thread('inside', { sheet: 'Sales', cell: 'C1' }),
        thread('again', { sheet: 'Sales', cell: 'A1' }),
        thread('done', { sheet: 'Sales', cell: 'A3' }, true),
        thread('staff', { sheet: 'Staff', cell: 'A2' }),
      ],
    });
    expect(pins()).toEqual(['Comment by Ada: About inside']);
    await click(named('Comment by Ada: About inside'));
    expect(card('again')).toContain('Sales!A1');
    expect(card('staff')).toContain('Staff!A2');
  });

  test('a comment on another sheet opens that sheet, and what was found before stays known', async () => {
    const onSheetChange = mock<(sheet: string) => void>();
    await show(
      {
        threads: [
          thread('gone', { sheet: 'Sales', cell: 'C4', quote: { text: '$1' } }),
          thread('nowhere', { sheet: 'Winter', cell: 'A1' }),
          thread('staff', { sheet: 'Staff', cell: 'A2' }),
        ],
      },
      { onSheetChange },
    );
    await click(one('[title="Comments"]'));
    expect(card('nowhere')).toContain('no longer in the file');
    await click(one('[data-comment="staff"] button'));
    expect(onSheetChange).toHaveBeenCalledWith('Staff');
    expect(pins()).toEqual(['Comment by Ada: About staff']);
    expect(all('button').some((button) => button.textContent === 'Copy')).toBe(true);
    expect(card('gone')).toContain('no longer in the file');
    await click(one('[data-comment="nowhere"] button'));
    expect(onSheetChange).toHaveBeenCalledTimes(1);
  });

  test('with `threads` alone the comments can only be read', async () => {
    await show({ threads: [] });
    await click(all('[role="gridcell"]')[0] ?? one('[role="grid"]'));
    expect(all('button').some((button) => button.textContent.startsWith('Comment on'))).toBe(false);
  });

  test('without comments there is nothing about them', async () => {
    draw(XlsxViewer, { src: WORKBOOK, label: 'Shops' });
    await settled();
    expect(all('[title="Comments"]')).toHaveLength(0);
  });

  test('the plus asks for a cell, and the next press is it', async () => {
    const onAdd = mock<NonNullable<Comments['onAdd']>>();
    await show({ threads: [], onAdd });
    await click(one('[title="Comments"]'));
    await click(one('[data-new]'));
    expect(document.body.textContent).toContain('Press the cell to comment on.');
    const cell = all('[role="gridcell"]').find(({ textContent }) => textContent === '$96,250');
    await click(cell ?? one('[role="grid"]'));
    expect(document.body.textContent).not.toContain('Press the cell to comment on.');
    const field = one('textarea[aria-label="New comment"]');
    if (!(field instanceof HTMLTextAreaElement)) throw new Error('not a field');
    field.value = 'Is this right?';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await settled();
    field.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    await settled();
    expect(onAdd.mock.calls[0]).toMatchObject([
      'Is this right?',
      { sheet: 'Sales', cell: 'C4', quote: { text: '$96,250' } },
    ]);
  });
});
