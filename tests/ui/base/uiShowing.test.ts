/** What Soroe UI shows of things and people: the parts that are there only when asked for, and what a screen reader gets. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const { jsx } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const texts = (selector: string): string[] => all(selector).map((el) => el.textContent);
const classes = (selector: string): string[] => all(selector).map((el) => el.className);

describe('a place with nothing in it', () => {
  test('has only its text until more is given', () => {
    draw(ui.Empty, { children: 'Nothing yet' });
    expect(one('.soroe-empty').innerHTML).toBe('Nothing yet');
  });
  test('with a title, an icon and a button, each has its place', () => {
    draw(ui.Empty, {
      icon: jsx('svg', { 'data-own': '' }),
      title: 'No results',
      children: 'Search for less.',
      actions: jsx(ui.Button, { children: 'Clear' }),
    });
    expect(all('.soroe-empty-icon svg[data-own]')).toHaveLength(1);
    expect(texts('strong.soroe-empty-title')).toEqual(['No results']);
    expect(texts('.soroe-empty-actions button')).toEqual(['Clear']);
  });
});

describe('a notice', () => {
  test('has no button to close it unless the app takes it away', () => {
    draw(ui.Notice, { children: 'Saved' });
    expect(all('button')).toEqual([]);
    expect(all('.soroe-actions')).toEqual([]);
  });
  test('tells the app when its button is pressed, under the name it was given', () => {
    const onClose = mock();
    draw(ui.Notice, { title: 'Almost full', children: '4.6 of 5 GB', onClose });
    expect(texts('strong.soroe-title')).toEqual(['Almost full']);
    // A screen reader that reads the notice as it appears reads a `title` after the name
    expect(named('Close').hasAttribute('title')).toBe(false);
    named('Close').click();
    expect(onClose).toHaveBeenCalledTimes(1);
    draw(ui.Notice, { children: 'x', onClose, closeLabel: 'Hide' });
    expect(named('Hide').localName).toBe('button');
  });
  test('its own buttons come before the one that closes it', () => {
    draw(ui.Notice, {
      children: 'Deleted',
      actions: jsx(ui.Button, { children: 'Undo' }),
      onClose: () => undefined,
    });
    expect(
      all('.soroe-actions button').map((el) => el.textContent || el.getAttribute('aria-label')),
    ).toEqual(['Undo', 'Close']);
  });
});

describe('a card', () => {
  test('is only a box until it gets a title or a footer', () => {
    draw(ui.Card, { children: 'Text' });
    expect(one('.soroe-card').innerHTML).toBe('Text');
  });
  test('its title is a heading only with a level', () => {
    draw(ui.Card, { title: 'Members', children: 'Text' });
    expect(one('.soroe-title').localName).toBe('strong');
    draw(ui.Card, { title: 'Members', level: 3 as const, actions: 'more', footer: 'Yesterday' });
    expect(one('.soroe-title').localName).toBe('h3');
    expect(texts('.soroe-head > .soroe-actions')).toEqual(['more']);
    expect(texts('.soroe-footer')).toEqual(['Yesterday']);
  });
  test('what it does can stand without a title', () => {
    draw(ui.Card, { actions: 'more' });
    expect(all('.soroe-title')).toEqual([]);
    expect(texts('.soroe-head')).toEqual(['more']);
  });
});

describe('people', () => {
  test('a picture that cannot be loaded becomes the letters, and another picture gets its try', async () => {
    draw(ui.Avatar, { name: 'Ada Lovelace', src: '/a.png' });
    one('img').dispatchEvent(new Event('error'));
    await flush();
    expect(texts('[role="img"]')).toEqual(['AL']);
    draw(ui.Avatar, { name: 'Ada Lovelace', src: '/b.png' });
    expect(one('img').getAttribute('src')).toBe('/b.png');
  });
  test('small and square are classes of their own', () => {
    draw(ui.Avatar, { name: 'Ada', size: 's' as const, square: true });
    expect(one('span').className).toBe('soroe-avatar is-s is-square');
  });
  test('a group shows as many as it may, and counts the rest in words', () => {
    const people = ['Ada', 'Grace', 'Alan', 'Linus'].map((name) => ({ name }));
    draw(ui.AvatarGroup, { label: 'Members', people, max: 2 });
    expect(named('Members').getAttribute('role')).toBe('group');
    expect(texts('[role="img"]')).toEqual(['A', 'G', '+2']);
    expect(named('2 more').className).toBe('soroe-avatar soroe-more');
    draw(ui.AvatarGroup, { label: 'Members', people, size: 's' as const });
    expect(classes('[role="img"]')).toEqual(Array.from({ length: 4 }, () => 'soroe-avatar is-s'));
    draw(ui.AvatarGroup, { label: 'Members', people, max: 0, size: 's' as const });
    expect(named('3 more').className).toBe('soroe-avatar soroe-more is-s');
  });
});

describe('a rating', () => {
  const stars = (): HTMLInputElement[] => all('input') as HTMLInputElement[];
  test('is one radio button a star, named by its place, with the chosen one checked', () => {
    draw(ui.Rating, { label: 'Your rating', value: 2, max: 3 });
    expect(named('Your rating').getAttribute('role')).toBe('radiogroup');
    expect(stars().map((el) => [el.getAttribute('aria-label'), el.checked])).toEqual([
      ['1 of 3', false],
      ['2 of 3', true],
      ['3 of 3', false],
    ]);
  });
  test('tells the star that is chosen', () => {
    const onChange = mock<(value: number) => void>();
    draw(ui.Rating, { label: 'Your rating', value: 1, onChange });
    stars()[2]?.click();
    expect(onChange.mock.calls).toEqual([[3]]);
  });
  test('is sent under its name, and belongs to no form without one', () => {
    draw(ui.Rating, { label: 'Your rating', name: 'stars', defaultValue: 4 });
    expect(stars().map((el) => [el.name, el.getAttribute('form'), el.value])[3]).toEqual([
      'stars',
      null,
      '4',
    ]);
    expect(
      stars()
        .filter((el) => el.checked)
        .map((el) => el.value),
    ).toEqual(['4']);
    draw(ui.Rating, { label: 'Your rating' });
    const [first] = stars();
    expect(first?.name).not.toBe('');
    expect(first?.getAttribute('form')).toBe(first?.name ?? null);
    expect(new Set(stars().map((el) => el.name)).size).toBe(1);
  });
  test('off, none of its stars can be chosen', () => {
    draw(ui.Rating, { label: 'Your rating', value: 1, disabled: true });
    expect(stars().every((el) => el.disabled)).toBe(true);
  });
  test('only shown, it is one picture with its value, and a half star is half filled', () => {
    draw(ui.Rating, { label: 'Rating', value: 2.5, max: 4, readOnly: true });
    expect(named('Rating: 2.5 of 4').getAttribute('role')).toBe('img');
    expect(all('input')).toEqual([]);
    expect(all('.soroe-part').map((el) => el.style.width)).toEqual(['100%', '100%', '50%', '0%']);
    draw(ui.Rating, { label: 'Rating', value: 9, max: 2, readOnly: true });
    expect(named('Rating: 2 of 2').localName).toBe('span');
    draw(ui.Rating, { label: 'Rating', readOnly: true });
    expect(named('Rating: 0 of 5').localName).toBe('span');
  });
});

describe('a number that matters', () => {
  test('has its name and its value, and the rest only when given', () => {
    draw(ui.Stat, { label: 'Orders', value: '12' });
    expect(texts('.soroe-stat > *')).toEqual(['Orders', '12']);
  });
  test.each([
    ['up', 'arrowUp'],
    ['down', 'arrowDown'],
    ['flat', 'minus'],
  ] as const)('a trend that goes %s draws %s, which is not read', async (trend, drawing) => {
    const drawings = await import('../../../packages/icons/src/drawings');
    draw(ui.Stat, {
      label: 'Orders',
      value: '12',
      change: '3 more',
      trend,
      tone: 'danger' as const,
    });
    expect(one('.soroe-change').className).toBe('soroe-change is-danger');
    expect(one('.soroe-change svg').getAttribute('aria-hidden')).toBe('true');
    expect(one('.soroe-change svg path').getAttribute('d')).toBe(drawings[drawing]);
  });
  test('a change without a trend has no arrow, and a hint comes last', () => {
    draw(ui.Stat, { label: 'Orders', value: '12', change: 'As before', hint: 'At 9:00' });
    expect(all('.soroe-change svg')).toEqual([]);
    expect(one('.soroe-change').className).toBe('soroe-change');
    expect(texts('.soroe-stat > :last-child')).toEqual(['At 9:00']);
  });
  test('says the number it was before in front of the number it is now', () => {
    draw(ui.Stat, { label: 'Time', before: '3.6 hours', value: '11.5 hours', size: 'l' as const });
    expect(one('.soroe-values').textContent).toBe('Before 3.6 hours Now 11.5 hours');
    expect(one('.soroe-stat').className).toBe('soroe-stat soroe-size-l');
    draw(ui.Stat, { label: 'Time', value: '11.5 hours' });
    expect(one('.soroe-stat').textContent).toBe('Time11.5 hours');
  });
});

describe('a timeline', () => {
  test('is an ordered list with a name, and each thing has only the parts it was given', () => {
    draw(ui.Timeline, {
      label: 'History',
      children: [
        jsx(ui.TimelineItem, { title: 'Sent' }),
        jsx(ui.TimelineItem, {
          title: 'Paid',
          time: 'Monday',
          tone: 'success' as const,
          icon: jsx('svg', { 'data-own': '' }),
          children: 'By card',
        }),
      ],
    });
    expect(named('History').localName).toBe('ol');
    expect(classes('li')).toEqual(['soroe-item', 'soroe-item is-success']);
    expect(classes('li > [aria-hidden="true"]')).toEqual(['soroe-dot', 'soroe-dot has-icon']);
    expect(all('.soroe-dot svg[data-own]')).toHaveLength(1);
    expect(texts('strong')).toEqual(['Sent', 'Paid']);
    expect(texts('.soroe-time')).toEqual(['Monday']);
    expect(texts('.soroe-text')).toEqual(['By card']);
  });
});

describe('progress as a ring', () => {
  const arc = (): string => one('circle + circle').style.strokeDasharray;
  test('says how far it is, and draws that much of the ring', () => {
    draw(ui.ProgressCircle, { label: 'Tests', value: 12, max: 30 });
    const ring = named('Tests');
    expect(
      ['role', 'aria-valuenow', 'aria-valuemin', 'aria-valuemax'].map((n) => ring.getAttribute(n)),
    ).toEqual(['progressbar', '12', '0', '30']);
    expect(arc()).toBe('40 100');
  });
  test('stays between nothing and all, also when nothing is to do', () => {
    draw(ui.ProgressCircle, { label: 'Tests', value: 50, max: 30 });
    expect([named('Tests').getAttribute('aria-valuenow'), arc()]).toEqual(['30', '100 100']);
    draw(ui.ProgressCircle, { label: 'Tests', value: -1, max: 30 });
    expect(arc()).toBe('0 100');
    draw(ui.ProgressCircle, { label: 'Tests', value: 0, max: 0 });
    expect(arc()).toBe('0 100');
  });
  test('only a large one has room for text, which is for the eye', () => {
    draw(ui.ProgressCircle, { label: 'Tests', value: 1, max: 2, children: '50%' });
    expect(named('Tests').textContent).toBe('');
    draw(ui.ProgressCircle, {
      label: 'Tests',
      value: 1,
      max: 2,
      size: 'l' as const,
      children: '50%',
    });
    expect(named('Tests').className).toBe('soroe-circle is-l');
    expect(one('.soroe-inside').getAttribute('aria-hidden')).toBe('true');
    draw(ui.ProgressCircle, { label: 'Tests', value: 1, max: 2, size: 'l' as const });
    expect(all('.soroe-inside')).toEqual([]);
  });
});

describe('small things around others', () => {
  test('joined buttons are one group with a name', () => {
    draw(ui.ButtonGroup, { label: 'History', className: 'own', children: 'x' });
    expect(named('History').getAttribute('role')).toBe('group');
    expect(named('History').className).toBe('soroe-button-group own');
  });
  test('a box keeps the shape it was given, 16 by 9 if none', () => {
    draw(ui.AspectRatio, { children: 'x' });
    const ratio = (): number => Number.parseFloat(one('.soroe-aspect').style.aspectRatio);
    expect(ratio()).toBe(16 / 9);
    draw(ui.AspectRatio, { ratio: 1, className: 'own', children: 'x' });
    expect(ratio()).toBe(1);
    expect(one('.soroe-aspect').className).toBe('soroe-aspect own');
  });
  test('a part that opens has an arrow of its own before its title', () => {
    draw(ui.Disclosure, { title: 'Details', children: 'More' });
    expect(one('summary').firstElementChild?.localName).toBe('svg');
    expect(one('summary svg').getAttribute('aria-hidden')).toBe('true');
  });
});
