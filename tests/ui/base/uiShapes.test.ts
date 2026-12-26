/** Tabs of which some cannot be chosen. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { setupDom } from '../../dom';
import { all, clear, draw } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/soroe');

afterEach(clear);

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
