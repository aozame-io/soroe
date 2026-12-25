/** What is read of a workbook, and what of it is left alone. */
import { describe, expect, test } from 'bun:test';

import { WORKBOOK } from '../../ui-catalog/stories/office/files';
import { sampleDocx, sampleXlsx, type SampleBook } from '../../ui-catalog/stories/office/samples';
import { zipOf } from '../../ui-catalog/stories/office/zip';
import { colorOf, hexColor, tinted } from '../src/colors';
import { MOST_CELLS, type SheetData } from '../src/sheet';
import { placeOf } from '../src/sheetPlaces';
import { openWorkbook, type Workbook } from '../src/workbook';
import { cellStyle, columnName } from '../src/xlsxLook';

type Read = { book: Workbook; data: SheetData; row: (at: number) => string[] };

async function read(bytes: Uint8Array<ArrayBuffer>, at = 0): Promise<Read> {
  const book = await openWorkbook(bytes);
  const data = await book.sheet(at);
  const row = (number: number): string[] =>
    Array.from(
      { length: data.columns },
      (_, column) => book.shown(data.cell(number, column), 'en').text,
    );
  return { book, data, row };
}
const one = (xml: string, more: Partial<SampleBook> = {}): Promise<Read> =>
  read(sampleXlsx({ ...more, sheets: [{ name: 'A', xml }] }));

test('the sample reads as Excel shows it', async () => {
  const { book, data, row } = await read(WORKBOOK);
  expect(book.sheets).toEqual(['Sales', 'Staff']);
  expect([row(1), row(2), row(6), row(7)]).toEqual([
    ['Shop', 'Counted on', 'Sales', 'Change', 'Notes'],
    ['Harbor', 'Jan 5, 2026', '$128,400', '12.40%', ''],
    [
      'Riverside',
      'Mar 9, 2026',
      '-$4,200',
      '-11.50%',
      'Closed for repairs since January. The rent is still paid.',
    ],
    ['All shops', '', '$446,650', '', ''],
  ]);
  expect(data.frozen).toEqual({ rows: 2, columns: 1 });
  expect(data.link(8, 0)).toBe('https://example.com/');
  // The title goes on over the cells beside it
  expect(data.merges).toContainEqual({ row: 0, column: 0, rows: 1, columns: 5 });
  expect(data.merges).toContainEqual({ row: 7, column: 0, rows: 1, columns: 2 });
  // The note is on three lines, and its row is as high
  expect(data.height(6)).toBeGreaterThan(data.height(5) * 1.8);
});

test('every kind of value is read', async () => {
  const { data, row } = await one(
    `<sheetData><row><c t="s"><v>0</v></c><c t="s"><v>1</v></c><c t="s"><v>9</v></c><c t="b"><v>1</v></c><c t="b"><v>0</v></c><c t="e"><v>#N/A</v></c><c t="str"><f>A1</f><v>a_x000A_b</v></c><c t="d"><v>2026-01-01</v></c><c><f>SUM(A1)</f></c><c><v>x</v></c></row></sheetData>`,
    {
      shared: [
        '<r><t>東</t></r><r><t>京</t></r><rPh sb="0" eb="2"><t>トウキョウ</t></rPh>',
        '<t>_x0041_</t>',
      ],
    },
  );
  expect(row(0)).toEqual([
    '東京',
    'A',
    '',
    'TRUE',
    'FALSE',
    '#N/A',
    'a\nb',
    '2026-01-01',
    '=SUM(A1)',
    'x',
  ]);
  expect(data.cell(0, 5)?.isError).toBe(true);
  expect(data.cell(1, 0)).toBeUndefined();
});

test('widths, heights, and what is hidden', async () => {
  const { data } = await one(
    `<sheetViews><sheetView showGridLines="0"><pane xSplit="2000" state="split"/></sheetView></sheetViews><sheetFormatPr defaultColWidth="10" defaultRowHeight="18"/><cols><col min="2" max="3" width="20"/><col min="4" max="4" hidden="1"/><col min="5" max="5"/></cols><sheetData><row r="1" ht="30"><c r="F1"><v>1</v></c></row><row r="2" hidden="1"/><row r="4"><c r="A4"><v>1</v></c></row></sheetData><drawing r:id="x"/>`,
  );
  expect([0, 1, 2, 3, 4].map(data.width)).toEqual([70, 140, 140, 0, 70]);
  expect([0, 1, 2, 3].map(data.height)).toEqual([40, 0, 24, 24]);
  expect([data.isPlain, data.hasDrawing, data.frozen.columns]).toEqual([true, true, 0]);
  expect([data.rows, data.columns]).toEqual([4, 6]);
});

