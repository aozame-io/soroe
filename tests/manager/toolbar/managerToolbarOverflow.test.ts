/** The "…" button of the toolbar, with made-up sizes: happy-dom has no layout. */
import { beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は setupDom の後に import する）
import type * as Overflow from '../../../src/ui/manager/toolbar/toolbarOverflow';
import { flush, setupDom } from '../../support/dom';
import { $, $$, bootManager, entry, key, managerConfigScript } from '../../support/managerBoot';

setupDom(managerConfigScript({ dev: false }));

let toolsForBox: typeof Overflow.toolsForBox;
let room = 0;

const row = (): (string | undefined)[] =>
  $$('[data-slot]')
    .filter((el) => el.closest('[data-tool-box]') === null)
    .map((el) => el.dataset['slot']);
const boxed = (): (string | undefined)[] =>
  $$('[data-tool-box] [data-slot]').map((el) => el.dataset['slot']);
const more = (): HTMLElement => $('[data-more-tools]');
const isOpen = (): boolean => !$('[data-tool-box]').hasAttribute('hidden');
const inBox = (label: string): HTMLElement => $(`[data-tool-box] [aria-label^="${label}"]`);

/** The same as a window of another width: happy-dom's ResizeObserver never calls back. */
async function resize(width: number): Promise<void> {
  room = width;
  document.fonts.dispatchEvent(new Event('loadingdone'));
  await flush();
}

beforeAll(async () => {
  await bootManager({ url: '/?path=/story/card--basic', entries: [entry('Card', 'Basic')] });
  ({ toolsForBox } = await import('../../../src/ui/manager/toolbar/toolbarOverflow'));
  Object.defineProperty($('[role="toolbar"]'), 'clientWidth', { get: () => room });
  // Every tool is 100 wide; the line between two kinds of tools takes no room
  spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function size(
    this: HTMLElement,
  ) {
    const isLine =
      this.parentElement?.dataset['line'] === '' && this.previousElementSibling === null;
    return new DOMRect(0, 0, isLine ? 0 : 100, 28);
  });
});
beforeEach(async () => {
  key('Escape', {}, $('[role="toolbar"]'));
  await resize(5000);
});

test('the tools used least go first; the button takes room only when it is there', () => {
  const tools = ['zoom', 'mine', 'copy', 'storybook/viewport'].map((id) => ({ id, width: 10 }));
  const inside = (width: number, always = false): string[] => [
    ...toolsForBox(tools, 0, width, { more: 10, always }),
  ];
  expect(inside(40)).toEqual([]);
  expect(inside(40, true)).toEqual(['copy']);
  expect(inside(39)).toEqual(['mine', 'copy']);
  expect(inside(20)).toEqual(['zoom', 'mine', 'copy']);
  expect(inside(10)).toEqual(['storybook/viewport', 'zoom', 'mine', 'copy']);
});

test('all tools are in the row while there is room, and back in it when there is again', async () => {
  const all = row();
  expect(all).toContain('copy');
  expect($$('[data-more-tools]')).toEqual([]);
  await resize(600);
  expect(row()).toEqual(['storybook/viewport', 'remount', 'fullscreen']);
  expect(new Set([...row(), ...boxed()])).toEqual(new Set(all));
  await resize(5000);
  expect(row()).toEqual(all);
});

test('the button opens the box, where an icon has its name beside it', async () => {
  await resize(600);
  expect(isOpen()).toBe(false);
  more().click();
  expect(isOpen()).toBe(true);
  expect(more().getAttribute('aria-expanded')).toBe('true');
  expect(inBox('Copy link').dataset['label']).toBe('Copy link');
  more().click();
  expect(isOpen()).toBe(false);
});

test('a tool that is done closes the box; zooming and a list do not', async () => {
  await resize(600);
  more().click();
  inBox('Zoom in').click();
  inBox('Reset zoom').click();
  expect(isOpen()).toBe(true);
  inBox('Background color').click();
  expect(isOpen()).toBe(true);
  expect(inBox('Background color').getAttribute('aria-expanded')).toBe('true');
  $$('[role="option"]')[0]?.click();
  expect(isOpen()).toBe(false);
  expect(document.activeElement).toBe(more());

  more().click();
  inBox('Open canvas').focus();
  const open = spyOn(globalThis, 'open').mockReturnValue(null);
  inBox('Open canvas').click();
  open.mockRestore();
  expect(isOpen()).toBe(false);
  expect(document.activeElement).toBe(more());
});

test('Escape, a press elsewhere, the focus elsewhere and the canvas close it', async () => {
  await resize(600);
  const closes = (act: () => void): void => {
    more().click();
    expect(isOpen()).toBe(true);
    act();
    expect(isOpen()).toBe(false);
  };
  closes(() => {
    inBox('Copy link').focus();
    key('Escape', {}, inBox('Copy link'));
  });
  expect(document.activeElement).toBe(more());
  closes(() => void document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })));
  closes(() => void document.body.dispatchEvent(new Event('focusin', { bubbles: true })));
  closes(() => void globalThis.dispatchEvent(new Event('blur')));
});

test('the button says that something in the closed box is on', async () => {
  await resize(600);
  expect(more().title).toBe('More tools');
  more().click();
  inBox('Apply outlines').click();
  await flush();
  expect(isOpen()).toBe(false);
  expect(more().title).toBe('More tools (some are on)');
});

test('no width of the window makes a tool go in and out of the box for ever', async () => {
  // As the browser lays them out: a line is 1 wide, with 6 on each side and 2 before the tool
  let asked = 0;
  const sizes = spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function size(this: HTMLElement) {
      asked += 1;
      if (asked > 20_000) throw new Error('drawn again and again');
      const isLine =
        this.parentElement?.dataset['line'] === '' && this.previousElementSibling === null;
      const tool = 'line' in this.dataset ? 115 : 100;
      return new DOMRect(0, 0, isLine ? 1 : tool, 28);
    },
  );
  const real = globalThis.getComputedStyle;
  const styles = spyOn(globalThis, 'getComputedStyle').mockImplementation((el: Element) => {
    if ('line' in (el as HTMLElement).dataset) return { columnGap: '2px' } as CSSStyleDeclaration;
    if (el.parentElement?.dataset['line'] === '')
      return { marginInlineStart: '6px', marginInlineEnd: '6px' } as CSSStyleDeclaration;
    return real(el);
  });
  const widths = Array.from({ length: 150 }, (_, i) => 300 + i * 10);
  // oxlint-disable-next-line no-restricted-syntax -- 1 つの画面の幅を順番に変える
  for (const width of widths) {
    asked = 0;
    // oxlint-disable-next-line no-await-in-loop -- 1 つの画面の幅を順番に変える
    await resize(width);
    expect(asked).toBeLessThan(2000);
  }
  styles.mockRestore();
  sizes.mockRestore();
});
