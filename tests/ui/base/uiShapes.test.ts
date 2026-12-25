/** Choices as cards, the shapes of what is loading, and a tab that cannot be chosen. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const { jsx } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

describe('a choice as a card', () => {
  const input = (): HTMLInputElement => one('input') as HTMLInputElement;
  test('is a label around a radio button or a checkbox, so that all of it can be pressed', () => {
    draw(ui.ChoiceCard, { type: 'radio' as const, name: 'plan', value: 'team', title: 'Team' });
    expect(one('label').className).toBe('soroe-card');
    expect([input().type, input().name, input().value]).toEqual(['radio', 'plan', 'team']);
    expect(one('label').textContent).toBe('Team');
    expect(all('.soroe-icon, .soroe-more')).toEqual([]);
  });
  test('the place of the focus line comes right after the input', () => {
    draw(ui.ChoiceCard, { type: 'checkbox' as const, title: 'Team' });
    expect(input().nextElementSibling?.className).toBe('soroe-ring');
  });
  test('with more words and an icon, each has its place, and the icon is not read', () => {
    draw(ui.ChoiceCard, {
      type: 'checkbox' as const,
      title: 'Team',
      icon: jsx('svg', {}),
      children: 'Ten members.',
      className: 'mine',
      accent: '#0a7',
    });
    expect(one('.soroe-icon').getAttribute('aria-hidden')).toBe('true');
    expect(one('.soroe-more').textContent).toBe('Ten members.');
    expect(one('label').classList.contains('mine')).toBe(true);
    expect(one('label').style.getPropertyValue('--soroe-accent')).toBe('#0a7');
  });
  test('without `checked` the browser keeps it; with it, the app does, and is told of a press', () => {
    const changed = mock();
    draw(ui.ChoiceCard, { type: 'checkbox' as const, title: 'Team', defaultChecked: true });
    expect(input().checked).toBe(true);
    input().click();
    expect(input().checked).toBe(false);
    clear();
    draw(ui.ChoiceCard, {
      type: 'checkbox' as const,
      title: 'Team',
      checked: false,
      onChange: changed,
    });
    input().click();
    expect(changed.mock.calls).toEqual([[true]]);
  });
  test('one that is off cannot be chosen', () => {
    draw(ui.ChoiceCard, { type: 'radio' as const, title: 'Company', disabled: true });
    expect(input().disabled).toBe(true);
  });
});

describe('the shape of what is loading', () => {
  const box = (): HTMLElement => one('.soroe-skeleton');
  test('is lines of text unless another is asked for', () => {
    draw(ui.Skeleton, { lines: 3 });
    expect([box().className, box().children.length]).toEqual(['soroe-skeleton', 3]);
  });
  test('a circle is as high as it is wide', () => {
    draw(ui.Skeleton, { shape: 'circle' as const, width: '40px', height: '10px' });
    expect(box().classList.contains('is-circle')).toBe(true);
    expect([box().style.width, box().style.height, box().children.length]).toEqual([
      '40px',
      '40px',
      1,
    ]);
  });
  test('a box takes its width and height, and its own where none is given', () => {
    draw(ui.Skeleton, { shape: 'box' as const, width: '50%', height: '96px' });
    expect([box().style.width, box().style.height]).toEqual(['50%', '96px']);
    draw(ui.Skeleton, { shape: 'box' as const });
    expect(box().getAttribute('style') ?? '').toBe('');
    expect(box().getAttribute('aria-hidden')).toBe('true');
  });
});

describe('a tab that cannot be chosen', () => {
  const items = [
    { id: 'a', title: 'A', disabled: true },
    { id: 'b', title: 'B' },
    { id: 'c', title: 'C', disabled: true },
  ];
  const tabs = (): HTMLButtonElement[] => all('[role="tab"]') as HTMLButtonElement[];
  test('is off, and a press on it chooses nothing', () => {
    const chosen = mock();
    draw(ui.Tabs, { label: 'Views', items, selected: 'b', onSelect: chosen });
    expect(tabs().map((tab) => tab.disabled)).toEqual([true, false, true]);
    tabs()[0]?.click();
    expect(chosen).not.toHaveBeenCalled();
  });
  test('with none selected, the Tab key gets in at the first one that can be', () => {
    draw(ui.Tabs, { label: 'Views', items, selected: undefined, onSelect: () => undefined });
    expect(tabs().map((tab) => tab.tabIndex)).toEqual([-1, 0, -1]);
  });
  test('the arrows pass it', () => {
    draw(ui.Tabs, {
      label: 'Views',
      items: [...items, { id: 'd', title: 'D' }],
      selected: 'b',
      onSelect: () => undefined,
    });
    tabs()[1]?.focus();
    tabs()[1]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement?.textContent).toBe('D');
  });
});
