/** The tool that shows what is chosen, and the name of a choice of several parts. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/soroe');
const { toolSelect } = await import('../../../packages/ui/src/toolSelect');

afterEach(clear);

describe('a tool to choose with', () => {
  const tool = (value: string | undefined, first: string) =>
    toolSelect({
      label: 'Theme',
      value,
      onChange: () => undefined,
      items: [
        { value: first, title: 'None' },
        { value: 'dark', title: 'Dark' },
      ],
    });
  test('stands out only when there is something to take back', () => {
    const isActive = (el: HTMLElement): boolean => el.classList.contains('is-active');
    expect(isActive(tool('dark', ''))).toBe(true);
    expect(isActive(tool('', ''))).toBe(false);
    expect(isActive(tool(undefined, ''))).toBe(false);
    expect(isActive(tool('dark', 'light'))).toBe(false); // one of them always holds
  });
});

describe('the fields with buttons', () => {
  test('the parts of a choice are one group with a name', () => {
    const items = ['a', 'b'].map((id) => ({ id, title: id }));
    draw(ui.SegmentedControl, { label: 'View', items, selected: 'a', onSelect: mock() });
    expect(one('[role="radiogroup"]').getAttribute('aria-label')).toBe('View');
    const names = all('input').map((el) => el.getAttribute('name'));
    expect(names[0]).not.toBe('');
    expect(names[0]).toBe(names[1] ?? null);
  });
});
