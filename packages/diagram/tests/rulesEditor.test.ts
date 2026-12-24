/** The part of the panel that makes style rules, and the legend. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { readDrawio } from '../src/file/read';
import type { Rule } from '../src/rule';
import { wordsOf } from '../src/words';
import { canvas, clear, click, drag, inked, open, press, thing, thingsOf } from './editorStage';
import { LATE, LOAD, THREE, withRules } from './ruleSamples';
import { cells, fileOf } from './samples';

setupDom();
afterEach(clear);

describe('the editor', () => {
  const field = (name: string, rule = 1): HTMLInputElement | HTMLSelectElement => {
    const row = [
      ...one(`[role="group"][aria-label="Rule ${String(rule)}"]`).querySelectorAll('label'),
    ].find((label) => label.textContent.startsWith(name));
    const found = row?.querySelector('input, select');
    if (!(found instanceof HTMLInputElement || found instanceof HTMLSelectElement))
      throw new Error(`no field ${name}`);
    return found;
  };
  const fill = async (name: string, value: string, rule = 1): Promise<void> => {
    const found = field(name, rule);
    found.value = value;
    found.dispatchEvent(
      new Event(found instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }),
    );
    await flush();
  };
  const check = async (name: string): Promise<void> => {
    field(name).click();
    await flush();
  };
  const fillOf = (id: string): string | null =>
    inked(thing(id).querySelector('path[fill]:not([fill="none"])'), 'fill');

  test('makes rules, and draws by them at once', async () => {
    const editor = await open({ defaultDiagram: await readDrawio(fileOf(cells(THREE))) });
    const rules = (): readonly Rule[] => editor.now().pages[0]?.rules ?? [];
    expect(all('datalist option').map((option) => option.textContent)).toEqual([
      'state',
      'load',
      'label',
      'link',
    ]);
    await click('Add a rule');
    await fill('Value', 'late');
    expect(one('[role="group"][aria-label="Rule 1"]').textContent).toContain('Matches 2');
    expect(fillOf('a')).toBe('#fadcdf');
    await check('Line');
    await check('Bold');
    await check('Dashed');
    expect(rules()).toEqual([
      { ...LATE, style: { fillColor: '#fadcdf', fontStyle: '1', dashed: '1' } },
    ]);
    await fill('Condition', 'empty');
    expect(rules()[0]?.op).toBe('empty');
    await fill('Data', 'load');
    await fill('Condition', 'scale');
    await fill('To', '50');
    await fill('From', '-50');
    await click('Add a color');
    expect(rules()).toEqual([
      { ...LOAD, min: -50, max: 50, colors: ['#d8f0dc', '#fadcdf', '#fadcdf'] },
    ]);
    await click('Delete color 1');
    await fill('What is colored', 'strokeColor');
    await fill('Condition', '>');
    expect(rules()).toEqual([
      { property: 'load', op: '>', value: '', style: { strokeColor: '#fadcdf' } },
    ]);
    await click('Add a rule');
    await click('Move rule 2 up');
    expect(rules().map(({ property }) => property)).toEqual(['state', 'load']);
    await click('Move rule 1 down');
    await click('Delete rule 1');
    await click('Delete rule 1');
    expect(editor.now().pages[0]?.rules).toBeUndefined();
    await click('Undo');
    expect(rules()).toHaveLength(1);
  });
  test('says what a rule from a file does that has no field', async () => {
    const rule = { ...LATE, tags: 'x y', style: { shadow: '1', image: 'x' } };
    await open({
      defaultDiagram: await readDrawio(
        withRules([rule, { ...LOAD, target: 'gradientColor' }], THREE),
      ),
    });
    const text = one('[role="group"][aria-label="Rule 1"]').textContent;
    expect(text).toContain('Also changes: shadow, image');
    expect(text).toContain('Only with one of these tags: x y');
    expect(field('What is colored', 2).value).toBe('gradientColor');
  });
  test('says of a chosen shape that a rule changes it, and keeps its look while it is dragged', async () => {
    const editor = await open({ defaultDiagram: await readDrawio(withRules([LATE], THREE)) });
    await press(thing('a'), 60, 30);
    expect(document.body.textContent).toContain('A style rule of the page');
    await drag(thing('a'), [
      [60, 30],
      [80, 90],
      [60, 130],
    ]);
    expect(fillOf('a')).toBe('#f8cecc');
    const [a] = thingsOf(editor.now());
    expect(a?.kind === 'shape' && a.look.fill).toBe('#ffffff');
    await press(thing('b'), 360, 30);
    expect(document.body.textContent).not.toContain('A style rule of the page');
    await press(canvas(), 700, 500);
    expect(document.body.textContent).toContain('1 rule on this page');
  });
  test('puts a legend on the page, which the rules do not change', async () => {
    const other: Rule = {
      property: 'state',
      op: '!=',
      value: 'late',
      style: { fontColor: '#ff0000' },
    };
    const editor = await open({
      defaultDiagram: await readDrawio(
        withRules([LATE, LOAD, other, { ...LATE, op: 'empty', value: '' }], THREE),
      ),
    });
    const dialog = one('dialog:has(ol)');
    if (!(dialog instanceof HTMLDialogElement)) throw new TypeError('no dialog');
    dialog.showModal();
    await click('Add a legend to the page');
    expect(dialog.open).toBe(false);
    const legend = thingsOf(editor.now()).slice(3);
    expect(legend.map(({ text }) => text.map((run) => run.text).join('')).filter(Boolean)).toEqual([
      'Legend',
      'Aa',
      'state = late',
      'load 0 – 100',
      'state ≠ late',
      'state is empty',
    ]);
    expect(legend.every((ruled) => ruled.unruled === true)).toBe(true);
    const fills = legend.map((ruled) => (ruled.kind === 'shape' ? ruled.look.fill : undefined));
    expect(fills.slice(1, 4)).toEqual(['#f8cecc', '#000000', '#ffffff']);
  });
});
test('has words for the rules in each language', () => {
  const said = ['en', 'ja', 'zh'].map((locale) => {
    const words = wordsOf(locale, undefined);
    return [
      words.rule(2),
      words.ruleCount(2),
      words.ruleFits(1),
      words.ruleUp(1),
      words.ruleDown(1),
      words.removeRule(1),
      words.scaleColor(1),
      words.removeScaleColor(1),
      words.ruleAlso('x'),
      words.ruleTags('x'),
    ];
  });
  expect(said).toMatchInlineSnapshot(`
    [
      [
        "Rule 2",
        "2 rules on this page",
        "Matches 1",
        "Move rule 1 up",
        "Move rule 1 down",
        "Delete rule 1",
        "Color 1",
        "Delete color 1",
        "Also changes: x",
        "Only with one of these tags: x",
      ],
      [
        "ルール 2",
        "このページのルール: 2 件",
        "合うもの: 1 個",
        "ルール 1 を上へ",
        "ルール 1 を下へ",
        "ルール 1 を削除",
        "色 1",
        "色 1 を削除",
        "ほかに変えるもの: x",
        "次のタグのどれかが付いたものだけ: x",
      ],
      [
        "规则 2",
        "本页规则：2 条",
        "符合的有 1 个",
        "上移规则 1",
        "下移规则 1",
        "删除规则 1",
        "颜色 1",
        "删除颜色 1",
        "还会改变：x",
        "仅限带有以下任一标签的对象：x",
      ],
    ]
  `);
});
