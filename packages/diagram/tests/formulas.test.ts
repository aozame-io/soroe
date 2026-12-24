/** Formulas in the texts: where they stand, how they are drawn, and what the editor does with them. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { mark } from '../src/canvas/marks';
import { splitAtFormulas, type Formulas } from '../src/draw/formulas';
import { drawSvg } from '../src/draw/svg';
import { broken, heightOf, withFormulas, type TextLine } from '../src/draw/text';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import { mathjax } from '../src/math/mathjax';
import { TEXT_LOOK, type Diagram } from '../src/model';
import { printed } from '../src/printing';
import { clear, open } from './editorStage';
import { BOX, cells, fileOf, vertex } from './samples';

setupDom();
afterEach(clear);

/** Each letter is as wide as half the size, and each formula two sizes wide and three high. */
const boxes: Formulas = (source) =>
  source === 'wrong'
    ? undefined
    : { width: 2000, up: 2000, down: 1000, marks: [mark('path', { d: source })] };
const measure = withFormulas((text, { size }) => (text.length * size) / 2, boxes);
const look = { ...TEXT_LOOK, size: 10 };
const lines = (text: string, width?: number): TextLine[] =>
  broken([{ text }], look, measure, width);
const texts = (some: readonly TextLine[]): string[][] =>
  some.map(({ pieces }) => pieces.map(({ text }) => text));

const withText = (text: string, style = ''): Promise<Diagram> =>
  readDrawio(fileOf(cells(vertex('a', text, `whiteSpace=wrap;html=1;${style}`, BOX))));
const withoutMath = (diagram: Diagram): Diagram => {
  const [page] = diagram.pages;
  return { ...diagram, pages: page === undefined ? [] : [{ ...page, math: undefined }] };
};
const E = String.raw`\(mc^2\)`;

