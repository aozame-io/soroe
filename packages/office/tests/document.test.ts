/** What is read of a Word file: its text and structure, in order. */
import { describe, expect, test } from 'bun:test';

import { DOCUMENT, JAPANESE_DOCUMENT, WORKBOOK } from '../../ui-catalog/stories/office/files';
import { sampleDocx } from '../../ui-catalog/stories/office/samples';
import { openDocument } from '../src/document';
import type { Paragraph, Table } from '../src/wordModel';
import { line, lines, p, r } from './wordLines';

test('the sample reads from its title to its last line', async () => {
  const document = await openDocument(DOCUMENT);
  expect(document.blocks.map(line)).toEqual([
    'h1 Shops in the first quarter',
    'Sales went up in three of five shops^0. The [plan](#plan) for spring is at the end, and [all numbers](https://example.com/) are on the web.',
    'h1 What went well',
    'li0 • The airport shop opened early',
    'li1 ➢ It sold most in the mornings',
    'li0 • Fewer returns than last year',
    '<picture Two shops side by side>',
    'h1 Sales by shop',
    '1x1:Shop | 1x1:Sales | 1x1:Change || 1x1:Harbor | 1x1:$128,400 | 1x1:+12.4% || 1x1:Station | 1x1:$96,250 | 1x1:+8.1%',
    'h1 Plan for spring',
    'li0 1. Repair the shop at the river',
    'li1 a) Ask for two offers',
    'li0 2. Hire for the summer',
    // What was deleted while changes were tracked is not there
    'The budget is $45,000.',
  ]);
  expect(document.notes.map((note) => note.map(line))).toEqual([
    ['Counted on the last day of March, without the online shop.'],
  ]);
  expect(document.places.get('plan')).toBe('plan');
  const url = await document.pictures.get('word/media/shops.png');
  expect(url).toStartWith('blob:');
  expect(await document.pictures.get('word/media/shops.png')).toBe(url);
  document.pictures.close();
});

test('a Japanese file keeps its readings and its numbers', async () => {
  const { blocks } = await openDocument(JAPANESE_DOCUMENT);
  expect(blocks.map(line)).toEqual([
    'h1 会員規約',
    'この規約は、揃(そろ)えの会の会員に適用します。',
    'li0 第一条 会員は、いつでも退会できます。',
    'li0 第二条 会費は、毎月末日までに支払います。',
    '令和8年4月1日',
  ]);
  expect(blocks.map((block) => (block.type === 'paragraph' ? block.align : ''))).toEqual([
    'center',
    undefined,
    undefined,
    undefined,
    'end',
  ]);
});

