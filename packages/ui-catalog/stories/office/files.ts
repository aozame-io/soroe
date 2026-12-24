/** The workbooks and documents that the stories of the viewers show. */
import {
  escapeXml,
  sampleDocx,
  sampleXlsx,
  type SampleDocument,
  type SampleSheet,
} from './samples';

/** A cell: a text, a number or a formula with its result, and which of the looks below it has. */
type SampleCell = string | number | { formula: string; value: number };

const letter = (column: number): string => String.fromCodePoint(65 + column);

function cell(content: SampleCell | undefined, place: string, look: number): string {
  if (content === undefined) return `<c r="${place}" s="${look}"/>`;
  if (typeof content === 'number') return `<c r="${place}" s="${look}"><v>${content}</v></c>`;
  if (typeof content === 'string')
    return `<c r="${place}" s="${look}" t="inlineStr"><is><t>${escapeXml(content)}</t></is></c>`;
  return `<c r="${place}" s="${look}"><f>${content.formula}</f><v>${content.value}</v></c>`;
}

/** Rows from the first one, with a look for each column. */
const rowsOf = (
  rows: readonly (readonly (SampleCell | undefined)[])[],
  look: (row: number, column: number) => number,
): string =>
  `<sheetData>${rows
    .map(
      (cells, row) =>
        `<row r="${row + 1}">${cells.map((content, column) => cell(content, `${letter(column)}${row + 1}`, look(row, column))).join('')}</row>`,
    )
    .join('')}</sheetData>`;

/** 0 plain, 1 title, 2 head, 3 day, 4 money, 5 percent, 6 sum, 7 text that wraps, 8 link, 9 Japanese day. */
const STYLES = `<numFmts count="3"><numFmt numFmtId="170" formatCode="mmm d, yyyy"/><numFmt numFmtId="171" formatCode="&quot;$&quot;#,##0;[Color9]-&quot;$&quot;#,##0"/><numFmt numFmtId="172" formatCode="[$-411]ggge&quot;年&quot;m&quot;月&quot;d&quot;日&quot;"/></numFmts>
<fonts count="4"><font><sz val="11"/></font><font><b/><sz val="16"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/></font><font><u/><sz val="11"/><color rgb="FF1A4FD6"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F5F5B"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE4F1EF"/></patternFill></fill></fills>
<borders count="2"><border/><border><top style="medium"><color rgb="FF1F5F5B"/></top></border></borders>
<cellXfs count="10"><xf/><xf fontId="1"/><xf fontId="2" fillId="2"><alignment horizontal="center"/></xf><xf numFmtId="170"/><xf numFmtId="171"/><xf numFmtId="10"/><xf numFmtId="171" fontId="0" fillId="3" borderId="1"/><xf><alignment vertical="top" wrapText="1"/></xf><xf fontId="3"/><xf numFmtId="172"/></cellXfs>`;

/** The day of a date to Excel. */
const day = (iso: string): number => Date.parse(iso) / 86_400_000 + 25_569;

const SHOPS = [
  ['Harbor', '2026-01-05', 128_400, 0.124],
  ['Station', '2026-01-12', 96_250, 0.081],
  ['Old Town', '2026-02-02', 74_900, -0.032],
  ['Airport', '2026-02-16', 151_300, 0.207],
  ['Riverside', '2026-03-09', -4200, -0.115],
] as const;
const TOTAL = SHOPS.reduce((sum, shop) => sum + shop[2], 0);

const quarter: SampleSheet = {
  name: 'Sales',
  xml: `<sheetViews><sheetView workbookViewId="0"><pane ySplit="2" xSplit="1" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="14"/><col min="2" max="2" width="15"/><col min="3" max="4" width="12"/><col min="5" max="5" width="28"/></cols>${rowsOf(
    [
      ['Sales by shop, first quarter of 2026'],
      ['Shop', 'Counted on', 'Sales', 'Change', 'Notes'],
      ...SHOPS.map(([shop, on, sales, change], at) => [
        shop,
        day(on),
        sales,
        change,
        at === 4 ? 'Closed for repairs since January. The rent is still paid.' : undefined,
      ]),
      ['All shops', undefined, { formula: 'SUM(C3:C7)', value: TOTAL }, undefined, undefined],
      ['How we count', undefined],
    ],
    (row, column) => {
      if (row === 0) return 1;
      if (row === 1) return 2;
      if (row === 7) return 6;
      if (row === 8) return 8;
      return [0, 3, 4, 5, 7][column] ?? 0;
    },
  )}<mergeCells count="1"><mergeCell ref="A8:B8"/></mergeCells><hyperlinks><hyperlink ref="A9" r:id="web"/></hyperlinks>`,
  links: [{ id: 'web', type: 'hyperlink', target: 'https://example.com/', outside: true }],
};