test('a sheet ends with its last value: looks alone reach only a little further', async () => {
  const styles = `<fills><fill><patternFill patternType="solid"><fgColor rgb="FF00FF00"/></patternFill></fill></fills><cellXfs><xf fillId="0"/></cellXfs>`;
  const { data } = await one(
    '<sheetData><row r="1"><c r="A1"><v>1</v></c></row><row r="900000"><c r="XFD900000" s="0"/></row></sheetData><mergeCells><mergeCell ref="A1:D2"/><mergeCell ref="B900000:C900000"/><mergeCell ref="x"/></mergeCells>',
    { styles },
  );
  expect([data.rows, data.columns]).toEqual([11, 14]);
  expect(data.merges).toEqual([{ row: 0, column: 0, rows: 2, columns: 4 }]);
});

test('a text goes on over empty cells only, and not out of a merged or a wrapped one', async () => {
  const long = 'A long text that needs the room of three cells';
  const text = (place: string, look = 0): string =>
    `<c r="${place}" t="inlineStr" s="${look}"><is><t>${long}</t></is></c>`;
  const { data } = await one(
    `<sheetData><row r="1">${text('A1')}<c r="C1"><v>1</v></c><c r="J1"><v>1</v></c></row><row r="2">${text('A2', 1)}</row><row r="3">${text('A3')}</row><row r="4">${text('A4')}</row><row r="5">${text('A5', 2)}</row></sheetData><mergeCells><mergeCell ref="A3:A3"/><mergeCell ref="C4:D4"/></mergeCells>`,
    {
      styles:
        '<cellXfs><xf/><xf><alignment wrapText="1"/></xf><xf><alignment horizontal="right"/></xf></cellXfs>',
    },
  );
  expect(data.merges.slice(2)).toEqual([
    { row: 0, column: 0, rows: 1, columns: 2 },
    { row: 3, column: 0, rows: 1, columns: 2 },
  ]);
});

test('more cells than the page can hold are cut off, and it says so', async () => {
  const row = `<row>${'<c><v>1</v></c>'.repeat(1000)}</row>`;
  const { data } = await one(`<sheetData>${row.repeat(MOST_CELLS / 1000 + 1)}</sheetData>`);
  expect([data.isCut, data.rows]).toEqual([true, MOST_CELLS / 1000]);
}, 20_000);

describe('the looks', () => {
  const styles = `<numFmts><numFmt numFmtId="200" formatCode="[Red]0"/></numFmts><fonts><font/><font><b/><i/><u/><strike/><sz val="12"/><color indexed="10"/></font></fonts><fills><fill><patternFill patternType="none"><fgColor rgb="FFFFFFFF"/></patternFill></fill><fill><gradientFill><stop position="0"><color rgb="FF123456"/></stop></gradientFill></fill></fills><borders><border/><border><left style="thin"/><right style="thick"><color rgb="FF0000FF"/></right><top style="double"/><bottom style="none"/></border></borders><cellXfs><xf/><xf fontId="1" fillId="1" borderId="1" numFmtId="1"><alignment horizontal="right" vertical="center" indent="2" wrapText="true"/></xf><xf numFmtId="200"/><xf><alignment horizontal="left" indent="1"/></xf></cellXfs>`;

  test('become CSS', async () => {
    const { book, data } = await one(
      '<sheetData><row><c s="1"><v>1</v></c><c s="2"><v>1</v></c><c s="3"><v>1</v></c><c t="b"><v>1</v></c><c t="str"><v>a</v></c></row></sheetData>',
      { styles },
    );
    const looks = [0, 1, 2, 3, 4, 5].map((column) => cellStyle(book, data, 0, column, 'en'));
    const usual = { alignItems: 'end', whiteSpace: 'nowrap', paddingInline: '4px' };
    expect(looks).toEqual([
      {
        textAlign: 'end',
        alignItems: 'center',
        whiteSpace: 'pre-wrap',
        paddingInline: '4px',
        paddingInlineEnd: '22px',
        fontWeight: '700',
        fontStyle: 'italic',
        textDecoration: 'underline line-through',
        color: '#ff0000',
        fontSize: '1.09em',
        backgroundColor: '#123456',
        borderTop: '3px double currentcolor',
        borderRight: '3px solid #0000ff',
        borderLeft: '1px solid currentcolor',
      },
      { ...usual, textAlign: 'end', color: '#ff0000' },
      { ...usual, paddingInlineStart: '13px' },
      { ...usual, textAlign: 'center' },
      usual,
      undefined,
    ]);
  });

  test('colors are six letters and nothing else, so a file cannot write CSS', () => {
    expect(hexColor('FF00AAff')).toBe('#00aaff');
    expect(hexColor('red;background:url(//x)')).toBeUndefined();
    expect(colorOf({ theme: '1', tint: '0.5' }, ['#ffffff', '#000000'])).toBe('#808080');
    expect(colorOf({ indexed: '64' }, [])).toBeUndefined();
    expect(colorOf(undefined, [])).toBeUndefined();
  });

  test('a tint moves the lightness and keeps the color', () => {
    // What Excel shows for "Blue, Accent 1, Lighter 80%" and "Darker 25%"
    expect(tinted('#4472c4', 0.8)).toBe('#dae3f3');
    expect(tinted('#4472c4', -0.25)).toBe('#2f5597');
    expect(tinted('#70ad47', 0.6)).toBe('#c5e0b4');
    expect(tinted('#c00000', 0)).toBe('#c00000');
  });
});

