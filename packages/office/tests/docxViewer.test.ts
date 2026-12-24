/** The Word viewer as it is drawn: the document, its links and notes, and what it says when there is none. */
import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test';

import { waitFor } from '../../../tests/dom';
import { all, clear, draw, named, one } from '../../../tests/stage';
import { jsx } from '../../../vendor/preact';
import { DOCUMENT, JAPANESE_DOCUMENT } from '../../ui-catalog/stories/office/files';
import { sampleDocx } from '../../ui-catalog/stories/office/samples';
import type { DocxViewerProps } from '../src/docxViewer';
import type { OfficeError } from '../src/errors';
import type { OfficeStylesProps } from '../src/officeStyles';
import { DocxViewer, OfficeStyles, settled, StyleTag, UiProvider } from './drawn';
import { p, r } from './wordLines';

afterEach(clear);

async function show(props: Partial<DocxViewerProps> = {}): Promise<void> {
  draw(DocxViewer, { src: DOCUMENT, label: 'The report', ...props });
  await settled();
}
const texts = (selector: string): string[] => all(selector).map((element) => element.textContent);
const docx = (body: string): Uint8Array<ArrayBuffer> => sampleDocx({ body });

describe('the document', () => {
  test('its headings, lists, table and picture are what they are to a screen reader', async () => {
    const onLoad = mock<() => void>();
    await show({ onLoad });
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(one('section').getAttribute('aria-label')).toBe('The report');
    expect(texts('h1')[0]).toBe('Shops in the first quarter');
    expect(texts('h2, h1').slice(1)).toEqual([
      'What went well',
      'Sales by shop',
      'Plan for spring',
    ]);
    expect(texts('ul > li').slice(0, 2)).toEqual([
      '• The airport shop opened early',
      '➢ It sold most in the mornings',
    ]);
    expect(texts('ul > li').slice(-3)).toEqual([
      '1. Repair the shop at the river',
      'a) Ask for two offers',
      '2. Hire for the summer',
    ]);
    expect(texts('th[scope="col"]')).toEqual(['Shop', 'Sales', 'Change']);
    const picture = one('img');
    expect(picture.getAttribute('alt')).toBe('Two shops side by side');
    expect(picture.getAttribute('src')).toStartWith('blob:');
    // What was struck out in a change is not read as text
    expect(one('.soroe-paper').textContent).not.toContain('$40,000');
  });

  test('each block carries its place in the file, for what points to it from outside', async () => {
    await show({ src: docx(`${p(r('One'))}${p(r('Two'))}`) });
    expect(all('[data-block]').map((block) => block.dataset['block'])).toEqual(['0', '1']);
  });

  test('links to the web open in another tab, and places in the file are gone to', async () => {
    await show();
    const web = all('a').find((link) => link.textContent === 'all numbers');
    expect([web?.getAttribute('target'), web?.getAttribute('rel')]).toEqual([
      '_blank',
      'noopener noreferrer',
    ]);
    const before = location.href;
    const plan = all('a').find((link) => link.textContent === 'plan');
    plan?.click();
    expect(document.activeElement?.textContent).toBe('Plan for spring');
    expect(location.href).toBe(before);
  });

  test('the sign of a note goes to the note, and the note back to the text', async () => {
    await show();
    named('Note 1').click();
    expect(document.activeElement?.tagName).toBe('LI');
    expect(document.activeElement?.textContent).toContain('Counted on the last day of March');
    named('Back to the text of note 1').click();
    expect(document.activeElement).toBe(named('Note 1'));
  });

  test('two viewers on a page keep to their own places', async () => {
    const both = (): unknown => [
      jsx(DocxViewer, { src: DOCUMENT, label: 'First' }),
      jsx(DocxViewer, { src: DOCUMENT, label: 'Second' }),
    ];
    draw(both as never, {});
    await settled();
    const ids = all('[id]').map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    one('[aria-label="Second"] [aria-label="Note 1"]').click();
    expect(named('Second').contains(document.activeElement)).toBe(true);
  });

  test('bold, colors, marks and raised text look as in the file', async () => {
    const body = p(
      [
        r('bold', '<w:b/>'),
        r('light', '<w:b w:val="0"/><w:i/>'),
        r('red', '<w:color w:val="C00000"/><w:highlight w:val="yellow"/><w:caps/>'),
        r('gone', '<w:strike/><w:u w:val="single"/>'),
        r('2', '<w:vertAlign w:val="superscript"/>'),
        r('n', '<w:vertAlign w:val="subscript"/>'),
      ].join(''),
      '<w:jc w:val="center"/><w:shd w:val="clear" w:fill="EEEEEE"/>',
    );
    await show({ src: docx(body) });
    const [paragraph] = all('p.soroe-paragraph');
    expect(paragraph?.style.textAlign).toBe('center');
    expect(paragraph?.style.backgroundColor).not.toBe('');
    const [bold, light, red, gone] = [...(paragraph?.querySelectorAll('span') ?? [])];
    expect(bold?.style.fontWeight).toBe('700');
    expect(light?.style.fontStyle).toBe('italic');
    expect(red?.style.color).not.toBe('');
    expect(red?.style.textTransform).toBe('uppercase');
    expect(gone?.style.textDecoration).toBe('underline line-through');
    expect([texts('sup'), texts('sub')]).toEqual([['2'], ['n']]);
  });

  test('ruby stands over its base', async () => {
    await show({ src: JAPANESE_DOCUMENT, locale: 'ja' });
    expect(texts('ruby')).toEqual(['揃そろ']);
    expect(texts('rt')).toEqual(['そろ']);
    expect(texts('li')[0]).toBe('第一条 会員は、いつでも退会できます。');
  });

  test('what cannot be shown says so in its place', async () => {
    const drawing = (inner: string, alt: string): string =>
      p(
        `<w:r><w:drawing><wp:inline><wp:extent cx="952500" cy="952500"/><wp:docPr id="1" name="x" descr="${alt}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart">${inner}</a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`,
      );
    await show({
      src: docx(
        `${drawing('<pic:pic><pic:blipFill><a:blip r:embed="none"/></pic:blipFill></pic:pic>', 'The shop')}${drawing('<c:chart xmlns:c="x"/>', '')}`,
      ),
    });
    expect(texts('.soroe-missing')).toEqual([
      'A picture that cannot be shown here: The shop',
      'A chart or a drawing that cannot be shown here',
    ]);
  });

  test('the memory of the pictures is given back when the viewer goes', async () => {
    const revoke = spyOn(URL, 'revokeObjectURL');
    await show();
    const src = one('img').getAttribute('src') ?? '';
    clear();
    await waitFor(() => revoke.mock.calls.flat().includes(src));
    revoke.mockRestore();
  });
});

