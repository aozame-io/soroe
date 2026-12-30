/** Which rule wins: specificity, layers, conditions (happy-dom, with style sheets made in cssom.ts). */
import { beforeAll, describe, expect, test } from 'bun:test';

import {
  matching,
  placedRules,
  strongestFirst,
} from '../../../../src/ui/addons/devtools/elements/cascade';
import {
  specificityOf,
  splitOutside,
} from '../../../../src/ui/addons/devtools/elements/specificity';
import { setupDom } from '../../../support/dom';
import { css, installCssom, type Sheet, sheetOf } from './cssom';

setupDom('<main id="m"><p id="p" class="a b">x</p></main>');
beforeAll(installCssom);

test.each([
  ['*', [0, 0, 0]],
  ['p', [0, 0, 1]],
  ['main > p.a.b', [0, 2, 2]],
  ['#m p[title="a, #b"]', [1, 1, 1]],
  ['p:hover::before', [0, 1, 2]],
  ['p:before', [0, 0, 2]],
  [':where(#a, .b) p', [0, 0, 1]],
  [':is(p, #m .a) b', [1, 1, 1]],
  [':not(.a.b)', [0, 2, 0]],
  [':has(> img)', [0, 0, 1]],
  [':host(.dark)', [0, 2, 0]],
  [':host', [0, 1, 0]],
  ['li:nth-child(2n + 1)', [0, 1, 1]],
  [String.raw`.md\:p-4`, [0, 1, 0]],
  [String.raw`.\31 0`, [0, 1, 0]],
  ['svg|a', [0, 0, 2]],
  ['', [0, 0, 0]],
])('specificity of %s', (selector, expected) => {
  expect([...specificityOf(selector)]).toEqual(expected);
});

test('splits outside of brackets and quotes only', () => {
  expect(splitOutside(`a, b:is(c, d), [e=","], f\\,g, 'h,\\'i'`, ',')).toEqual([
    'a',
    'b:is(c, d)',
    '[e=","]',
    String.raw`f\,g`,
    `'h,\\'i'`,
  ]);
  expect(splitOutside('a: url(x;y); ; b: c', ';')).toEqual(['a: url(x;y)', 'b: c']);
});

describe('the rules of an element', () => {
  const paragraph = (): Element => {
    const el = document.querySelector('#p');
    if (el === null) throw new Error('no paragraph');
    return el;
  };
  const rulesOf = (...sheets: Sheet[]) =>
    placedRules(sheets as unknown as CSSStyleSheet[], (query) => ({
      matches: query.includes('yes'),
    }));
  /** The values of `order` in the rules that match, the strongest first. */
  const order = (...sheets: Sheet[]): string[] =>
    strongestFirst(matching(rulesOf(...sheets), paragraph())).map(({ style }) =>
      style.getPropertyValue('order'),
    );

  test('go by specificity, then the later one', () => {
    expect(
      order(
        sheetOf([
          css.rule('#p, main #p', 'order: 1'),
          css.rule('.a', 'order: 2'),
          css.rule('.b, p', 'order: 3'),
          css.rule('.other', 'order: 4'),
          css.rule('p:broken((', 'order: 5'),
        ]),
        sheetOf([css.rule('.a', 'order: 6')]),
      ),
    ).toEqual(['1', '6', '3', '2']);
  });

  test('go by layers before that: named first, weakest', () => {
    expect(
      order(
        sheetOf([
          css.layers('base', 'parts'),
          css.layer(
            'parts',
            css.rule('p', 'order: 1'),
            css.layer('in', css.rule('#p', 'order: 2')),
          ),
          css.layer('base', css.rule('#p', 'order: 3')),
          css.layer('', css.rule('p', 'order: 4')),
          css.rule('p', 'order: 5'),
          css.imported(sheetOf([css.rule('#p', 'order: 6')]), 'base'),
          css.imported(sheetOf([css.rule('p', 'order: 7')])),
          css.imported(null),
          css.layer('parts.in', css.rule('p', 'order: 8')),
        ]),
      ),
    ).toEqual(['7', '5', '4', '1', '2', '8', '6', '3']);
  });

  test('leave out what does not hold now', () => {
    const closed = sheetOf([]);
    Object.defineProperty(closed, 'cssRules', {
      get: () => {
        throw new Error('from another origin');
      },
    });
    expect(
      order(
        sheetOf([
          css.media('(yes)', css.rule('p', 'order: 1')),
          css.media('(no)', css.rule('p', 'order: 2')),
          css.supports('(display: grid)', css.rule('p', 'order: 3')),
          css.supports('(display: wrong)', css.rule('p', 'order: 4')),
          css.keyframes(),
        ]),
        sheetOf([css.rule('p', 'order: 5')], { disabled: true }),
        sheetOf([css.rule('p', 'order: 6')], { media: { mediaText: 'no' } }),
        closed,
      ),
    ).toEqual(['3', '1']);
  });

  test('say where they stand, nested ones with what is around them', () => {
    const rules = matching(
      rulesOf(
        sheetOf(
          [
            css.container(
              '(width > 1px)',
              css.rule(
                'main',
                'order: 1',
                css.rule('.a', 'order: 2'),
                css.rule('& > p', 'order: 3', css.declarations('order: 4')),
              ),
            ),
          ],
          { href: 'http://localhost/css/my%20page.css?v=1' },
        ),
        sheetOf([css.rule('p', 'order: 5')]),
      ),
      paragraph(),
    );
    expect(
      rules.map(({ selector, full, context, source, unsure }) => [
        selector,
        full,
        context.join(','),
        source,
        unsure,
      ]),
    ).toEqual([
      ['.a', ':is(main) .a', '@container (width > 1px)', 'my page.css', true],
      ['& > p', ':is(main) > p', '@container (width > 1px)', 'my page.css', true],
      ['& > p', ':is(main) > p', '@container (width > 1px)', 'my page.css', true],
      ['p', 'p', '', '<style>', false],
    ]);
  });

  test('of a shadow root style its host by :host', () => {
    const rules = rulesOf(
      sheetOf([
        css.rule(':host', 'order: 1'),
        css.rule(':host(.a)', 'order: 2'),
        css.rule(':host(.z)', 'order: 3'),
        css.rule('p', 'order: 4'),
      ]),
    );
    expect(matching(rules, paragraph(), true).map(({ selector }) => selector)).toEqual([
      ':host',
      ':host(.a)',
    ]);
  });
});
