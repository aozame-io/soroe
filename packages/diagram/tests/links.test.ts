/** Links, tooltips and data of things: in files, in the panel, and on a drawing that is only looked at. */
import { afterEach, describe, expect, spyOn, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { drawSvg } from '../src/draw/svg';
import { patched } from '../src/editor/edits';
import { readDiagram, writeDiagram } from '../src/file/open';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import type { About, Diagram, Thing } from '../src/model';
import {
  canvas,
  clear,
  click,
  key,
  open,
  pointer,
  press,
  said,
  thing,
  thingsOf,
} from './editorStage';
import { BOX, cells, fileOf, vertex } from './samples';

setupDom();
afterEach(clear);

const carried = (id: string, attrs: string, style = 'html=1;', place = BOX, parent = '1'): string =>
  `<object id="${id}" ${attrs}><mxCell style="${style}" vertex="1" parent="${parent}"><mxGeometry ${place} as="geometry"/></mxCell></object>`;
const LINE = `<object id="l" label="%kind%" kind="calls" placeholders="1" tooltip="A line" link="b.example"><mxCell style="html=1;" edge="1" parent="1" source="a" target="b"><mxGeometry relative="1" as="geometry"/></mxCell></object>`;
const FAR = 'x="300" y="0" width="120" height="60"';
const file = fileOf(
  cells(
    carried(
      'a',
      'label="%name%: %owner% %%name% %nobody% 5%" name="Shop" owner="Mika" placeholders="1" tooltip="by %owner%" link="https://a.example/?q=1&amp;r=2" tags="x"',
    ) +
      vertex('b', 'Next page', 'html=1;', FAR) +
      LINE,
  ),
  cells(vertex('z', 'There', 'html=1;', BOX)),
);
const drawing = await readDrawio(file);
const find = (diagram: Diagram, id: string): Thing => {
  const found = thingsOf(diagram).find((one_) => one_.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};
const SCRIPT = ['javascript', 'alert(1)'].join(':');
const changed = (id: string, change: About): Diagram => ({
  ...drawing,
  pages: drawing.pages.map((page) => patched(page, [id], (one_) => ({ ...one_, ...change }))),
});
const shown = (): (string | undefined)[] =>
  all('[data-thing]').map((one_) => one_.dataset['thing']);
const textIn = (svg: string): string[] =>
  Array.from(svg.matchAll(/<text.*?<\/text>/gsu), ([text]) => text.replaceAll(/<[^>]*>/gu, ''));

describe('in a file', () => {
  test('the attributes of an object are read, and those we do not know are left out', () => {
    expect(find(drawing, 'a')).toMatchObject({
      link: 'https://a.example/?q=1&r=2',
      tooltip: 'by %owner%',
      data: [
        { name: 'name', value: 'Shop' },
        { name: 'owner', value: 'Mika' },
      ],
      placeholders: true,
    });
    expect(find(drawing, 'b').data).toBeUndefined();
  });
  test('a file that was not edited stays as it is', () => {
    expect(writeDrawio(drawing).replaceAll('\n', '')).toBe(file);
  });
  test('a plain cell with data is written in an object, which has its text and its id', () => {
    const text = writeDrawio(
      changed('b', { link: 'data:page/id,p1', data: [{ name: 'cost', value: '<5>' }] }),
    );
    expect(text).toContain(
      `<object label="Next page" link="data:page/id,p1" cost="&lt;5&gt;" id="b"><mxCell style="html=1;" vertex="1" parent="1">`,
    );
  });
  test('what is taken away is gone from the file, and the rest stays', () => {
    const text = writeDrawio(
      changed('a', {
        link: undefined,
        placeholders: false,
        data: [{ name: 'owner', value: 'Ren' }],
      }),
    );
    const [object = ''] = /<object id="a".*?>/u.exec(text) ?? [];
    expect(object).toContain('tags="x"');
    expect(object).toContain('owner="Ren"');
    expect(object).not.toMatch(/ (?:name|link|placeholders)=/u);
  });
  test('our own form has them too, and refuses what no file can hold', async () => {
    const own = writeDiagram(drawing, 'json');
    expect(thingsOf(await readDiagram(own))).toEqual([...thingsOf(drawing)]);
    const plain = '"data":[["name","Shop"],["owner","Mika"]]';
    expect(own).toContain(plain);
  });
  test.each([
    '[["a b","1"]]',
    '[["a"]]',
    '[["a","1","2"]]',
    '[["a","1"],["a","2"]]',
    '[["id","1"]]',
  ])('data that no file can hold is refused: %s', async (bad) => {
    const own = writeDiagram(drawing, 'json').replace(/"data":\[\[.*?\]\]/u, `"data":${bad}`);
    await expect(readDiagram(own)).rejects.toThrow('data');
  });
});

describe('drawn', () => {
  test('the data stands in place of the names in the text', () => {
    const svg = drawSvg(drawing);
    expect(textIn(svg).join(' ')).toContain('Shop: Mika %name% %nobody% 5%');
    expect(textIn(svg)).toContain('calls');
    expect(svg).toContain('<title>by Mika</title>');
    expect(svg).toContain('<title>A line</title>');
  });
  test('without a tooltip the editor shows the data, which a picture does not tell', async () => {
    const known = changed('b', {
      data: [
        { name: 'cost', value: '5' },
        { name: 'per', value: 'day' },
      ],
    });
    expect(drawSvg(known)).not.toContain('cost');
    await open({ diagram: known });
    expect(thing('b').querySelector('title')?.textContent).toBe('cost: 5\nper: day');
  });
  test('data comes from what a shape lies in, and the name of the page from the page', async () => {
    const inside = await readDrawio(
      fileOf(
        cells(
          carried('box', 'label="" owner="Mika"', 'html=1;container=1;') +
            carried('in', 'label="%owner% on %page%" placeholders="1"', 'html=1;', BOX, 'box'),
        ),
      ),
    );
    expect(textIn(drawSvg(inside)).join(' ')).toContain('Mika on Page 1');
  });
  test('a picture has the links that may be opened', () => {
    const hrefs = Array.from(drawSvg(drawing).matchAll(/<a href="([^"]*)"/gu), ([, href]) => href);
    expect(hrefs).toEqual(['https://a.example/?q=1&amp;r=2', 'https://b.example/']);
    for (const link of [SCRIPT, 'data:page/id,p1', 'file:///etc/passwd', 'some words'])
      expect(drawSvg(changed('b', { link })).match(/<a /gu)).toHaveLength(2);
  });
});

describe('looked at only', () => {
  const visits = () => spyOn(globalThis, 'open').mockImplementation(() => null);
  test('a click opens the address in a window that knows nothing of this one', async () => {
    const opened = visits();
    await open({ diagram: drawing, readOnly: true });
    await press(thing('a'), 60, 30);
    expect(opened.mock.calls).toEqual([
      ['https://a.example/?q=1&r=2', '_blank', 'noopener,noreferrer'],
    ]);
    opened.mockRestore();
  });
  test('an address that may not be opened is not', async () => {
    const opened = visits();
    await open({ diagram: changed('a', { link: SCRIPT }), readOnly: true });
    await press(thing('a'), 60, 30);
    expect(opened).not.toHaveBeenCalled();
    expect(said()).not.toContain('has a link');
    opened.mockRestore();
  });
  test('while the drawing is edited, a click only chooses', async () => {
    const opened = visits();
    await open({ diagram: drawing });
    await press(thing('a'), 60, 30);
    expect(opened).not.toHaveBeenCalled();
    expect(said()).toEndWith('has a link');
    opened.mockRestore();
  });
  test('a link to a page shows it, also by the keyboard', async () => {
    await open({ diagram: changed('b', { link: 'data:page/id,p1' }), readOnly: true });
    canvas().focus();
    await key('Enter');
    await key('Tab');
    await key('Enter');
    expect(shown()).toEqual(['z']);
  });
  test('the pointer shows what can be clicked', async () => {
    await open({ diagram: drawing, readOnly: true });
    pointer('pointermove', thing('a'), [10, 10]);
    expect(canvas().matches('[data-link]')).toBe(true);
    pointer('pointermove', thing('b'), [10, 10]);
    expect(canvas().matches('[data-link]')).toBe(false);
  });
});

describe('in the panel', () => {
  const field = (label: string): HTMLInputElement | HTMLTextAreaElement => {
    const row = all('label').find((one_) => one_.querySelector('span')?.textContent === label);
    const found = row?.querySelector('input,textarea') ?? all(`[aria-label="${label}"]`).at(0);
    if (found instanceof HTMLInputElement || found instanceof HTMLTextAreaElement) return found;
    throw new Error(`no field ${label}`);
  };
  const write = async (label: string, text: string): Promise<void> => {
    const into = field(label);
    into.value = text;
    into.dispatchEvent(new Event('input', { bubbles: true }));
    await flush();
  };

  test('a link and a tooltip are typed, opened and taken away', async () => {
    const opened = spyOn(globalThis, 'open').mockImplementation(() => null);
    const editor = await open({ diagram: drawing });
    await press(thing('b'), 360, 30);
    await write('Link', 'c.example/way');
    await write('Tooltip', 'One\nTwo');
    expect(find(editor.now(), 'b')).toMatchObject({ link: 'c.example/way', tooltip: 'One\nTwo' });
    await click('Open the link');
    expect(opened.mock.calls[0]?.[0]).toBe('https://c.example/way');
    opened.mockRestore();
    await write('Link', SCRIPT);
    expect(document.body.textContent).toContain('Only http, https and mailto links');
    expect(all('[aria-label="Open the link"]')).toHaveLength(0);
    await write('Link', '');
    await write('Tooltip', '');
    expect(find(editor.now(), 'b')).toMatchObject({ link: undefined, tooltip: undefined });
  });
  test('a link goes to another page', async () => {
    const editor = await open({ diagram: drawing });
    await press(thing('b'), 360, 30);
    const list = one('section[aria-label="Link and data"] select');
    if (!(list instanceof HTMLSelectElement)) throw new Error('no list');
    list.value = 'data:page/id,p1';
    list.dispatchEvent(new Event('change', { bubbles: true }));
    await flush();
    expect(find(editor.now(), 'b').link).toBe('data:page/id,p1');
    await click('Open the link');
    expect(shown()).toEqual(['z']);
  });
  test('data is added, written, filled in and deleted', async () => {
    const editor = await open({ diagram: drawing });
    await press(thing('b'), 360, 30);
    await write('Name of the new value', 'two words');
    await click('Add a value');
    expect(document.body.textContent).toContain('A name is new');
    await write('Name of the new value', 'cost');
    field('Name of the new value').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
    await flush();
    await write('cost', '5');
    expect(find(editor.now(), 'b').data).toEqual([{ name: 'cost', value: '5' }]);
    await click('Delete cost');
    expect(find(editor.now(), 'b').data).toBeUndefined();
  });
  test.each([
    ['ja', '値を追加', 'costを削除'],
    ['zh', '添加值', '删除 cost'],
  ])('in the words of %s', async (locale, add, remove) => {
    await open({ diagram: drawing, locale });
    await press(thing('b'), 360, 30);
    await write(locale === 'ja' ? '新しい値の名前' : '新值的名称', 'cost');
    await click(add);
    await click(remove);
    expect(all('input[aria-label]')).not.toHaveLength(0);
  });
  test('the same data in the text of a shape in a container is drawn anew', async () => {
    const editor = await open({ diagram: drawing });
    await press(thing('a'), 60, 30);
    expect(thing('a').textContent).toContain('Shop: Mika');
    await write('owner', 'Ren');
    expect(thing('a').textContent).toContain('Shop: Ren');
    const box = all('section[aria-label="Link and data"] input[type="checkbox"]').at(0);
    if (!(box instanceof HTMLInputElement)) throw new Error('no box');
    box.click();
    await flush();
    expect(find(editor.now(), 'a').placeholders).toBe(false);
    expect(thing('a').textContent).toContain('%owner%');
  });
});