describe('without a document', () => {
  test('it says that the file is on its way, and the button waits', async () => {
    const answer = Promise.withResolvers<Response>();
    const fetching = spyOn(globalThis, 'fetch').mockReturnValue(answer.promise);
    draw(DocxViewer, { src: 'files/report.docx', label: 'The report', download: true });
    await Bun.sleep(60);
    expect(one('section').getAttribute('aria-busy')).toBe('true');
    expect(one('[role="status"]').textContent).toBe('Loading the file…');
    expect((named('Download') as HTMLButtonElement).disabled).toBe(true);
    answer.resolve(new Response(DOCUMENT));
    await settled();
    expect(one('[role="status"]').textContent).toBe('');
    expect((named('Download') as HTMLButtonElement).disabled).toBe(false);
    fetching.mockRestore();
  });

  test('a file that is missing can be tried again', async () => {
    const onError = mock<(error: OfficeError) => void>();
    const fetching = spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('', { status: 404 }),
    );
    await show({ src: 'files/report.docx', onError });
    expect(one('[role="status"]').textContent).toBe('The file was not found.');
    expect(onError.mock.calls.map(([{ kind }]) => kind)).toEqual(['missing']);
    fetching.mockResolvedValue(new Response(DOCUMENT));
    all('button')
      .find(({ textContent }) => textContent === 'Try again')
      ?.click();
    await settled();
    expect(texts('h1')[0]).toBe('Shops in the first quarter');
    fetching.mockRestore();
  });

  test('a damaged file has no button: the same try would fail the same way', async () => {
    await show({ src: new Uint8Array([1, 2, 3]) });
    expect(one('[role="status"]').textContent).toBe(
      'This file is damaged, or it is of another kind.',
    );
    expect(all('button')).toHaveLength(0);
  });

  test('the words are those of the provider, of the viewer, or the app’s own', async () => {
    const broken = new Uint8Array([1, 2, 3]);
    draw(UiProvider, {
      locale: 'zh-CN',
      children: jsx(DocxViewer, { src: broken, label: '报告', download: true }),
    });
    await settled();
    expect(named('下载').tagName).toBe('BUTTON');
    await show({ src: broken, locale: 'ja' });
    expect(one('[role="status"]').textContent).toBe(
      'ファイルが壊れているか、別の種類のファイルです。',
    );
    await show({ src: broken, words: { errors: { invalid: 'Ask the shop.' } } });
    expect(one('[role="status"]').textContent).toBe('Ask the shop.');
  });
});

test('the button saves the file under the name it is given', async () => {
  const saved: string[] = [];
  const press = spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click(
    this: HTMLAnchorElement,
  ) {
    saved.push(this.download);
  });
  await show({ download: 'report.docx' });
  named('Download').click();
  press.mockRestore();
  expect(saved).toEqual(['report.docx']);
});

describe('the styles for a server without a bundler', () => {
  test('OfficeStyles draws nothing here, where the viewers import their CSS', () => {
    draw<OfficeStylesProps>(OfficeStyles, {});
    expect(all('style')).toHaveLength(0);
  });

  test('a style tag with the CSS and the nonce, where the build put the CSS in', () => {
    draw(StyleTag, { text: '.soroe-paper{}', nonce: 'abc' });
    expect(one('style').textContent).toBe('.soroe-paper{}');
    expect(one('style').getAttribute('nonce')).toBe('abc');
  });
});
