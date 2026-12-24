/** The Excel viewer as it is drawn: the sheets, their cells and links, and what it says when there is none. */
import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test';

import { all, clear, draw, named, one } from '../../../tests/stage';
import { DOCUMENT, longWorkbook, WORKBOOK } from '../../ui-catalog/stories/office/files';
import { sampleXlsx } from '../../ui-catalog/stories/office/samples';
import type { OfficeError } from '../src/errors';
import type { XlsxViewerProps } from '../src/xlsxViewer';
import { docxFiles, settled, xlsxFiles, XlsxViewer } from './drawn';

afterEach(clear);

async function show(props: Partial<XlsxViewerProps> = {}): Promise<void> {
  draw(XlsxViewer, { src: WORKBOOK, label: 'The shops', ...props });
  await settled();
}
const texts = (selector: string): string[] => all(selector).map((element) => element.textContent);
const cell = (row: number, column: number): HTMLElement =>
  one(`[role="gridcell"][data-row="${row}"][data-column="${column}"]`);
const tab = (name: string): HTMLElement => {
  const found = all('[role="tab"]').find(({ textContent }) => textContent === name);
  if (found === undefined) throw new Error(`no sheet ${name}`);
  return found;
};

describe('a workbook', () => {
  test('opens at its first sheet, with the values as Excel writes them', async () => {
    const onLoad = mock<(file: { sheets: string[] }) => void>();
    await show({ onLoad });
    expect(onLoad.mock.calls).toEqual([[{ sheets: ['Sales', 'Staff'] }]]);
    expect(one('section').getAttribute('aria-label')).toBe('The shops');
    expect(one('[role="grid"]').getAttribute('aria-label')).toBe('Sales');
    expect(texts('[role="columnheader"]')).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect([0, 1, 2, 3].map((column) => cell(2, column).textContent)).toEqual([
      'Harbor',
      'Jan 5, 2026',
      '$128,400',
      '12.40%',
    ]);
    // Red comes from the format of the number, not from the cell
    expect(cell(6, 2).textContent).toBe('-$4,200');
    expect(cell(6, 2).style.color).not.toBe('');
    expect(cell(7, 0).getAttribute('aria-colspan')).toBe('2');
  });

  test('a cell with a link opens it in another tab', async () => {
    await show();
    const link = one('a');
    expect(link.textContent).toBe('How we count');
    expect(link.getAttribute('href')).toBe('https://example.com/');
    expect([link.getAttribute('target'), link.getAttribute('rel')]).toEqual([
      '_blank',
      'noopener noreferrer',
    ]);
  });

  test('a tab goes to its sheet and tells the app', async () => {
    const onSheetChange = mock<(sheet: string) => void>();
    await show({ onSheetChange });
    tab('Staff').click();
    await settled();
    expect(onSheetChange.mock.calls).toEqual([['Staff']]);
    expect(one('[role="grid"]').getAttribute('aria-label')).toBe('Staff');
    expect(cell(1, 0).textContent).toBe('Aiko');
    expect(tab('Staff').getAttribute('aria-selected')).toBe('true');
  });

  test('goes to the sheet the app names, and stays where it is for a name it does not have', async () => {
    const onSheetChange = mock<(sheet: string) => void>();
    await show({ sheet: 'Staff', onSheetChange });
    expect(cell(1, 0).textContent).toBe('Aiko');
    await show({ sheet: 'Sales', onSheetChange });
    expect(cell(2, 0).textContent).toBe('Harbor');
    await show({ sheet: 'Gone', onSheetChange });
    expect(cell(2, 0).textContent).toBe('Harbor');
    expect(onSheetChange).not.toHaveBeenCalled();
  });

  test('another file takes the place of the first', async () => {
    await show();
    await show({ src: longWorkbook() });
    expect(texts('[role="tab"]')).toEqual(['Orders']);
    expect(cell(1, 0).textContent).toBe('No. 1');
    expect(all('[role="row"]').length).toBeLessThan(100);
  });

  test('an empty sheet, and one with a chart, say so', async () => {
    await show({
      src: sampleXlsx({
        sheets: [
          { name: 'Nothing', xml: '<sheetData/>' },
          {
            name: 'Chart',
            xml: '<sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData><drawing r:id="x"/>',
          },
        ],
      }),
    });
    expect(texts('.soroe-hint')).toEqual(['This sheet is empty.']);
    tab('Chart').click();
    await settled();
    expect(texts('.soroe-hint')).toEqual(['Pictures and charts of this sheet are not shown here.']);
  });
});

describe('without a workbook', () => {
  test('a file that is missing can be tried again', async () => {
    const onError = mock<(error: OfficeError) => void>();
    const fetching = spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('', { status: 404 }),
    );
    await show({ src: 'files/shops.xlsx', onError });
    expect(one('[role="status"]').textContent).toBe('The file was not found.');
    expect(onError.mock.calls.map(([{ kind }]) => kind)).toEqual(['missing']);
    fetching.mockResolvedValue(new Response(WORKBOOK));
    all('button')
      .find(({ textContent }) => textContent === 'Try again')
      ?.click();
    await settled();
    expect(cell(2, 0).textContent).toBe('Harbor');
    fetching.mockRestore();
  });

  test('a Word file is not a workbook', async () => {
    await show({ src: DOCUMENT });
    expect(one('[role="status"]').textContent).toBe(
      'This file is damaged, or it is of another kind.',
    );
  });

  test('a sheet that is damaged leaves the others to read', async () => {
    const onError = mock<(error: OfficeError) => void>();
    await show({
      onError,
      src: sampleXlsx({
        sheets: [
          { name: 'Good', xml: '<sheetData><row r="1"><c r="A1"><v>7</v></c></row></sheetData>' },
          { name: 'Bad', xml: '<sheetData><row>' },
        ],
      }),
    });
    tab('Bad').click();
    await settled();
    expect(texts('.soroe-hint')).toEqual(['This file is damaged, or it is of another kind.']);
    expect(onError.mock.calls.map(([{ kind }]) => kind)).toEqual(['invalid']);
    tab('Good').click();
    await settled();
    expect(cell(0, 0).textContent).toBe('7');
  });
});

test('a preview of files opens both kinds by their endings', async () => {
  expect(xlsxFiles.endings).toEqual(['xlsx', 'xlsm', 'xltx', 'xltm']);
  expect(docxFiles.endings).toEqual(['docx', 'docm', 'dotx', 'dotm']);
  draw(
    (() => [
      xlsxFiles.view(WORKBOOK as never, { name: 'shops.xlsx' } as never),
      docxFiles.view(DOCUMENT as never, { name: 'report.docx' } as never),
    ]) as never,
    {},
  );
  await settled();
  expect(named('shops.xlsx').querySelector('[role="grid"]')).not.toBeNull();
  expect(named('report.docx').querySelector('h1')).not.toBeNull();
});
