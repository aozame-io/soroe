/** Rules that change the look of things by their data. What they do was observed in diagrams.net 33. */
import { describe, expect, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { drawSvg } from '../src/draw/svg';
import { readDiagram, writeDiagram } from '../src/file/open';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import type { Diagram, Thing } from '../src/model';
import type { Rule, RuleSign } from '../src/rule';
import { isFor, styleBy } from '../src/shapes/ruling';
import { thingsOf } from './editorStage';
import { carried, LATE, LOAD, RED, THREE, withRules } from './ruleSamples';
import { cells, fileOf } from './samples';

setupDom();

async function thingWith(attrs: string): Promise<Thing> {
  const [found] = thingsOf(await readDrawio(fileOf(cells(carried('a', attrs)))));
  if (found === undefined) throw new Error('no thing');
  return found;
}
const fits = async (attrs: string, op: RuleSign, value = ''): Promise<boolean> =>
  isFor({ property: 'v', op, value, style: {} }, await thingWith(`label="A" ${attrs}`));
const styleOf = async (rules: readonly Rule[], attrs: string): Promise<Record<string, string>> =>
  Object.fromEntries(styleBy(rules, await thingWith(`label="A" ${attrs}`)));

describe('what a rule is for', () => {
  test.each<[string, RuleSign, string, boolean]>([
    ['Late', '=', ' late ', true],
    ['10', '=', '10.0', true],
    ['1e2', '>', '99', true],
    ['+5', '>=', '5', true],
    ['16', '=', '0x10', false],
    ['10', '>', '9', true],
    ['10', '<=', '9', false],
    ['3', '<', '20', true],
    ['50%', '>', '40', false],
    ['1,000', '>', '999', false],
    ['abc', '<', 'abd', false],
    ['', '<', '5', false],
    ['x', '!=', 'y', true],
    ['Late', 'contains', 'AT', true],
    ['late', 'contains', '', false],
    [' ', 'empty', '', true],
    [' ', 'notEmpty', '', false],
    ['x', 'notEmpty', '', true],
  ])('%p %s %p: %p', async (value, op, other, expected) => {
    expect(await fits(`v="${value}"`, op, other)).toBe(expected);
  });
  test('what is not there is as an empty text', async () => {
    expect(await fits('', 'empty')).toBe(true);
    expect(await fits('', '=', '')).toBe(true);
    expect(await fits('', '!=', 'x')).toBe(true);
    expect(await fits('', '!=', '')).toBe(false);
  });
  test('the text, the link and the tooltip are data too, and names are taken as they are', async () => {
    const ruled = await thingWith(
      'label="&lt;b&gt;O&lt;/b&gt;ne" link="https://a.example" tooltip="T"',
    );
    const has = (property: string, value: string): boolean =>
      isFor({ property, op: '=', value, style: {} }, ruled);
    expect([has('label', 'one'), has('link', 'https://a.example'), has('tooltip', 't')]).toEqual([
      true,
      true,
      true,
    ]);
    expect([has('Label', 'one'), has('', '')]).toEqual([false, false]);
  });
  test('tags are for things that have one of them', async () => {
    const tagged = async (tags: string): Promise<boolean> =>
      isFor({ ...LATE, tags }, await thingWith('label="" state="late" tags="x y"'));
    expect([await tagged('y z'), await tagged('z'), await tagged(' ')]).toEqual([
      true,
      false,
      true,
    ]);
    expect(isFor({ ...LATE, tags: 'x' }, await thingWith('label="" state="late"'))).toBe(false);
  });
});

describe('what a rule does', () => {
  test('the first one that sets a value wins, and later ones set the rest', async () => {
    const rules = [
      LATE,
      { ...LATE, style: { fillColor: '#00ff00', strokeColor: '#0000ff' } },
      { ...LATE, value: 'done', style: { opacity: '1' } },
    ];
    expect(await styleOf(rules, 'state="late"')).toEqual({ ...RED, strokeColor: '#0000ff' });
  });
  test('a value that makes no sense changes nothing, and leaves the place to the next', async () => {
    const odd = {
      fillColor: 'url(x)',
      strokeColor: 'inherit',
      opacity: 'x',
      dashed: '2',
      shape: 'ellipse',
      image: 'https://a.example/x.png',
    };
    expect(await styleOf([{ ...LATE, style: odd }, LATE], 'state="late"')).toEqual(RED);
  });
  test.each([
    ['0', '#000000'],
    ['50', '#808080'],
    ['33', '#545454'],
    ['150', '#ffffff'],
    ['-5', '#000000'],
    ['25%', undefined],
    ['', undefined],
  ])('a scale at %p is %p', async (load, color) => {
    const style = await styleOf([LOAD], `load="${load}"`);
    expect(style['fillColor']).toBe(color);
  });
  test('a scale goes through all of its colors, either way around', async () => {
    const at = async (change: Partial<typeof LOAD> | object, load: string): Promise<unknown> => {
      const style = await styleOf([{ ...LOAD, ...change }], `load="${load}"`);
      return style['fillColor'];
    };
    const colors = ['#FF0000', '#00FF00', '#0000FF', '#ffffff'];
    expect(await at({ colors }, '30')).toBe('#1ae500');
    expect(await at({ min: 100, max: 0 }, '20')).toBe('#cccccc');
    expect(await at({ min: 5, max: 5 }, '9')).toBe('#000000');
    expect(await at({ colors: ['#000', '#fff'] }, '50')).toBe('#808080');
    expect(await at({ colors: ['red', 'blue'] }, '50')).toBeUndefined();
    expect(await at({ colors: ['#000000'] }, '50')).toBeUndefined();
    expect(await at({ target: 'opacity' }, '50')).toBeUndefined();
  });
  test('no more than a hundred count', async () => {
    const other: Rule = { ...LATE, value: 'never' };
    const after = (count: number): Rule[] => [...Array.from({ length: count }, () => other), LATE];
    expect(await styleOf(after(99), 'state="late"')).toEqual(RED);
    expect(await styleOf(after(100), 'state="late"')).toEqual({});
  });
  test('shapes and lines are drawn by them, with all that they change', async () => {
    const style = {
      fillColor: 'none',
      gradientColor: 'none',
      swimlaneFillColor: '#ffffff',
      strokeColor: '#111111',
      strokeWidth: '300',
      dashed: '1',
      opacity: '40',
      rounded: '1',
      shadow: '1',
      fontColor: '#222222',
      labelBackgroundColor: '#333333',
      fontSize: '20',
      fontStyle: '5',
      rotation: '30',
    };
    const file = withRules([{ ...LATE, style }], THREE);
    const svg = drawSvg(await readDrawio(file));
    const [a = '', l = ''] = svg.split('<g ').filter((part) => part.includes('opacity="0.4"'));
    expect(a).toContain('rotate(30');
    expect(a).toContain(
      'fill="none" stroke="#111111" stroke-width="100" stroke-dasharray="300 300"',
    );
    expect(a).toContain('fill="#222222"');
    expect(a).toContain('font-size="20"');
    expect(a).toContain('font-weight="bold"');
    expect(l).toContain('stroke="#111111"');
    // The drawing itself says nothing of it
    expect(writeDrawio(await readDrawio(file)).replaceAll('\n', '')).toBe(file);
  });
  test('a thing that says so is left as it is', async () => {
    const file = withRules([LATE], carried('a', 'label="" state="late"', 'html=1;styleRules=0;'));
    const drawing = await readDrawio(file);
    expect(drawSvg(drawing)).not.toContain('#f8cecc');
    expect(thingsOf(await readDiagram(writeDiagram(drawing, 'json')))[0]?.unruled).toBe(true);
  });
  test('the cells of a table have the lines that they are given', async () => {
    const drawing = await readDrawio(
      withRules(
        [{ ...LATE, style: { strokeColor: '#0000ff', strokeWidth: '4' } }],
        `<mxCell id="t" value="" style="shape=table;startSize=0;container=1;childLayout=tableLayout;" vertex="1" parent="1"><mxGeometry width="100" height="40" as="geometry"/></mxCell>
        <mxCell id="r" value="" style="shape=tableRow;startSize=0;fillColor=none;" vertex="1" parent="t"><mxGeometry width="100" height="40" as="geometry"/></mxCell>
        <mxCell id="c1" value="" style="shape=partialRectangle;fillColor=none;" vertex="1" parent="r"><mxGeometry width="50" height="40" as="geometry"/></mxCell>
        <object id="c2" label="" state="late"><mxCell style="shape=partialRectangle;fillColor=none;" vertex="1" parent="r"><mxGeometry x="50" width="50" height="40" as="geometry"/></mxCell></object>`,
      ),
    );
    expect(drawSvg(drawing)).toContain('stroke="#0000ff" stroke-width="4"');
  });
});

describe('in a file', () => {
  const rulesIn = (drawing: Diagram): readonly Rule[] | undefined => drawing.pages[0]?.rules;
  const change = (drawing: Diagram, rules: readonly Rule[] | undefined): Diagram => ({
    ...drawing,
    pages: drawing.pages.map((page) => ({ ...page, rules })),
  });
  test('they are read, and one that we do not know is passed over', async () => {
    const odd = [
      null,
      5,
      { ...LATE, op: '??' },
      { ...LATE, style: { fillColor: null, opacity: 5 }, value: 5 },
      { ...LOAD, min: '1' },
      { ...LOAD, min: '' },
    ];
    const rules = rulesIn(await readDrawio(withRules(odd, THREE)));
    expect(rules).toEqual([
      { ...LATE, value: '5', style: { opacity: '5' } },
      { ...LOAD, min: 1 },
    ]);
  });
  test.each(['', 'not json', '{}', '[]', '[1]'])('%p is none', async (text) => {
    const file = withRules(text, THREE);
    const drawing = await readDrawio(file);
    expect(rulesIn(drawing)).toBeUndefined();
    expect(writeDrawio(drawing).replaceAll('\n', '')).toBe(file);
  });
  test('they are written into the outermost cell, and taken away from it', async () => {
    const plain = fileOf(cells(THREE));
    const drawing = await readDrawio(plain);
    const written = writeDrawio(change(drawing, [LATE, { ...LATE, op: 'empty', value: '' }]));
    const [, text = ''] =
      /<object label="" styleRules="([^"]*)" id="0"><mxCell\/><\/object>/u.exec(written) ?? [];
    expect(JSON.parse(text.replaceAll('&quot;', '"'))).toEqual([
      LATE,
      { property: 'state', op: 'empty', style: RED },
    ]);
    const again = await readDrawio(written);
    expect(rulesIn(again)).toHaveLength(2);
    expect(writeDrawio(change(again, undefined))).not.toContain('styleRules');
    expect(writeDrawio(change(drawing, undefined)).replaceAll('\n', '')).toBe(plain);
  });
  test('a drawing of our own has them in both forms', async () => {
    const own: Diagram = change({ ...(await readDiagram('')), format: 'json' }, [LATE, LOAD]);
    expect(rulesIn(await readDiagram(writeDiagram(own)))).toEqual([LATE, LOAD]);
    expect(rulesIn(await readDiagram(writeDiagram(own, 'drawio')))).toEqual([LATE, LOAD]);
  });
});