const staff: SampleSheet = {
  name: 'Staff',
  xml: `<cols><col min="1" max="3" width="14"/></cols>${rowsOf(
    [
      ['Name', 'Shop', 'Since'],
      ['Aiko', 'Harbor', day('2024-04-01')],
      ['Ben', 'Station', day('2025-10-15')],
    ],
    (row, column) => (row === 0 ? 2 : column === 2 ? 3 : 0),
  )}`,
};

export const WORKBOOK = sampleXlsx({ styles: STYLES, sheets: [quarter, staff] });

export const JAPANESE_WORKBOOK = sampleXlsx({
  styles: STYLES,
  sheets: [
    {
      name: '売上',
      xml: `<cols><col min="1" max="1" width="14"/><col min="2" max="2" width="20"/></cols>${rowsOf(
        [
          ['店舗', '締め日', '前年比'],
          ['港店', day('2026-01-31'), 0.124],
          ['駅前店', day('2026-02-28'), 0.081],
        ],
        (row, column) => (row === 0 ? 2 : ([0, 9, 5][column] ?? 0)),
      )}`,
    },
  ],
});

/** Fifty thousand rows. */
export function longWorkbook(): Uint8Array<ArrayBuffer> {
  const rows = Array.from({ length: 50_000 }, (_, at): SampleCell[] =>
    at === 0
      ? ['Order', 'Day', 'Amount', 'Share']
      : [`No. ${at}`, 46_023 + (at % 365), (at * 7919) % 100_000, (at % 97) / 100],
  );
  return sampleXlsx({
    styles: STYLES,
    sheets: [
      {
        name: 'Orders',
        xml: `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="4" width="14"/></cols>${rowsOf(
          rows,
          (row, column) => (row === 0 ? 2 : ([0, 3, 4, 5][column] ?? 0)),
        )}`,
      },
    ],
  });
}

/** A run of text with the properties in front of it. */
const run = (text: string, about = ''): string =>
  `<w:r>${about === '' ? '' : `<w:rPr>${about}</w:rPr>`}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
const paragraph = (inner: string, about = ''): string =>
  `<w:p>${about === '' ? '' : `<w:pPr>${about}</w:pPr>`}${inner}</w:p>`;
const heading = (text: string, level: number): string =>
  paragraph(run(text), `<w:pStyle w:val="Heading${level}"/>`);
const item = (text: string, list: number, level = 0): string =>
  paragraph(run(text), `<w:numPr><w:ilvl w:val="${level}"/><w:numId w:val="${list}"/></w:numPr>`);
const row = (cells: readonly string[], about = ''): string =>
  `<w:tr>${about}${cells.map((text) => `<w:tc><w:tcPr/>${paragraph(run(text))}</w:tc>`).join('')}</w:tr>`;

const WORD_STYLES = `<w:docDefaults><w:rPrDefault><w:rPr><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:rPr><w:b/><w:sz w:val="44"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:rPr><w:b/><w:color w:val="1F5F5B"/><w:sz w:val="30"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Heading1"/><w:rPr><w:sz w:val="25"/></w:rPr></w:style>`;

const level = (at: number, kind: string, text: string): string =>
  `<w:lvl w:ilvl="${at}"><w:start w:val="1"/><w:numFmt w:val="${kind}"/><w:lvlText w:val="${text}"/><w:pPr><w:ind w:left="${(at + 1) * 720}"/></w:pPr></w:lvl>`;