describe('text', () => {
  test('pieces with the same look are one, and what stands between them is kept', async () => {
    const { blocks } = await openDocument(
      sampleDocx({
        body: p(
          `${r('a', '<w:b/>')}${r('b', '<w:b/>')}${r('c')}<w:r><w:tab/><w:br/><w:t> d </w:t><w:noBreakHyphen/><w:softHyphen/><w:sym w:char="F0FC"/><w:sym w:char="x"/></w:r>${r('hidden', '<w:vanish/>')}<w:r><w:instrText>PAGE</w:instrText></w:r>`,
        ),
      }),
    );
    const [first] = blocks as Paragraph[];
    expect(first?.children).toEqual([
      { type: 'text', text: 'ab', look: { bold: true } },
      { type: 'text', text: 'c', look: {} },
      { type: 'tab' },
      { type: 'break' },
      { type: 'text', text: 'd\u2011\u00AD✓', look: {} },
    ]);
  });

  test('the look comes from the file, the styles and the run, in this order', async () => {
    const { blocks } = await openDocument(
      sampleDocx({
        styles: `<w:docDefaults><w:rPrDefault><w:rPr><w:sz w:val="24"/><w:i/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="N"><w:name w:val="Normal"/><w:pPr><w:jc w:val="both"/></w:pPr></w:style><w:style w:type="paragraph" w:styleId="Q"><w:basedOn w:val="Q2"/><w:rPr><w:color w:val="00FF00"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Q2"><w:basedOn w:val="Q"/><w:rPr><w:b/></w:rPr></w:style><w:style w:type="character" w:styleId="C"><w:rPr><w:u w:val="single"/></w:rPr></w:style>`,
        body: `${p(r('a'))}${p(
          r(
            'b',
            '<w:rStyle w:val="C"/><w:i w:val="0"/><w:vertAlign w:val="superscript"/><w:shd w:fill="FFEE00"/><w:dstrike/><w:caps/>',
          ),
          '<w:pStyle w:val="Q"/><w:shd w:fill="auto"/><w:ind w:left="1440"/>',
        )}`,
      }),
    );
    expect(blocks).toMatchObject([
      { align: 'justify', children: [{ look: { size: 16, italic: true } }] },
      {
        indent: 96,
        children: [
          {
            look: {
              size: 16,
              italic: false,
              bold: true,
              color: '#00ff00',
              underline: true,
              shift: 'super',
              fill: '#ffee00',
              strike: true,
              caps: true,
            },
          },
        ],
      },
    ]);
  });

  test('a formula is a line of text that keeps its sense', async () => {
    const t = (text: string): string => `<m:r><m:t>${text}</m:t></m:r>`;
    const e = (name: string, inner: string): string => `<m:${name}>${inner}</m:${name}>`;
    const math = [
      e('f', e('num', t('a+b')) + e('den', t('2'))),
      e('sSup', e('e', t('x')) + e('sup', t('2'))),
      e('sSub', e('e', t('x')) + e('sub', t('i'))),
      e('sSubSup', e('e', t('x')) + e('sub', t('i')) + e('sup', t('2'))),
      e('rad', e('deg', t('3')) + e('e', t('x+1'))),
      e('rad', e('deg', '') + e('e', t('x'))),
      `<m:nary><m:naryPr><m:chr m:val="∑"/></m:naryPr>${e('sub', t('i=1'))}${e('sup', t('n'))}${e('e', t('i'))}</m:nary>`,
      e('nary', e('e', t('x'))),
      `<m:d><m:dPr><m:begChr m:val="["/><m:endChr m:val="]"/></m:dPr>${e('e', t('a'))}${e('e', t('b'))}</m:d>`,
      e('d', e('e', t('c'))),
    ];
    expect(
      await lines({ body: math.map((inner) => p(`<m:oMath>${inner}</m:oMath>`)).join('') }),
    ).toEqual([
      '(a+b)/2',
      'x^2',
      'x_i',
      'x_i^2',
      '3√(x+1)',
      '√x',
      '∑_(i=1)^n i',
      '∫ x',
      '[a, b]',
      '(c)',
    ]);
  });
});

