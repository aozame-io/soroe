/** Reading what is typed into a line of HTML, and whether a whole text is ready for the page. */
import { expect, test } from 'bun:test';

import { attributeIn, isWhole } from '../../../../src/ui/addons/devtools/elements/htmlParts';

test.each([
  ['title', { name: 'title', value: '' }],
  [' title = Hello you ', { name: 'title', value: 'Hello you' }],
  ['title="a=b"', { name: 'title', value: 'a=b' }],
  [`data-x='"'`, { name: 'data-x', value: '"' }],
  ['@click="go()"', { name: '@click', value: 'go()' }],
  ['=x', undefined],
  ['a b', undefined],
  ['', undefined],
])('%p is an attribute', (typed, wanted) => {
  expect(attributeIn(typed)).toEqual(wanted);
});

test.each([
  '<p>a</p>',
  '<p a=">" b=\'<i>\'>1 < 2</p>',
  '<br>',
  '<img src=x><hr/>',
  '<svg><path d="M0"/></svg>',
  '<!-- <b> --><P>a</p> after',
  '<my-part></my-part>',
  // The comment stands between: no tag comes of what is around it
  '<b>a</b><<!-- -->p>',
])('%p is whole', (html) => {
  expect(isWhole(html)).toBe(true);
});
test.each([
  '',
  'words',
  '<p',
  '<p>',
  '<p>a</',
  '<p>a</p',
  '<p><b>a</p></b>',
  '</p>',
  '<p a="></p>',
  '<p>a</p><!-- b',
])('%p is not', (html) => {
  expect(isWhole(html)).toBe(false);
});
