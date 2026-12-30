/** The words of the Elements panel: declarations, what can be written, and the diff (happy-dom). */
import { beforeAll, expect, test } from 'bun:test';

import {
  declarationsOf,
  isValid,
  longhandsOf,
  readValue,
  variablesIn,
  writeValue,
} from '../../../../src/ui/addons/devtools/elements/declarations';
import { diffOf, diffText, htmlDiff } from '../../../../src/ui/addons/devtools/elements/diff';
import {
  propertyNames,
  stepNumber,
  valuesFor,
} from '../../../../src/ui/addons/devtools/elements/suggest';
import type { Edit, HtmlEdit, StyleEdit } from '../../../../src/ui/addons/devtools/shared';
import { setupDom } from '../../../support/dom';
import { installCssom } from './cssom';

setupDom();
beforeAll(installCssom);

test('declarations are read and written with their !important', () => {
  const { style } = document.createElement('i');
  writeValue(style, 'color', 'red ! important');
  writeValue(style, 'margin', '1px 2px');
  expect(readValue(style, 'color')).toBe('red !important');
  expect(declarationsOf(style)).toEqual([
    ['color', 'red !important'],
    ['margin', '1px 2px'],
  ]);
  writeValue(style, 'color', undefined);
  expect(readValue(style, 'color')).toBeUndefined();
  expect(variablesIn('calc(var(--a) + var( --b, var(--c)))')).toEqual(['--a', '--b', '--c']);
});

test('a value has to be one that the browser takes; a variable takes all but nothing', () => {
  expect(isValid('color', 'red !important')).toBe(true);
  expect(isValid('color', 'wrong')).toBe(false);
  expect(isValid('color', ' !important')).toBe(false);
  expect(isValid('--a', 'wrong')).toBe(true);
  expect(isValid('--a', '  ')).toBe(false);
});

test('shorthands know what they set, and logical sides are the physical ones', () => {
  expect(longhandsOf('margin')).toEqual([
    'margin-top',
    'margin-right',
    'margin-bottom',
    'margin-left',
  ]);
  expect(longhandsOf('margin-inline-start')).toEqual(['margin-left']);
  expect(longhandsOf('--a')).toEqual(['--a']);
});

test('offers the words of a property and the variables of the project', () => {
  expect(propertyNames()).toContain('background-color');
  expect(propertyNames()).not.toContain('backgroundColor');
  expect(valuesFor('display', ['--gap'])).toContain('var(--gap)');
  expect(valuesFor('display', [])).toContain('flex');
  expect(valuesFor('--gap', ['--gap', '--b'])).toEqual(['var(--b)']);
});

test.each([
  ['8px 16px', 5, 1, '8px 17px', 4, 6],
  ['8px 16px', 0, -10, '-2px 16px', 0, 2],
  ['0.3em', 1, 0.1, '0.4em', 0, 3],
  ['-.5s', 1, 1, '0.5s', 0, 3],
])('steps %s at %i by %d', (value, at, step, next, start, end) => {
  expect(stepNumber(value, at, step)).toEqual({ value: next, start, end });
});

test('there is nothing to step in a color or a name', () => {
  expect(stepNumber('#123456', 3, 1)).toBeUndefined();
  expect(stepNumber('var(--gap-2)', 11, 1)).toBeUndefined();
  expect(stepNumber('red', 1, 1)).toBeUndefined();
});

const style = (more: Partial<StyleEdit>): StyleEdit => ({
  kind: 'style',
  id: 'edit-1',
  where: '.a',
  context: [],
  source: 'a.css',
  prop: 'color',
  before: 'red',
  after: 'blue',
  ...more,
});
const html: HtmlEdit = {
  kind: 'html',
  id: 'edit-9',
  where: 'ul',
  before: '<ul><li>a</li><li>b</li><li>c</li></ul>',
  after: '<ul><li>a</li><li>B</li><li>new</li><li>c</li></ul>',
  story: 'List / Basic',
};

test('the diff has one part for each place, with the changed lines only', () => {
  const edits: Edit[] = [
    style({}),
    html,
    style({ id: 'edit-2', prop: 'gap', before: undefined, after: '1px' }),
    style({ id: 'edit-3', where: 'p', source: 'style=""', story: 'List / Basic' }),
    style({ id: 'edit-4', context: ['@media print'] }),
  ];
  expect(diffOf(edits).map((part) => part.edits.map(({ id }) => id))).toEqual([
    ['edit-1', 'edit-2'],
    ['edit-3'],
    ['edit-4'],
    ['edit-9'],
  ]);
  expect(diffText(edits)).toBe(`a.css
  .a {
-   color: red;
+   color: blue;
+   gap: 1px;
  }

List / Basic · style=""
  p {
-   color: red;
+   color: blue;
  }

a.css
  @media print {
  .a {
-   color: red;
+   color: blue;
  }
  }

List / Basic · ul
  <li>a</li>
- <li>b</li>
+ <li>B</li>
+ <li>new</li>
  <li>c</li>`);
  expect(htmlDiff({ ...html, before: '<b>x</b>', after: '' })).toEqual([
    { sign: '-', text: '<b>x</b>' },
  ]);
});
