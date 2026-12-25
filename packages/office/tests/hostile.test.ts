/**
 * Small files made to stop the page: each asks for far more work than its size says. The time that a test
 * may take is long for a slow machine, and far below what the same file took before it was held back.
 */
import { describe, expect, test } from 'bun:test';

import { sampleDocx, sampleXlsx, type SampleBook } from '../../ui-catalog/stories/office/samples';
import { openDocument, type WordDocument } from '../src/document';
import { isDrawable } from '../src/pictures';
import type { SheetData } from '../src/sheet';
import { apart, widthsOf } from '../src/sheetTidy';
import type { Block, Inline } from '../src/wordModel';
import { openWorkbook } from '../src/workbook';
import { parseXml } from '../src/xml';
import { p, r } from './wordLines';

const SOON = 10_000;

const each = (count: number, write: (at: number) => string): string =>
  Array.from({ length: count }, (_, at) => write(at)).join('');

async function sheet(xml: string, more: Partial<SampleBook> = {}): Promise<SheetData> {
  const book = await openWorkbook(sampleXlsx({ ...more, sheets: [{ name: 'A', xml }] }));
  return book.sheet(0);
}
const document = (body: string, more = {}): Promise<WordDocument> =>
  openDocument(sampleDocx({ body, ...more }));
const childrenOf = ({ blocks }: WordDocument): Inline[] =>
  blocks.flatMap((block) => (block.type === 'paragraph' ? block.children : []));

describe('a workbook', () => {
  test('rows and cells outside of a sheet are not there', async () => {
    const cell = '<c><v>1</v></c>';
    const data = await sheet(
      `<sheetData><row r="1e300">${cell}</row><row r="-5">${cell}</row><row r="1048577">${cell}</row><row r="3">${cell.repeat(16_390)}</row></sheetData>`,
    );
    expect([data.rows, data.columns]).toEqual([3, 16_384]);
  });

  test('rows and columns are hidden or thick enough that a screen holds few of them', async () => {
    const data = await sheet(
      '<sheetFormatPr defaultRowHeight="0" defaultColWidth="0"/><cols><col min="2" max="2" width="0.1"/></cols><sheetData><row r="2" ht="0.75"><c r="C2"><v>1</v></c></row></sheetData>',
    );
    expect([data.height(0), data.height(1), data.width(0), data.width(1)]).toEqual([6, 6, 6, 6]);
  });

  test('of merged cells that lie over one another only the first is kept', () => {
    const at = (row: number, column: number, rows: number, columns: number) => ({
      row,
      column,
      rows,
      columns,
    });
    const [first, beside, below] = [at(0, 0, 3, 2), at(1, 2, 9, 1), at(3, 0, 1, 2)];
    expect(apart([below, at(2, 1, 5, 5), beside, first, first], { columns: 4 })).toEqual([
      first,
      beside,
      below,
    ]);
  });

  test('of several widths for a column the last counts', () => {
    const widths = widthsOf([
      { from: 0, to: 9, width: 1 },
      { from: 3, to: 5, width: 2 },
      { from: 5, to: 99_999, width: 3 },
      { from: 4, to: 4, width: 0 },
    ]);
    expect([0, 2, 3, 4, 5, 9, 16_383, 16_384].map((column) => widths.get(column))).toEqual([
      1,
      1,
      2,
      0,
      3,
      3,
      3,
      undefined,
    ]);
  });

  test(
    'thousands of merged cells and as many texts that want their room',
    async () => {
      const text = 'x'.repeat(60);
      const rows = each(
        50_000,
        (at) =>
          `<row r="${at + 1}"><c r="A${at + 1}" t="str"><v>${text}</v></c><c r="F${at + 1}"><v>1</v></c></row>`,
      );
      const merges = each(20_000, (at) => `<mergeCell ref="D${at + 1}:E1048576"/>`);
      const data = await sheet(`<sheetData>${rows}</sheetData><mergeCells>${merges}</mergeCells>`);
      // One merged area, and two thousand texts over the cells up to it
      expect(data.merges).toHaveLength(2001);
      expect(data.merges[1]).toEqual({ row: 0, column: 0, rows: 1, columns: 3 });
    },
    SOON,
  );

  test(
    'one long text in every cell is cut to what Excel keeps, and measured once',
    async () => {
      const data = await sheet(
        `<sheetData>${'<row><c s="1" t="s"><v>0</v></c></row>'.repeat(100_000)}</sheetData>`,
        {
          shared: [`<t>${'y'.repeat(2_000_000)}</t>`],
          styles: '<cellXfs><xf/><xf><alignment wrapText="1"/></xf></cellXfs>',
        },
      );
      expect(String(data.cell(99_999, 0)?.value)).toHaveLength(32_767);
      expect(data.height(99_999)).toBe(data.height(0));
    },
    SOON,
  );

  test('there are no more tabs than a page can hold', async () => {
    const book = await openWorkbook(
      sampleXlsx({ sheets: Array.from({ length: 1200 }, (_, at) => ({ name: `${at}`, xml: '' })) }),
    );
    expect(book.sheets).toHaveLength(1000);
  });
});

