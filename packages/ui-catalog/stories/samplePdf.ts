/**
 * The PDFs of the viewer's stories, written here byte by byte: no file of anyone else's is shown, and
 * a file of a thousand pages costs nothing to keep. The fonts are not inside the files, as in many real
 * ones: the Latin text asks for Helvetica, the Japanese for a font of the reader's own.
 */

export type SamplePage = {
  title: string;
  /** Lines of text under the title. */
  lines: readonly string[];
  /** In points: 595 × 842 is A4, and the default. */
  size?: readonly [width: number, height: number];
  /** Turns the page when it is shown, as a scanner writes it: 90, 180 or 270. */
  rotate?: number;
  /** Links over lines, counted from 0: to an address, or to a page of the file from 1. */
  links?: readonly { line: number; to: string | number }[];
};

/** A text as a PDF writes it for the Latin font: in brackets, with its own brackets escaped. */
const latin = (text: string): string => `(${text.replaceAll(/[\\()]/gu, String.raw`\$&`)}) Tj`;

const hex = (unit: number): string => unit.toString(16).padStart(4, '0');

/** The UTF-16 code units of a character: one, or two for a character past U+FFFF. */
function unitsOf(character: string): number[] {
  const point = character.codePointAt(0) ?? 0;
  if (point <= 0xff_ff) return [point];
  const rest = point - 0x1_00_00;
  return [0xd8_00 + Math.floor(rest / 0x4_00), 0xdc_00 + (rest % 0x4_00)];
}

/** A text as a PDF writes it for the Japanese font: the UTF-16 code units in hex. */
const japanese = (text: string): string =>
  `<${Array.from(text, (character) => unitsOf(character).map(hex).join('')).join('')}> Tj`;

/** A line of text, each run in the font that has its characters: ASCII in the Latin one. */
function show(text: string, size: number): string {
  const runs = text.match(/[\u0020-\u007E]+|[^\u0020-\u007E]+/gu) ?? [];
  return runs
    .map((run) =>
      /^[\u0020-\u007E]/u.test(run)
        ? `/F1 ${size} Tf ${latin(run)}`
        : `/F2 ${size} Tf ${japanese(run)}`,
    )
    .join(' ');
}

/** What is painted on a page: a band of color, the title, the lines, and the page number at the foot. */
function contentOf(
  page: SamplePage,
  number: number,
  [width, height]: readonly [number, number],
): string {
  const hue = (number * 47) % 360;
  // A soft color that differs from page to page, so that scrolling is seen
  const [r, g, b] = [0, 120, 240].map((shift) =>
    (0.82 + 0.14 * Math.cos(((hue + shift) * Math.PI) / 180)).toFixed(3),
  );
  const lines = page.lines.map(
    (line, index) => `BT 56 ${height - 150 - index * 22} Td ${show(line, 12)} ET`,
  );
  return [
    `${r ?? 1} ${g ?? 1} ${b ?? 1} rg 0 ${height - 96} ${width} 96 re f`,
    '0.1 0.12 0.16 rg',
    `BT 56 ${height - 62} Td ${show(page.title, 24)} ET`,
    ...lines,
    '0.4 0.43 0.5 rg',
    `BT ${width / 2 - 4} 36 Td ${show(String(number), 10)} ET`,
  ].join('\n');
}

const FONTS = [
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  '<< /Type /Font /Subtype /Type0 /BaseFont /HeiseiKakuGo-W5 /Encoding /UniJIS-UTF16-H /DescendantFonts [5 0 R] >>',
  '<< /Type /Font /Subtype /CIDFontType0 /BaseFont /HeiseiKakuGo-W5 /CIDSystemInfo << /Registry (Adobe) /Ordering (Japan1) /Supplement 6 >> /FontDescriptor 6 0 R /DW 1000 >>',
  '<< /Type /FontDescriptor /FontName /HeiseiKakuGo-W5 /Flags 4 /FontBBox [0 -120 1000 880] /ItalicAngle 0 /Ascent 880 /Descent -120 /CapHeight 740 /StemV 80 >>',
];
/** The numbers of the objects before the pages: the catalog, the list of pages, the fonts. */
const FIRST_PAGE = 3 + FONTS.length;

