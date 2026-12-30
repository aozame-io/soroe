/** The canvas half of the Elements panel: choosing elements and reading them (happy-dom). */
import { expect, test } from 'bun:test';

import type { Declaration } from '../../../../src/ui/addons/devtools/shared';
import { flush } from '../../../support/dom';
import { css, sheetOf, useSheets } from './cssom';
import { act, el, everyNode, HTML, nodeOf, rootOf, select, stage, view, WAIT } from './stage';

const words = ({ prop, value, over }: Declaration): string => `${over ? '-' : ''}${prop}: ${value}`;
test('shows the HTML of the story, and an element with its rules when its line is chosen', async () => {
  const { nodes, selected } = await view();
  expect(selected).toBeUndefined();
  expect(everyNode(nodes).map(({ title }) => title)).toEqual([
    '<div id="storybook-root">',
    '<ul class="list" title="t">',
    '<li id="one">',
    'a',
    '<b>bold',
    '<li id="two" style="color: red">b',
  ]);
  const chosen = await select('<li id="two"');
  expect(chosen.pinned).toBe(true);
  expect(stage.session.isPinned()).toBe(true);
  expect(chosen.selected?.name).toBe('li#two');
  expect(
    chosen.selected?.rules.map(({ selector, from, source, declarations }) => [
      selector ?? 'style',
      from,
      source,
      declarations.map(words),
    ]),
  ).toEqual([
    ['style', undefined, '', ['-color: red']],
    ['#two', undefined, 'list.css', ['padding: 0px', 'color: blue !important']],
    ['li', undefined, 'list.css', ['-color: green', '-padding: 1px 2px']],
    ['ul', 'ul.list', 'list.css', ['-color: var(--deep)']],
    [':root', 'html', 'list.css', ['--ink: navy', '--deep: var(--ink)']],
  ]);
  expect(document.querySelectorAll('[data-soroe-chosen]')).toHaveLength(1);
  // A line of text stands for what it is in
  expect(await select('a')).toMatchObject({ selected: { name: 'li#one' } });
});

test('follows the pointer until a click, which the story does not see', async () => {
  let clicks = 0;
  rootOf().addEventListener('click', () => {
    clicks += 1;
  });
  const point = (type: string): void => {
    stage.under?.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true }));
  };
  stage.under = el('#two');
  point('pointermove');
  expect(await view()).toMatchObject({ selected: undefined });
  stage.session.inspect(true);
  point('pointermove');
  expect(await view()).toMatchObject({ pinned: false, selected: { name: 'li#two' } });
  point('pointerdown');
  point('click');
  expect(await view()).toMatchObject({ pinned: true, selected: { name: 'li#two' } });
  expect(clicks).toBe(0);
  stage.under = el('#one');
  point('pointermove');
  point('click');
  expect(clicks).toBe(1);
  expect(await view()).toMatchObject({ selected: { name: 'li#two' } });

  expect(await act({ type: 'release' })).toMatchObject({ pinned: false });
  // With the keyboard
  el('#one').dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true }),
  );
  expect(await view()).toMatchObject({ pinned: true, selected: { name: 'li#one' } });
  expect(stage.pins).toBe(4);
});

test('marks the element of a line while the pointer is on it', async () => {
  const marks = (): number => document.querySelectorAll('[data-soroe-chosen]').length;
  const node = await nodeOf('<ul');
  stage.session.act({ type: 'point', node });
  expect(marks()).toBe(1);
  stage.session.act({ type: 'point' });
  expect(marks()).toBe(0);
});

test('lines open and close; closing over the chosen element chooses the closed one', async () => {
  await select('<b>');
  const node = await nodeOf('<ul');
  const closed = await act({ type: 'expand', node, open: false });
  expect(closed.selected?.name).toBe('ul.list');
  expect(everyNode(closed.nodes)).toHaveLength(2);
  const { expanded } = await act({ type: 'expand', node, open: true });
  expect(expanded).toContain(node);
  stage.session.act({ type: 'expand', node: 'unknown', open: true });
  stage.session.act({ type: 'select', node: 'unknown' });
  stage.session.act({ type: 'writeHtml', node: 'unknown', html: '' });
  expect(await view()).toMatchObject({ selected: { name: 'ul.list' } });
});

test('the chosen element is found again when the story draws another in its place', async () => {
  await select('<li id="two"');
  rootOf().innerHTML = HTML.replace('>b<', '>drawn again<');
  expect(await view()).toMatchObject({ selected: { name: 'li#two' } });
  rootOf().innerHTML = '';
  expect(await view()).toMatchObject({ pinned: false, selected: undefined });
});

test('goes into shadow roots: their HTML, their rules, and those of the host', async () => {
  rootOf().innerHTML = '<x-card></x-card>';
  const shadow = el('x-card').attachShadow({ mode: 'open' });
  shadow.innerHTML = '<p>in</p><i></i>';
  useSheets(
    [
      sheetOf([
        css.rule(':host', 'color: teal; --card: 1px'),
        css.rule('p', 'margin: var(--card)'),
      ]),
    ],
    shadow,
  );
  document.body.append(document.createElement('hr'));
  const chosen = await select('<p>in');
  expect(chosen.selected?.rules.map(({ selector, from }) => [selector ?? 'style', from])).toEqual([
    ['style', undefined],
    ['p', undefined],
    [':host', 'x-card'],
    // Of the page around it only the variables in use, and it uses none
  ]);
  document.querySelector('hr')?.remove();
});

test('a closed panel hears of nothing', async () => {
  await view();
  stage.session.watch(false);
  expect(await view()).toMatchObject({ watched: false, nodes: [] });
  const count = stage.views.length;
  el('#two').textContent = 'changed';
  await flush(WAIT);
  expect(stage.views).toHaveLength(count);
});