describe('a text with formulas', () => {
  test('has them in the line, and a block on a line of its own', () => {
    expect(texts(lines(`a ${E} b`))).toEqual([['a ', E, ' b']]);
    expect(texts(lines('a $$x$$ b'))).toEqual([['a'], ['$$x$$'], [' b']]);
    expect(texts(lines('$$x$$$$y$$'))).toEqual([['$$x$$'], ['$$y$$']]);
    expect(texts(lines('$$x$$\nb'))).toEqual([['$$x$$'], ['b']]);
  });
  test('is broken before a formula that has no room, never in it', () => {
    expect(texts(lines(`aaaa ${E} bb`, 40))).toEqual([['aaaa'], [E, ' bb']]);
    expect(texts(lines(E, 5))).toEqual([[E]]);
  });
  test('has higher lines where a formula is higher than the letters', () => {
    const [first, second] = lines(`a\n${E}`);
    expect(first).toMatchObject({ width: 5, height: 12 });
    expect(second).toMatchObject({ width: 20, height: 32, base: 21 });
    expect(heightOf(lines(`a\n${E}`))).toBe(44);
  });
  test('keeps what is no formula, and what cannot be read', () => {
    expect(texts(lines('5$ and $$wrong$$ `'))).toEqual([['5$ and $$wrong$$ `']]);
  });
  test('is looked through once, however many signs are never closed', () => {
    const long = String.raw`\(`.repeat(200_000);
    const start = performance.now();
    expect(splitAtFormulas(long)).toEqual([long]);
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

describe('a picture', () => {
  test('has the formula in the color and size of the text, and its source for a screen reader', async () => {
    const diagram = await withText(`E is ${E}`, 'fontColor=#ff0000;fontSize=20;');
    const svg = drawSvg(diagram, { formulas: boxes });
    expect(svg).toMatch(/<g transform="translate\([^"]* scale\(0\.02\)" fill="#ff0000"/u);
    expect(svg).toContain(`role="img" aria-label="${E}"><path d="mc^2"`);
    expect(svg).toContain('>E is </');
    expect(printed(diagram, 'plan', boxes)).toContain('role="img"');
  });
  test('has the text as it is written without what draws them, and where the page has none', async () => {
    const diagram = await withText(E);
    expect(drawSvg(diagram)).toContain(`>${E}</`);
    const plain = withoutMath(diagram);
    expect(drawSvg(plain, { formulas: boxes })).toContain(`>${E}</`);
  });
  test('is as large as the formulas need', async () => {
    const diagram = await withText('$$x$$', 'fontSize=100;');
    const heightIn = (svg: string): number => Number(/ height="(?<h>[\d.]+)"/u.exec(svg)?.[1]);
    expect(heightIn(drawSvg(diagram, { formulas: boxes }))).toBeGreaterThan(300);
  });
});

test('whether a page has formulas is in the file', async () => {
  const diagram = await withText(E);
  expect(diagram.pages[0]?.math).toBe(true);
  expect(writeDrawio(diagram)).toContain(' math="1"');
  const off = withoutMath(diagram);
  const text = writeDrawio(off);
  expect(text).toContain(' math="0"');
  const again = await readDrawio(text);
  expect(again.pages[0]?.math).toBeUndefined();
});

describe('MathJax', () => {
  test('draws TeX and AsciiMath with nothing but shapes', async () => {
    const formulas = await mathjax();
    const line = formulas('x^2', 'line');
    expect(line?.width).toBeCloseTo(1008.6, 0);
    expect(JSON.stringify(line?.marks)).toContain('"tag":"path"');
    const block = formulas(String.raw`\sum_{i=1}^n i`, 'block');
    const ascii = formulas('sum_(i=1)^n i', 'ascii');
    expect(ascii?.width).toBeCloseTo(block?.width ?? 0, 0);
    expect(formulas('x^2', 'line')).toBe(line);
  });
  test('draws frames as lines, and letters it has no shape for as text', async () => {
    const formulas = await mathjax();
    const boxed = JSON.stringify(formulas(String.raw`\boxed{x}`, 'line')?.marks);
    expect(boxed).toMatch(/"tag":"rect"[^}]*"stroke-width":60,"fill":"none"/u);
    expect(JSON.stringify(formulas(String.raw`\text{面積}`, 'line')?.marks)).toContain('面');
  });
  test('gives nothing for what it cannot read, or must not', async () => {
    const formulas = await mathjax();
    for (const source of [
      String.raw`\frac{a`,
      String.raw`\href{https://example.com}{x}`,
      String.raw`\newcommand{\x}{y}`,
    ])
      expect(formulas(source, 'line')).toBeUndefined();
  });
  test('draws a formula the same whatever was drawn before it', async () => {
    const formulas = await mathjax();
    expect(formulas(String.raw`E=mc^2 \tag{1}\label{e}`, 'block')).toBeDefined();
    expect(formulas(String.raw`mc^3 \label{e}`, 'block')).toBeDefined();
    expect(formulas(String.raw`\DeclareMathOperator{\foo}{foo}\foo x`, 'line')).toBeDefined();
    expect(formulas(String.raw`\foo y`, 'line')).toBeUndefined();
  });
});

describe('the editor', () => {
  const drawn = (): number => all('[data-thing] [role="img"]').length;
  const choice = (): HTMLInputElement | undefined =>
    all('label')
      .find((label) => label.textContent.trim() === 'Formulas')
      ?.querySelector('input') ?? undefined;

  test('loads what draws them with a page that has some, and turns them off and on', async () => {
    let loads = 0;
    const { now } = await open({
      defaultDiagram: await withText(E),
      formulas: () => {
        loads += 1;
        return Promise.resolve(boxes);
      },
    });
    await waitFor(() => drawn() === 1);
    choice()?.click();
    await waitFor(() => drawn() === 0);
    expect(now().pages[0]?.math).toBeUndefined();
    choice()?.click();
    await waitFor(() => drawn() === 1);
    expect(now().pages[0]?.math).toBe(true);
    expect(loads).toBeLessThan(3);
  });
  test('loads nothing for a page without any', async () => {
    const diagram = await readDrawio(
      fileOf(cells(vertex('a', E, 'html=1;', BOX)).replace(' math="1"', '')),
    );
    let loads = 0;
    await open({
      defaultDiagram: diagram,
      formulas: () => {
        loads += 1;
        return Promise.resolve(boxes);
      },
    });
    await flush();
    expect(loads).toBe(0);
    expect(choice()?.checked).toBe(false);
  });
  test('says so when they cannot be loaded, and shows the text', async () => {
    await open({
      defaultDiagram: await withText(E),
      formulas: () => Promise.reject(new Error('no network')),
    });
    await waitFor(() => all('[role="alert"]').length > 0);
    expect(one('[role="alert"]').textContent).toContain('The formulas could not be loaded');
    expect(drawn()).toBe(0);
  });
  test('has no choice without what draws them', async () => {
    await open({ defaultDiagram: await withText(E) });
    expect(choice()).toBeUndefined();
  });
});
