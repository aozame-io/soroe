/** The canvas half of the Elements panel: changing styles and HTML, and taking it back (happy-dom). */
import { expect, test } from 'bun:test';

import { flush } from '../../../support/dom';
import { css, sheetOf, useSheets } from './cssom';
import {
  act,
  draw,
  editIds,
  el,
  HTML,
  nodeOf,
  rootOf,
  ruleOf,
  select,
  setStyle,
  stage,
  view,
  WAIT,
} from './stage';

test('changes a rule and an element at once, and takes it back one by one', async () => {
  const chosen = await select('<li id="two"');
  const li = ruleOf(chosen, 'li').id;
  await setStyle(li, 'color', 'wrong');
  await setStyle(li, 'color', 'teal');
  await setStyle(li, 'color', 'black');
  await setStyle(li, 'gap', '3px');
  const edited = await setStyle(ruleOf(chosen).id, 'opacity', '0.5');
  expect(el('#two').style.opacity).toBe('0.5');
  expect(edited.edits).toMatchObject([
    { where: 'li', source: 'list.css', prop: 'color', before: 'green', after: 'black' },
    { where: 'li', prop: 'gap', before: undefined, after: '3px' },
    { where: 'li#two', prop: 'opacity', after: '0.5', story: 'List / Basic' },
  ]);
  const [color, gap, opacity] = edited.edits;
  expect(ruleOf(edited, 'li').declarations.find(({ prop }) => prop === 'gap')?.edit).toBe(gap?.id);
  // Written as it was: no change any more
  await setStyle(li, 'color', 'green');
  expect(editIds()).toHaveLength(2);
  await act({ type: 'undo', edit: color?.id ?? '' });
  expect(editIds()).toHaveLength(2);
  const last = await act({ type: 'undo', edit: opacity?.id ?? '' });
  expect(last.edits.map(({ id }) => id)).toEqual([gap?.id ?? '']);
  expect(el('#two').getAttribute('style')).toBe('color: red;');
  const cleared = await act({ type: 'clear' });
  expect(cleared.edits).toEqual([]);
  expect(ruleOf(cleared, 'li').declarations.map(({ prop }) => prop)).not.toContain('gap');
});

test('no empty style attribute stays behind', async () => {
  const chosen = await select('<li id="one"');
  await setStyle(ruleOf(chosen).id, 'opacity', '0.5');
  await act({ type: 'clear' });
  expect(el('#one').hasAttribute('style')).toBe(false);
});

test('a rule keeps its change in a style sheet that a save put in its place', async () => {
  const chosen = await select('<li id="two"');
  await setStyle(ruleOf(chosen, 'li').id, 'color', 'black');
  const saved = css.rule('li', 'color: green');
  useSheets([sheetOf([css.rule('li', 'margin: 0px'), saved])]);
  // The same rule is looked for by its words and its place among those with the same words
  document.head.append(document.createElement('style'));
  await flush(WAIT);
  const again = css.rule('li', 'color: green');
  useSheets([sheetOf([again])]);
  document.head.append(document.createElement('style'));
  await flush(WAIT);
  expect(again.style.color).toBe('black');
});

test('writes HTML over an element, and brings the first back', async () => {
  const before = el('#one');
  const chosen = await select('<li id="one"');
  const node = chosen.selected?.node ?? '';
  stage.session.act({ type: 'readHtml', node });
  expect(stage.asked).toEqual([[node, '<li id="one">a <b>bold</b></li>']]);
  const written = await act({ type: 'writeHtml', node, html: '<li id="one" class="x">new</li>' });
  expect(el('#one')).toBe(before);
  expect(before.outerHTML).toBe('<li id="one" class="x">new</li>');
  expect(written.selected?.name).toBe('li#one.x');
  // Over the same element once more: still one change
  const twice = await act({ type: 'writeHtml', node, html: '<li id="one">c</li><li>d</li>' });
  expect(twice.edits).toMatchObject([
    {
      kind: 'html',
      before: '<li id="one">a <b>bold</b></li>',
      after: '<li id="one">c</li><li>d</li>',
      story: 'List / Basic',
    },
  ]);
  expect(rootOf().querySelectorAll('li')).toHaveLength(3);
  const cleared = await act({ type: 'clear' });
  expect(cleared.edits).toEqual([]);
  expect(rootOf().innerHTML).toBe(HTML);
  expect(el('#one')).toBe(before);
  // As it was: no change
  await act({ type: 'writeHtml', node, html: '<li id="one">a <b>bold</b></li>' });
  expect(editIds()).toEqual([]);
});

test('an element can be deleted, and a change inside of another goes with it', async () => {
  const { selected: one } = await select('<li id="one"');
  const inside = await act({
    type: 'writeHtml',
    node: one?.node ?? '',
    html: '<li id="one">z</li>',
  });
  const { selected: list } = await select('<ul');
  const both = await act({ type: 'writeHtml', node: list?.node ?? '', html: '' });
  expect(both.edits).toHaveLength(2);
  expect(rootOf().innerHTML).toBe('');
  expect(both.selected?.name).toBe('div#storybook-root');
  // The later one stood on the first, and does not fit without it
  const rest = await act({ type: 'undo', edit: inside.edits[0]?.id ?? '' });
  expect(rest.edits).toEqual([]);
  expect(rootOf().innerHTML).toBe(HTML);
});

test('changes of an element wait for their story; those of a rule are there in all', async () => {
  const chosen = await select('<li id="one"');
  await setStyle(ruleOf(chosen, 'li').id, 'color', 'black');
  await setStyle(ruleOf(chosen).id, 'opacity', '0.5');
  await act({ type: 'writeHtml', node: await nodeOf('<b>'), html: '<b>B</b>' });
  stage.session.leave();
  expect(rootOf().querySelector('b')?.textContent).toBe('bold');
  draw('Other');
  const other = await view();
  expect(other).toMatchObject({ pinned: false, selected: undefined });
  expect(other.edits).toHaveLength(3);
  expect(el('#one').style.opacity).toBe('');
  expect(rootOf().querySelector('b')?.textContent).toBe('bold');
  stage.session.leave();
  draw();
  await view();
  expect(el('#one').style.opacity).toBe('0.5');
  expect(rootOf().querySelector('b')?.textContent).toBe('B');
});

test('a story that comes slowly gets nothing of the one before, and can still be cleared', async () => {
  const chosen = await select('<li id="one"');
  await setStyle(ruleOf(chosen).id, 'opacity', '0.5');
  stage.session.leave();
  // The next one is on the page, and is not done yet
  rootOf().innerHTML = HTML;
  await flush(WAIT);
  expect(el('#one').style.opacity).toBe('');
  const cleared = await act({ type: 'clear' });
  expect(cleared).toMatchObject({ edits: [], nodes: [], selected: undefined });
});