const NUMBERING = `<w:abstractNum w:abstractNumId="1">${level(0, 'bullet', '\uF0B7')}${level(1, 'bullet', '\uF0D8')}</w:abstractNum><w:abstractNum w:abstractNumId="2">${level(0, 'decimal', '%1.')}${level(1, 'lowerLetter', '%2)')}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="1"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="2"/></w:num>`;

const LINES = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
  .map((side) => `<w:${side} w:val="single"/>`)
  .join('');

/** A picture of 2 × 1 points in two colors, drawn larger. */
const PICTURE = Uint8Array.fromBase64(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAD0lEQVR4nGOUj48+6v0VAAfpAuAccUSyAAAAAElFTkSuQmCC',
);

const picture = (id: string, alt: string): string =>
  `<w:r><w:drawing><wp:inline><wp:extent cx="2286000" cy="1143000"/><wp:docPr id="1" name="Picture" descr="${escapeXml(alt)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:blipFill><a:blip r:embed="${id}"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;

const REPORT: SampleDocument = {
  styles: WORD_STYLES,
  numbering: NUMBERING,
  footnotes: `<w:footnote w:id="2">${paragraph(run('Counted on the last day of March, without the online shop.'))}</w:footnote>`,
  links: [
    { id: 'web', type: 'hyperlink', target: 'https://example.com/', outside: true },
    { id: 'picture', type: 'image', target: 'media/shops.png' },
  ],
  media: { 'shops.png': PICTURE },
  body: [
    paragraph(run('Shops in the first quarter'), '<w:pStyle w:val="Title"/>'),
    paragraph(
      `${run('Sales went up in ')}${run('three of five', '<w:b/>')}${run(' shops')}<w:r><w:footnoteReference w:id="2"/></w:r>${run('. The ')}<w:hyperlink w:anchor="plan">${run('plan', '<w:u w:val="single"/>')}</w:hyperlink>${run(' for spring is at the end, and ')}<w:hyperlink r:id="web">${run('all numbers', '<w:u w:val="single"/>')}</w:hyperlink>${run(' are on the web.')}`,
    ),
    heading('What went well', 1),
    item('The airport shop opened early', 1),
    item('It sold most in the mornings', 1, 1),
    item('Fewer returns than last year', 1),
    paragraph(picture('picture', 'Two shops side by side')),
    heading('Sales by shop', 1),
    `<w:tbl><w:tblPr><w:tblBorders>${LINES}</w:tblBorders></w:tblPr>${row(['Shop', 'Sales', 'Change'], '<w:trPr><w:tblHeader/></w:trPr>')}${row(['Harbor', '$128,400', '+12.4%'])}${row(['Station', '$96,250', '+8.1%'])}</w:tbl>`,
    `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:bookmarkStart w:id="1" w:name="plan"/>${run('Plan for spring')}<w:bookmarkEnd w:id="1"/></w:p>`,
    item('Repair the shop at the river', 2),
    item('Ask for two offers', 2, 1),
    item('Hire for the summer', 2),
    paragraph(
      `${run('The budget is ')}<w:del>${run('$40,000')}</w:del><w:ins>${run('$45,000', '<w:highlight w:val="yellow"/>')}</w:ins>${run('.')}`,
    ),
  ].join(''),
};

export const DOCUMENT = sampleDocx(REPORT);

const ruby = (base: string, over: string): string =>
  `<w:r><w:ruby><w:rt>${run(over)}</w:rt><w:rubyBase>${run(base)}</w:rubyBase></w:ruby></w:r>`;

export const JAPANESE_DOCUMENT = sampleDocx({
  styles: WORD_STYLES,
  numbering: `<w:abstractNum w:abstractNumId="1">${level(0, 'japaneseCounting', '第%1条').replace('w:left="720"', 'w:left="960"')}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="1"/></w:num>`,
  body: [
    paragraph(run('会員規約'), '<w:pStyle w:val="Title"/><w:jc w:val="center"/>'),
    paragraph(`${run('この規約は、')}${ruby('揃', 'そろ')}${run('えの会の会員に適用します。')}`),
    item('会員は、いつでも退会できます。', 1),
    item('会費は、毎月末日までに支払います。', 1),
    paragraph(run('令和8年4月1日'), '<w:jc w:val="right"/>'),
  ].join(''),
});