describe('a document', () => {
  test(
    'tables in tables are drawn to a depth, and it says so',
    async () => {
      const [open, close] = ['<w:tbl><w:tr><w:tc>', '</w:tc></w:tr></w:tbl>'];
      const file = await document(
        `${open.repeat(120)}${p(r('a')).repeat(50_000)}${close.repeat(120)}`,
      );
      let depth = 0;
      // oxlint-disable-next-line no-restricted-syntax -- goes into table in table until there is none
      for (let block: Block | undefined = file.blocks[0]; block?.type === 'table'; depth += 1)
        block = block.rows[0]?.cells[0]?.blocks[0];
      expect([depth, file.isCut]).toEqual([12, true]);
    },
    SOON,
  );

  test(
    'boxes in boxes too, and what is around text is looked through only once',
    async () => {
      const [open, close] = [
        '<w:p><w:r><w:pict><w:txbxContent>',
        '</w:txbxContent></w:pict></w:r></w:p>',
      ];
      const boxes = await document(
        `${open.repeat(95)}${p(r('a')).repeat(50_000)}${close.repeat(95)}`,
      );
      expect(boxes.isCut).toBe(true);
      const looks = each(50_000, (at) => r('a', `<w:sz w:val="${20 + (at % 9)}"/>`));
      const wrapped = await document(
        p(`${'<w:sdt>'.repeat(380)}${looks}${'</w:sdt>'.repeat(380)}`),
      );
      expect(childrenOf(wrapped)).toHaveLength(50_000);
    },
    SOON,
  );

  test(
    'a hundred thousand notes',
    async () => {
      const signs = each(100_000, (at) => `<w:footnoteReference w:id="${at}"/>`);
      const file = await document(`<w:p><w:r>${signs}</w:r></w:p>`, {
        footnotes: each(100_000, (at) => `<w:footnote w:id="${at}"/>`),
      });
      expect(file.notes).toHaveLength(20_000);
    },
    SOON,
  );

  test('links and pictures count for more than text, as they take longer to draw', async () => {
    const pictures = await document(
      `<w:p><w:r><w:pict>${'<w:imagedata/>'.repeat(50_000)}</w:pict></w:r></w:p>`,
    );
    expect([childrenOf(pictures).length, pictures.isCut]).toEqual([4999, true]);
    const links = await document(p('<w:hyperlink w:anchor="a"/>'.repeat(100_000)));
    expect([childrenOf(links).length, links.isCut]).toEqual([40_000, true]);
  });

  test('a paragraph without an end is cut off', async () => {
    const file = await document(p(r('z'.repeat(150_000)).repeat(3)));
    const texts = childrenOf(file).map((inline) => (inline.type === 'text' ? inline.text : ''));
    expect(texts.join('')).toHaveLength(200_000);
    expect(file.isCut).toBe(true);
  });

  test(
    'a list has nine levels, a mark a hundred letters, and a start is a whole number',
    async () => {
      const item =
        '<w:p><w:pPr><w:numPr><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>a</w:t></w:r></w:p>';
      const level = `<w:lvl w:ilvl="0"><w:start w:val="1.5"/><w:numFmt w:val="lowerLetter"/><w:lvlText w:val="${'%1'.repeat(100_000)}"/></w:lvl>`;
      const levels = each(20_000, (at) => `<w:lvl w:ilvl="${at + 1}"/>`);
      const lists = each(
        5000,
        (at) => `<w:num w:numId="${at}"><w:abstractNumId w:val="1"/></w:num>`,
      );
      const file = await document(item.repeat(20_000), {
        numbering: `<w:abstractNum w:abstractNumId="1">${level}${levels}</w:abstractNum>${lists}`,
      });
      const [first] = file.blocks;
      expect(first?.type === 'paragraph' ? first.mark : '').toBe('b'.repeat(50));
    },
    SOON,
  );

  test('a table has no more columns than are drawn', async () => {
    const cell = '<w:tc><w:tcPr><w:gridSpan w:val="150"/></w:tcPr></w:tc>';
    const { blocks } = await document(`<w:tbl><w:tr>${cell.repeat(5)}</w:tr></w:tbl>`);
    const [table] = blocks;
    expect(
      table?.type === 'table' ? table.rows[0]?.cells.map(({ columns }) => columns) : 0,
    ).toEqual([150, 50]);
  });
});

test(
  'a part that would become millions of elements is too large',
  async () => {
    await expect(parseXml(`<a>${'<b/>'.repeat(3_000_001)}</a>`)).rejects.toMatchObject({
      kind: 'large',
    });
  },
  SOON,
);

test('a picture that names a giant size is not drawn', () => {
  const png = new Uint8Array(24);
  const size = new DataView(png.buffer);
  size.setUint32(16, 5000);
  size.setUint32(20, 4000);
  expect(isDrawable(png, 'image/png')).toBe(true);
  size.setUint32(20, 60_000);
  expect(isDrawable(png, 'image/png')).toBe(false);
  expect(isDrawable(new Uint8Array(10).fill(255), 'image/gif')).toBe(false);
  expect(isDrawable(new Uint8Array(3), 'image/jpeg')).toBe(true);
});