/**
 * A PDF with these pages, as its bytes. With `script`, the file asks its reader to run that JavaScript
 * when it is opened, as some real files do: a viewer must not.
 */
export function samplePdf(pages: readonly SamplePage[], script?: string): Uint8Array<ArrayBuffer> {
  const action =
    script === undefined
      ? ''
      : ` /OpenAction << /S /JavaScript /JS ${latin(script).slice(0, -3)} >>`;
  const objects: string[] = [
    `<< /Type /Catalog /Pages 2 0 R${action} >>`,
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages
      .map((_, index) => `${FIRST_PAGE + index * 2} 0 R`)
      .join(' ')}] >>`,
    ...FONTS,
  ];
  for (const [index, page] of pages.entries()) {
    const size = page.size ?? [595, 842];
    const notes = (page.links ?? []).map(({ line, to }) => {
      // About as wide as the line is in 12 point Helvetica, from under it to over it
      const [below, wide] = [size[1] - 150 - line * 22 - 5, (page.lines[line]?.length ?? 0) * 6];
      const leads =
        typeof to === 'number'
          ? `/Dest [${FIRST_PAGE + (to - 1) * 2} 0 R /Fit]`
          : `/A << /S /URI /URI ${latin(to).slice(0, -3)} >>`;
      return `<< /Type /Annot /Subtype /Link /Rect [56 ${below} ${56 + wide} ${below + 18}] /Border [0 0 0] ${leads} >>`;
    });
    const content = contentOf(page, index + 1, size);
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${size[0]} ${size[1]}]${
        page.rotate === undefined ? '' : ` /Rotate ${page.rotate}`
      }${notes.length === 0 ? '' : ` /Annots [${notes.join(' ')}]`} /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${FIRST_PAGE + index * 2 + 1} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    );
  }
  let file = '%PDF-1.7\n';
  const offsets = objects.map((object, index) => {
    const offset = file.length;
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const table = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
    .join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`;
  // Only ASCII is written, so a character is a byte
  return new TextEncoder().encode(file);
}

/** A report of a few pages: the one most stories show. */
export const REPORT: readonly SamplePage[] = [
  {
    title: 'Quarterly report',
    lines: [
      'Orders grew by 12% over the last quarter.',
      'Returns stayed below 6% in every month.',
      'The next pages have the numbers by month and by shop.',
    ],
  },
  {
    title: 'Orders by month',
    lines: ['January: 420', 'February: 380', 'March: 510', 'April: 560', 'May: 610', 'June: 590'],
  },
  {
    title: 'Orders by shop',
    lines: ['Online: 2,010', 'Store: 840', 'Phone: 220'],
    // A wide sheet among tall ones
    size: [842, 595],
  },
  {
    title: 'Next steps',
    lines: ['Open a second warehouse.', 'Answer every return within two days.'],
  },
];

/** The report behind a page of contents, whose lines are links: to pages of the file, and to a site. */
export const LINKED: readonly SamplePage[] = [
  {
    title: 'Contents',
    lines: ['Orders by month', 'Orders by shop', 'Next steps', 'More at https://example.com/'],
    links: [
      { line: 0, to: 3 },
      { line: 1, to: 4 },
      { line: 2, to: 5 },
      { line: 3, to: 'https://example.com/' },
    ],
  },
  ...REPORT,
];

/** A file in Japanese, whose font is not inside it. */
export const JAPANESE: readonly SamplePage[] = [
  {
    title: '四半期レポート',
    lines: [
      '注文は前の四半期より 12% 増えました。',
      '返品はどの月も 6% を下回りました。',
      '次のページに、月ごとの数字があります。',
    ],
  },
  {
    title: '月ごとの注文',
    lines: ['1 月: 420 件', '2 月: 380 件', '3 月: 510 件', '4 月: 560 件'],
  },
];

/** A long file: `count` pages with a few lines each. */
export const manyPages = (count: number): SamplePage[] =>
  Array.from({ length: count }, (_, index) => ({
    title: `Chapter ${index + 1}`,
    lines: [
      `This is page ${index + 1} of ${count}.`,
      'Only the pages in sight are painted.',
      'The others have their place and wait.',
    ],
  }));
