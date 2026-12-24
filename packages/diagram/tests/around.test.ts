/** The words in each language, the narrow form of the editor, and the tools and menus of its bar. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../../tests/dom';
import { all, draw, one } from '../../../tests/stage';
import { DiagramEditor } from '../src/diagramEditor';
import { valueOf } from '../src/events';
import { readDrawio } from '../src/file/read';
import { DiagramStyles as StyledPage } from '../src/index';
import type { Diagram } from '../src/model';
import { StyleTag } from '../src/styleTag';
import { percentOf, wordsOf } from '../src/words';
import {
  canvas,
  clear,
  click,
  onScreen,
  open,
  pointer,
  press,
  said,
  shape,
  thing,
} from './editorStage';
import { cells, fileOf, PAIR } from './samples';

setupDom();
let pair: Diagram;
beforeAll(async () => {
  pair = await readDrawio(fileOf(cells(PAIR)));
});
afterEach(clear);

const asides = (): (string | null)[] => all('aside').map((el) => el.getAttribute('aria-label'));
const item = async (name: string, title: string): Promise<void> => {
  await click(name);
  all('button')
    .find((el) => el.textContent.trim() === title)
    ?.click();
  await flush();
};

describe('words', () => {
  test('a field that is gone says nothing', () => {
    expect(valueOf({ currentTarget: null })).toBe('');
  });
  test.each(['en', 'ja', 'zh'])('%s has one for everything', (locale) => {
    const words = wordsOf(locale, { dashes: { solid: '-' } });
    expect(words.dashes.solid).toBe('-');
    expect(words.dashes.dashed).not.toBe('');
    expect(words.pageName(2)).toContain('2');
    expect(words.chosenMany(3)).toContain('3');
    expect(words.found(2, 5)).toMatch(/2.*5|5.*2/u);
    expect(words.found(0, 0)).not.toMatch(/\d/u);
    expect(words.layerName(3)).toContain('3');
    expect(words.corner(2) + words.removeCorner(3)).toMatch(/2.*3/u);
    expect(words.hideLayer('Notes')).toContain('Notes');
    expect(words.lockLayer('Notes')).toContain('Notes');
    const chosen = words.chosen({ name: 'N', text: 'T', at: 1, count: 4 });
    for (const part of ['N', 'T', '1', '4']) expect(chosen).toContain(part);
    expect(words.chosen({ name: 'N', text: '', at: 1, count: 4 })).not.toContain('T');
    const names = Object.keys(wordsOf('en', undefined).shapeNames);
    expect(Object.keys(words.shapeNames).toSorted()).toEqual(names.toSorted());
  });
  test('a scale in a locale that there is not is still a scale', () => {
    expect(percentOf(1.5, 'not a locale')).toBe('150%');
  });
});

test('the styles come with the editor here, and the element for them draws nothing', () => {
  draw(StyledPage, { nonce: 'abc' });
  expect(all('*')).toEqual([]);
});

test('where the build put the CSS in, it is written with the nonce of the page', () => {
  draw(StyleTag, { text: '.soroe-diagram{}', nonce: 'abc' });
  expect(one('style').textContent).toBe('.soroe-diagram{}');
  expect(one('style').getAttribute('nonce')).toBe('abc');
});

test('on a phone the panels are closed, and one takes the place of the other', async () => {
  const { prototype } = HTMLElement;
  prototype.getBoundingClientRect = () => new DOMRect(0, 0, 390, 600);
  draw(DiagramEditor, { label: 'Test', locale: 'en', defaultDiagram: pair });
  await waitFor(() => all('nav').length > 0);
  await flush();
  expect(asides()).toEqual([]);
  await click('Shapes');
  expect(asides()).toEqual(['Shapes']);
  await click('Format');
  expect(asides()).toEqual(['Format']);
  await click('Shapes');
  await click('Cloud');
  expect(asides()).toEqual([]);
  expect(said()).toStartWith('Cloud');
});

describe('the bar', () => {
  test('the hand moves the sheet, and the line tool shows what a line would end at', async () => {
    await open({ diagram: pair });
    await click('Move the view');
    const [before] = onScreen(0, 0);
    pointer('pointerdown', thing('a'), [100, 100]);
    pointer('pointermove', canvas(), [150, 100]);
    pointer('pointerup', canvas(), [150, 100]);
    await flush();
    expect(onScreen(0, 0)[0]).toBeCloseTo(before + 50);
    await click('Draw a line');
    pointer('pointermove', canvas(), onScreen(60, 60));
    await flush();
    expect(all('[data-part="port"]')).toHaveLength(4);
    await click('Select');
    expect(canvas().dataset['tool']).toBe('select');
  });
  test('Save in the menu, and the rest of the order', async () => {
    const kept: Diagram[] = [];
    const editor = await open({ diagram: pair, onSave: (diagram) => void kept.push(diagram) });
    await item('File', 'Save');
    expect(kept).toEqual([pair]);
    await press(thing('a'), 60, 60);
    await item('Order and groups', 'Bring forward');
    await item('Order and groups', 'Send backward');
    await item('Order and groups', 'Bring to front');
    expect(editor.edits()).toBe(3);
  });
  test('the look of a text: slanted, under a line, and a color', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('a'), 60, 60);
    one('section[aria-label="Look"] [aria-label="Green"]').click();
    await flush();
    expect(shape(editor.now(), 'a').look.fill).toBe('#1e7a3c');
    await click('Italic');
    await click('Underline');
    expect(shape(editor.now(), 'a').textLook).toMatchObject({ italic: true, underline: true });
    one('section[aria-label="Text"] [aria-label="Red"]').click();
    await flush();
    expect(shape(editor.now(), 'a').textLook.color).toBe('#c0303d');
  });
});
