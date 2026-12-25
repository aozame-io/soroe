/** The text of a message, and the name that is being written after an `@`. */
import { afterEach, describe, expect, test } from 'bun:test';

import { textPartsOf } from '../../../packages/ui/jsx/lib/chatTextParts';
import { mentionAt } from '../../../packages/ui/jsx/lib/mentionAt';
import { setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const found = (text: string, names: string[] = []): string[] =>
  textPartsOf(text, names)
    .filter((part) => part.kind !== 'text')
    .map((part) => part.text);

describe('links in a text', () => {
  test.each([
    ['The plan is at https://example.com/plan.', 'https://example.com/plan'],
    ['(see https://example.com/a)', 'https://example.com/a'],
    ['https://example.com/a_(b)', 'https://example.com/a_(b)'],
    ['計画はhttps://example.com/planです。', 'https://example.com/planです'],
    ['「https://example.com/plan」を見て', 'https://example.com/plan'],
    ['https://example.com/?a=1&b=2, please', 'https://example.com/?a=1&b=2'],
  ])('%s', (text, link) => {
    expect(found(text)).toEqual([link]);
  });
  test('no address of another kind, and none without a place', () => {
    expect(found('example.com ftp://example.com mailto:ada@example.com https://')).toEqual([]);
  });
});

describe('names in a text', () => {
  test('the longest name that fits', () => {
    expect(found('Hi @Ada Lovelace', ['Ada', 'Ada Lovelace'])).toEqual(['@Ada Lovelace']);
  });
  test('not in a word or in the address of a mail, but beside Japanese', () => {
    expect(found('@Adam ada@Ada', ['Ada'])).toEqual([]);
    expect(found('では@葵さん、＠葵', ['葵'])).toEqual(['@葵', '＠葵']);
  });
  test('not in a link', () => {
    expect(found('https://example.com/@Ada', ['Ada'])).toEqual(['https://example.com/@Ada']);
  });
});

describe('ChatText', () => {
  test('a link opens a new tab, and the reader stands out from the others', () => {
    draw(ui.ChatText, {
      mentions: ['Ada'],
      me: ['Aoi'],
      children: '@Ada and @Aoi: https://example.com/a',
    });
    const link = one('a');
    expect([
      link.getAttribute('href'),
      link.getAttribute('target'),
      link.getAttribute('rel'),
    ]).toEqual(['https://example.com/a', '_blank', 'noreferrer']);
    expect(all('.soroe-mention').map((el) => el.classList.contains('is-me'))).toEqual([
      false,
      true,
    ]);
  });
  test('without names only the links are found', () => {
    draw(ui.ChatText, { children: '@Ada https://example.com' });
    expect([all('.soroe-mention').length, all('a').length]).toEqual([0, 1]);
  });
});

describe('the name that is being written', () => {
  const people = ['Ada Lovelace', 'Grace Hopper', '葵'].map((title) => ({ id: title, title }));
  const at = (text: string, caret = text.length) => {
    const mention = mentionAt(text, caret, people);
    return mention && [mention.from, ...mention.items.map((item) => item.title)];
  };
  test.each([
    ['@', [0, 'Ada Lovelace', 'Grace Hopper', '葵']],
    ['Hi @lov', [3, 'Ada Lovelace']],
    ['Hi @ada l', [3, 'Ada Lovelace']],
    ['では＠葵', [2, '葵']],
  ])('%s opens the list', (text, expected) => {
    expect(at(text)).toEqual(expected);
  });
  test.each([
    'no sign',
    'ada@gr',
    '@ ada',
    '@nobody',
    '@Ada Lovelace ',
    '@Ada Lovelace a',
    '@ada\n',
    `@${'a'.repeat(41)}`,
  ])('%j does not', (text) => {
    expect(at(text)).toBeUndefined();
  });
  test('only what is before the caret counts', () => {
    expect(at('@gr and more', 3)).toEqual([0, 'Grace Hopper']);
  });
});