test('columns and places have the names of Excel', () => {
  expect([0, 25, 26, 701, 702, 16_383].map(columnName)).toEqual([
    'A',
    'Z',
    'AA',
    'ZZ',
    'AAA',
    'XFD',
  ]);
  expect(placeOf('$B$12')).toEqual({ row: 11, column: 1 });
  expect([placeOf('XFE1'), placeOf('A0'), placeOf('A1048577'), placeOf('1')]).toEqual([
    undefined,
    undefined,
    undefined,
    undefined,
  ]);
});

describe('what the reader must not trust', () => {
  test('links are web and mail addresses only', async () => {
    // oxlint-disable-next-line no-script-url -- the kind of address that must not become a link
    const targets = ['https://a.test/', 'javascript:alert(1)', 'file:///etc/passwd', 'other.xlsx'];
    const cells = targets.map((_, at) => `<c r="A${at + 1}"><v>1</v></c>`);
    const { data } = await read(
      sampleXlsx({
        sheets: [
          {
            name: 'A',
            xml: `<sheetData>${cells.map((cell) => `<row>${cell}</row>`).join('')}</sheetData><hyperlinks>${targets.map((_, at) => `<hyperlink ref="A${at + 1}" r:id="l${at}"/>`).join('')}</hyperlinks>`,
            links: targets.map((target, at) => ({
              id: `l${at}`,
              type: 'hyperlink',
              target,
              outside: true,
            })),
          },
        ],
      }),
    );
    expect(targets.map((_, at) => data.link(at, 0))).toEqual([
      'https://a.test/',
      undefined,
      undefined,
      undefined,
    ]);
  });

  test('a hidden sheet is left out, unless there is no other', async () => {
    const [open, hidden] = [
      { name: 'open', xml: '' },
      { name: 'hidden', xml: '', isHidden: true },
    ];
    const both = await openWorkbook(sampleXlsx({ sheets: [hidden, open] }));
    const only = await openWorkbook(sampleXlsx({ sheets: [hidden] }));
    expect([both.sheets, only.sheets]).toEqual([['open'], ['hidden']]);
  });

  test('another kind of file says so', async () => {
    const wrong = [sampleDocx({ body: '' }), zipOf({ a: 'b' }), sampleXlsx({ sheets: [] })];
    // oxlint-disable-next-line no-restricted-syntax -- one file after the other
    for (const bytes of wrong)
      // oxlint-disable-next-line no-await-in-loop -- as above
      await expect(openWorkbook(bytes)).rejects.toMatchObject({ kind: 'invalid' });
    const book = await openWorkbook(WORKBOOK);
    await expect(book.sheet(7)).rejects.toMatchObject({ kind: 'invalid' });
  });
});
