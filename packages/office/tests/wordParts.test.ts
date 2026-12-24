/** The numbers of lists, and the drawings, of a Word file. */
import { describe, expect, test } from 'bun:test';

import { sampleDocx } from '../../ui-catalog/stories/office/samples';
import { openDocument } from '../src/document';
import { signOf, written } from '../src/wordNumbers';
import { line, lines, p, r } from './wordLines';

describe('numbers', () => {
  const lvl = (at: number, kind: string, text: string): string =>
    `<w:lvl w:ilvl="${at}"><w:start w:val="1"/><w:numFmt w:val="${kind}"/><w:lvlText w:val="${text}"/></w:lvl>`;
  const item = (list: number, level: number): string =>
    p(r('x'), `<w:numPr><w:ilvl w:val="${level}"/><w:numId w:val="${list}"/></w:numPr>`);

  test('count on, begin again below a new item, and start where a list says', async () => {
    const numbering = `<w:abstractNum w:abstractNumId="7">${lvl(0, 'upperRoman', '%1.')}${lvl(1, 'decimal', '%1-%2')}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="7"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="7"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="5"/></w:lvlOverride></w:num><w:num w:numId="3"><w:abstractNumId w:val="7"/><w:lvlOverride w:ilvl="0">${lvl(0, 'none', '*')}</w:lvlOverride></w:num>`;
    const found = await lines({
      numbering,
      body: `${item(1, 0)}${item(1, 1)}${item(1, 1)}${item(1, 0)}${item(1, 1)}${item(2, 0)}${item(2, 0)}${item(3, 0)}${item(9, 0)}${item(0, 0)}`,
    });
    expect(found.map((text) => text.replace(/^li\d /u, ''))).toEqual([
      'I. x',
      'I-1 x',
      'I-2 x',
      'II. x',
      'II-1 x',
      'V. x',
      'VI. x',
      '* x',
      'x',
      'x',
    ]);
  });

  test('are written in the ways of Word', () => {
    const ways: [number, string, string][] = [
      [4, 'lowerRoman', 'iv'],
      [1994, 'upperRoman', 'MCMXCIV'],
      [9999, 'lowerRoman', '9999'],
      [28, 'lowerLetter', 'bb'],
      [3, 'upperLetter', 'C'],
      [7, 'decimalZero', '07'],
      [12, 'decimalFullWidth', '１２'],
      [3, 'decimalFullWidth2', '３'],
      [3, 'none', ''],
      [3, 'decimalEnclosedCircle', '③'],
      [60, 'decimalEnclosedCircle', '60'],
      [2, 'aiueo', 'イ'],
      [2, 'iroha', 'ロ'],
      [21, 'japaneseCounting', '二十一'],
      [110, 'japaneseCounting', '百十'],
      [20_000, 'japaneseCounting', '20000'],
      [21, 'ideographDigital', '二一'],
      [2, 'ideographTraditional', '乙'],
      [0, 'lowerRoman', '0'],
      [5, 'anything else', '5'],
    ];
    expect(ways.map(([number, way]) => written(number, way))).toEqual(ways.map((way) => way[2]));
    expect(signOf('\uF0A7 \uF012 o')).toBe('▪ • o');
    // As LibreOffice writes them: the letter at the same place, and the font
    expect(signOf('l', 'Wingdings')).toBe('●');
    expect(signOf('\u00B7', 'Symbol')).toBe('•');
    expect(signOf('o', 'Courier New')).toBe('o');
  });
});

describe('drawings', () => {
  const drawing = (inner: string, about = ''): string =>
    p(`<w:r><w:drawing><wp:anchor><wp:docPr ${about}/>${inner}</wp:anchor></w:drawing></w:r>`);
  const box = (text: string): string => `<w:txbxContent>${p(r(text))}</w:txbxContent>`;

  test('boxes of text come after their paragraph, each once', async () => {
    expect(
      await lines({
        body: `${drawing(`<g>${box('a')}${box('b')}</g>`)}${p(`${r('c')}<w:r><w:pict>${box('d')}</w:pict></w:r>`)}<w:p><w:r><mc:AlternateContent><mc:Choice><w:drawing>${box('new')}</w:drawing></mc:Choice><mc:Fallback><w:pict>${box('old')}</w:pict></mc:Fallback></mc:AlternateContent></w:r></w:p>`,
      }),
    ).toEqual(['box(a)', 'box(b)', 'c', 'box(d)', 'box(new)']);
  });

  test('a chart has a word in its place, and a line without a name is left out', async () => {
    const chart =
      '<a:graphic><a:graphicData uri="http://schemas/drawingml/2006/chart"/></a:graphic>';
    expect(
      await lines({ body: `${drawing(chart)}${drawing('', 'descr="An arrow"')}${drawing('')}` }),
    ).toEqual(['<drawing >', '<drawing An arrow>', '']);
  });

  test('a picture outside the file is never named, so it is never fetched', async () => {
    const { blocks, pictures } = await openDocument(
      sampleDocx({
        links: [
          { id: 'far', type: 'image', target: 'https://spy.test/a.png', outside: true },
          { id: 'odd', type: 'image', target: '/word/media/odd.emf' },
        ],
        media: { 'odd.emf': new Uint8Array([1, 0, 0, 0, 0, 0, 0, 0]) },
        body: `${drawing('<a:blip r:link="far"/>')}${p('<w:r><w:pict><v:imagedata r:id="odd"/></w:pict></w:r>')}`,
      }),
    );
    const parts = blocks.map((block) => {
      const [first] = block.type === 'paragraph' ? block.children : [];
      return first?.type === 'picture' ? first.part : 'none';
    });
    expect(parts).toEqual([undefined, 'word/media/odd.emf']);
    expect(JSON.stringify(blocks)).not.toContain('spy.test');
    // A drawing of Windows, and a part that is not there
    expect(await pictures.get('word/media/odd.emf')).toBeUndefined();
    expect(await pictures.get('gone')).toBeUndefined();
  });
});

test('notes at the end of a file come with those of its pages, and a note has no notes of its own', async () => {
  const sign = (kind: string, id: number): string =>
    `<w:r><w:${kind}Reference w:id="${id}"/></w:r>`;
  const { blocks, notes } = await openDocument(
    sampleDocx({
      body: p(`${r('a')}${sign('endnote', 1)}${sign('footnote', 1)}${sign('endnote', 1)}`),
      footnotes: `<w:footnote w:id="1">${p(`${r('foot')}${sign('footnote', 1)}`)}</w:footnote>`,
      links: [{ id: 'end', type: 'endnotes', target: 'media/endnotes.xml' }],
      media: {
        'endnotes.xml': new TextEncoder().encode(
          `<w:endnotes xmlns:w="w"><w:endnote w:id="1">${p(r('end'))}</w:endnote></w:endnotes>`,
        ),
      },
    }),
  );
  const [paragraph] = blocks;
  const signs = paragraph?.type === 'paragraph' ? paragraph.children : [];
  expect(signs.map((inline) => (inline.type === 'note' ? inline.note : inline.type))).toEqual([
    'text',
    0,
    1,
    0,
  ]);
  expect(notes.map((note) => note.map(line))).toEqual([['end'], ['foot']]);
});
