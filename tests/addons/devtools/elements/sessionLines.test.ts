/** The canvas half of the Elements panel: a text or an attribute that is written in its line (happy-dom). */
import { expect, test } from 'bun:test';

import { flush } from '../../../support/dom';
import { act, draw, el, HTML, nodeOf, rootOf, select, stage, WAIT } from './stage';

test('a text and an attribute are written on the nodes that are there', async () => {
  const one = el('#one');
  const [words] = one.childNodes;
  const texts = await act({ type: 'setText', node: await nodeOf('a'), text: 'z' });
  // The space before <b> is not in the line, and stays
  expect(one.innerHTML).toBe('z <b>bold</b>');
  expect(one.childNodes[0]).toBe(words);
  expect(texts.selected?.name).toBe('li#one');
  const node = await nodeOf('<li id="one"');
  await act({ type: 'setAttr', node, name: 'title', value: 'x' });
  await act({ type: 'setAttr', node, name: 'lang', value: 'x', was: 'title' });
  const both = await act({ type: 'setAttr', node, name: '@click', value: 'go' });
  expect(one.outerHTML).toBe('<li id="one" lang="x" @click="go">z <b>bold</b></li>');
  // One element, one change
  expect(both.edits).toHaveLength(1);
  await act({ type: 'setAttr', node, name: 'lang' });
  expect(one.hasAttribute('lang')).toBe(false);
  await act({ type: 'clear' });
  expect(rootOf().innerHTML).toBe(HTML);
  expect(el('#one').childNodes[0]).toBe(words);
});

test('a name that cannot be one changes nothing, and what is written back is no change', async () => {
  const node = await nodeOf('<li id="two"');
  await act({ type: 'setAttr', node, name: 'a b', value: 'x' });
  expect(rootOf().innerHTML).toBe(HTML);
  const changed = await act({ type: 'setText', node, text: 'c' });
  expect(changed.edits).toHaveLength(1);
  const back = await act({ type: 'setText', node, text: 'b' });
  expect(back.edits).toEqual([]);
  expect(rootOf().innerHTML).toBe(HTML);
});

test('a line that was written comes again with a story that is drawn anew', async () => {
  await act({ type: 'setText', node: await nodeOf('<li id="two"'), text: 'c' });
  draw();
  await flush(WAIT);
  expect(el('#two').textContent).toBe('c');
});

test('the whole HTML is written over and over while it is typed, as one change', async () => {
  const { selected } = await select('<li id="one"');
  const node = selected?.node ?? '';
  await act({ type: 'writeHtml', node, html: '<p>1</p>' });
  const second = await act({ type: 'writeHtml', node, html: '<p>12</p><b>3</b>' });
  expect(second.selected?.node).toBe(node);
  expect(second.edits).toHaveLength(1);
  stage.session.act({ type: 'readHtml', node });
  expect(stage.asked.at(-1)).toEqual([node, '<p>12</p><b>3</b>']);
  const back = await act({ type: 'writeHtml', node, html: '<li id="one">a <b>bold</b></li>' });
  expect(rootOf().innerHTML).toBe(HTML);
  expect(back.edits).toEqual([]);
});

test('what the framework wrote after a change is newer, and is not taken back with it', async () => {
  const node = await nodeOf('<li id="two"');
  await act({ type: 'setText', node, text: 'c' });
  await act({ type: 'setAttr', node, name: 'title', value: 'x' });
  await act({ type: 'setAttr', node, name: 'class', value: 'mine' });
  const two = el('#two');
  // As after a change in Controls
  two.className = 'large';
  const [words] = two.childNodes;
  if (words !== undefined) words.nodeValue = 'Buy';
  await flush(WAIT);
  await act({ type: 'clear' });
  expect(two.outerHTML).toBe('<li id="two" style="color: red" class="large">Buy</li>');
});