describe('blocks', () => {
  test('headings go by the outline, six deep, and empty ones are none', async () => {
    const levels = [0, 5, 8, 9].map((at) => p(r(`${at}`), `<w:outlineLvl w:val="${at}"/>`));
    expect(
      await lines({ body: `${levels.join('')}${p('', '<w:outlineLvl w:val="0"/>')}` }),
    ).toEqual(['h1 0', 'h6 5', 'h6 8', '9', '']);
  });

  test('pages end with a line, also where the paragraph holds nothing else', async () => {
    const br = '<w:r><w:br w:type="page"/></w:r>';
    expect(
      await lines({
        body: `${p(r('a') + br)}${p(br)}${p(r('b'), '<w:pageBreakBefore/>')}${p('', '<w:sectPr/>')}<w:sectPr/>`,
      }),
    ).toEqual(['a', '---', '---', '---', 'b', '---']);
  });

  test('cells are merged over columns and rows', async () => {
    const tc = (text: string, about = ''): string =>
      `<w:tc><w:tcPr>${about}</w:tcPr>${p(r(text))}</w:tc>`;
    const [start, on] = ['<w:vMerge w:val="restart"/>', '<w:vMerge/>'];
    const table = `<w:tbl><w:tblPr/><w:tr>${tc('a', start)}${tc('b', '<w:gridSpan w:val="2"/><w:tcBorders><w:top w:val="nil"/></w:tcBorders>')}</w:tr><w:tr>${tc('', on)}${tc('c')}<w:sdt><w:sdtContent>${tc('d', '<w:shd w:fill="AABBCC"/>')}</w:sdtContent></w:sdt></w:tr><w:sdt><w:sdtContent><w:tr>${tc('', on)}${tc('e')}${tc('lost', on)}</w:tr></w:sdtContent></w:sdt></w:tbl>`;
    const { blocks } = await openDocument(sampleDocx({ body: table }));
    expect(blocks.map(line)).toEqual(['1x3:a | 2x1:b || 1x1:c | 1x2:d || 1x1:e']);
    const [found] = blocks as Table[];
    expect(found?.lined).toBe(false);
    expect(found?.rows[1]?.cells[1]?.fill).toBe('#aabbcc');
  });

  test('a table has lines when it, its style or a cell draws one', async () => {
    const of = async (about: string, cell = ''): Promise<boolean | undefined> => {
      const { blocks } = await openDocument(
        sampleDocx({
          styles: `<w:style w:type="table" w:styleId="G"><w:tblPr><w:tblBorders><w:top w:val="single"/></w:tblBorders></w:tblPr></w:style>`,
          body: `<w:tbl><w:tblPr>${about}</w:tblPr><w:tr><w:tc><w:tcPr>${cell}</w:tcPr>${p('')}</w:tc></w:tr></w:tbl>`,
        }),
      );
      return blocks[0]?.type === 'table' ? blocks[0].lined : undefined;
    };
    expect(await of('')).toBe(false);
    expect(await of('<w:tblStyle w:val="G"/>')).toBe(true);
    expect(
      await of('<w:tblStyle w:val="G"/><w:tblBorders><w:top w:val="none"/></w:tblBorders>'),
    ).toBe(false);
    expect(await of('', '<w:tcBorders><w:top w:val="single"/></w:tcBorders>')).toBe(true);
  });

  test('what is wrapped around blocks and text is looked through', async () => {
    const alternate = (inner: string): string =>
      `<mc:AlternateContent><mc:Choice>${inner}</mc:Choice><mc:Fallback>${p(r('old'))}</mc:Fallback></mc:AlternateContent>`;
    expect(
      await lines({
        body: `<w:sdt><w:sdtContent>${p(`<w:sdt><w:sdtContent>${r('a')}</w:sdtContent></w:sdt>`)}</w:sdtContent></w:sdt>${alternate(p(alternate(r('b'))))}<w:proofErr/>`,
      }),
    ).toEqual(['a', 'b']);
  });

  test('more blocks than the page can hold are cut off, and it says so', async () => {
    const bytes = sampleDocx({ body: p(r('a')).repeat(5) });
    expect(await openDocument(bytes, { most: 3 })).toMatchObject({ isCut: true });
    const { blocks, isCut } = await openDocument(bytes, { most: 5 });
    expect([blocks.length, isCut]).toEqual([5, false]);
  });

  test('a table or a line made to be endless is cut off too', async () => {
    const table = sampleDocx({
      body: `<w:tbl>${'<w:tr><w:tc/><w:tc/></w:tr>'.repeat(50)}</w:tbl>`,
    });
    const cut = await openDocument(table, { most: 2 });
    expect(cut.isCut).toBe(true);
    // Five cells for each block that may be drawn: the rest of the rows are not there
    expect(cut.blocks[0]?.type === 'table' ? cut.blocks[0].rows.length : 0).toBe(5);
    const breaks = sampleDocx({ body: p('<w:r><w:br/></w:r>'.repeat(500)) });
    const { blocks, isCut } = await openDocument(breaks, { most: 2 });
    expect([isCut, blocks[0]?.type === 'paragraph' ? blocks[0].children.length : 0]).toEqual([
      true,
      40,
    ]);
  });
});

test('another kind of file says so', async () => {
  await expect(openDocument(WORKBOOK)).rejects.toMatchObject({ kind: 'invalid' });
});
