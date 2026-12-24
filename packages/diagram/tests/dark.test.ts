/** The colors of a drawing on dark paper. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all } from '../../../tests/stage';
import { darkOf, DARK_PAPER, isDarkPage, paperStyle } from '../src/draw/dark';
import { drawSvg } from '../src/draw/svg';
import { patched } from '../src/editor/edits';
import { readDrawio } from '../src/file/read';
import type { Diagram } from '../src/model';
import { canvas, clear, inked, open, thing } from './editorStage';
import { BOX, cells, fileOf, vertex } from './samples';

setupDom();
afterEach(clear);

const fileWith = (style: string): Promise<Diagram> =>
  readDrawio(fileOf(cells(vertex('a', 'One', `html=1;${style}`, BOX))));
const withPage = (diagram: Diagram, background: string | undefined): Diagram => ({
  ...diagram,
  pages: diagram.pages.map((page) => ({ ...page, background })),
});

describe('a color on dark paper', () => {
  test.each([
    ['#ffffff', DARK_PAPER],
    ['#fff', DARK_PAPER],
    ['rgb(255, 255, 255)', DARK_PAPER],
    ['rgba(255, 255, 255, 0.5)', `${DARK_PAPER}80`],
    ['#ffffff80', `${DARK_PAPER}80`],
    ['#000000', '#f0f0f0'],
    // Without a browser that knows its name
    ['lavender', 'lavender'],
  ])('%s is %s', (color, dark) => {
    expect(darkOf(color)).toBe(dark);
  });
  test('the paper of the style sheet is the one of the drawing', async () => {
    const css = await Bun.file(new URL('../src/diagram.module.css', import.meta.url)).text();
    expect(css.match(/light-dark\(#fff, #[\da-f]+\)/gu)?.length).toBeGreaterThan(3);
    expect(css.replaceAll(`light-dark(#fff, ${DARK_PAPER})`, '')).not.toContain('light-dark(#fff');
  });
});

describe('a picture for a dark page', () => {
  test('has the dark colors, and says so only when it is asked for', async () => {
    const diagram = await fileWith('fillColor=#ffffff;strokeColor=#000000;shadow=1;');
    expect(drawSvg(diagram)).toContain('fill="#ffffff" stroke="#000000"');
    const dark = drawSvg(diagram, { theme: 'dark' });
    expect(dark).toContain(`fill="${DARK_PAPER}" stroke="#f0f0f0"`);
    // A shadow is black on every paper
    expect(dark).toContain('fill="#000000" fill-opacity="0.25"');
    expect(dark).not.toContain('light-dark');
  });
  test('has the color of the page turned too, but not one that is given', async () => {
    const diagram = withPage(await fileWith(''), '#ffffff');
    expect(drawSvg(diagram, { theme: 'dark' })).toContain(`height="80" fill="${DARK_PAPER}"/>`);
    expect(drawSvg(diagram, { theme: 'dark', background: '#123456' })).toContain('fill="#123456"');
  });
  test('stays as it is where the page is dark already', async () => {
    const diagram = withPage(await fileWith('strokeColor=#eeeeee;'), '#101010');
    expect(drawSvg(diagram, { theme: 'dark' })).toBe(drawSvg(diagram));
    expect(isDarkPage({ background: '#1f5fbf' })).toBe(true);
    expect(isDarkPage({ background: '#d6e8fb' })).toBe(false);
  });
  test('takes the dark color that the file has, until that one is edited', async () => {
    const diagram = await fileWith(
      'fillColor=light-dark(#ffeeaa,#112233);strokeColor=light-dark(rgb(1, 2, 3),rgb(4, 5, 6));',
    );
    const dark = drawSvg(diagram, { theme: 'dark' });
    expect(dark).toContain('fill="#112233" stroke="rgb(4, 5, 6)"');
    const edited = {
      ...diagram,
      pages: diagram.pages.map((page) =>
        patched(page, ['a'], (one) =>
          one.kind === 'shape' ? { ...one, look: { ...one.look, fill: '#ffffff' } } : one,
        ),
      ),
    };
    expect(drawSvg(edited, { theme: 'dark' })).toContain(`fill="${DARK_PAPER}"`);
  });
  test('a gradient has two dark colors', async () => {
    const dark = drawSvg(await fileWith('fillColor=#ffffff;gradientColor=#000000;'), {
      theme: 'dark',
    });
    expect(dark).toContain(`stop-color="${DARK_PAPER}"`);
    expect(dark).toContain('stop-color="#f0f0f0"');
  });
});

describe('the editor', () => {
  test('has a color for each theme, and the paper goes with it', async () => {
    const diagram = withPage(await fileWith('fillColor=#ffffff;'), '#fbf3c0');
    await open({ diagram });
    const path = thing('a').querySelector('path');
    expect(path?.getAttribute('fill')).toBe(`light-dark(#ffffff, ${DARK_PAPER})`);
    expect(inked(path, 'fill')).toBe('#ffffff');
    expect(canvas().dataset['paper']).toBe('theme');
    expect(canvas().querySelector('svg')?.getAttribute('style')).toBe(
      `background: light-dark(#fbf3c0, ${darkOf('#fbf3c0')})`,
    );
    expect(paperStyle({ background: undefined })).toBeUndefined();
  });
  test('keeps white paper with `paper` or with the check mark', async () => {
    await open({ diagram: await fileWith(''), paper: 'white' });
    expect(canvas().dataset['paper']).toBe('white');
    const check = all('label').find((one) => one.textContent.trim().startsWith('White paper'));
    check?.querySelector('input')?.click();
    await flush();
    await flush();
    expect(canvas().dataset['paper']).toBe('theme');
  });
  test('a page that is dark by itself looks the same in both themes', async () => {
    await open({ diagram: withPage(await fileWith(''), '#000000') });
    expect(canvas().dataset['paper']).toBe('white');
  });
});
