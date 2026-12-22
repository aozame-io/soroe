import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, screen } from '@soroe/soroe/test';
import { icon, toolButton, toolMenu, toolSelect, toolSeparator } from '@soroe/ui';

import { row } from './row';

type Args = { onClick: () => void; onChange: (value: string) => void };

/**
 * ツールバーの部品。アドオンにも `@soroe/soroe/manager` から同じものを出しています。
 *
 * - `toolButton` はアイコンだけ。名前（`title`）にはショートカットも添える（`Zoom in [⌥ +]`）
 * - 入・切のあるものは `active` を渡す。色だけでなく `aria-pressed` にも入る
 * - 1 つ選ぶなら `toolSelect`（アイコンと今の値のボタンから一覧が開く）、いくつも選ぶなら `toolMenu`
 * - 役割の違うまとまりの間にだけ `toolSeparator` を置く
 */
const meta: Meta<Args> = {
  title: '部品/Toolbar',
  args: { onClick: fn(), onChange: fn() },
};
export default meta;

export const Buttons: StoryObj<Args> = {
  render: ({ onClick }) =>
    row(
      toolButton('reload', 'Remount', onClick),
      toolSeparator(),
      toolButton('grid', 'Grid', onClick, true),
      toolButton('outline', 'Outline', onClick),
      toolButton('ruler', 'Measure', onClick, false, true),
    ),
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('button', { name: 'Grid' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Remount' }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const Select: StoryObj<Args> = {
  parameters: { docs: { story: { inline: false, height: '160px' } } },
  render: ({ onChange }) =>
    toolSelect({
      label: 'Theme',
      prefix: icon('palette'),
      items: [
        { value: 'light', title: 'Light' },
        { value: 'dark', title: 'Dark' },
      ],
      value: 'light',
      onChange,
    }),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Theme: Light' }));
    // The list hangs on <body>, outside the story
    await userEvent.click(screen.getByRole('option', { name: 'Dark' }));
    await expect(args.onChange).toHaveBeenCalledWith('dark');
  },
};

export const Menu: StoryObj<Args> = {
  parameters: { docs: { story: { inline: false, height: '160px' } } },
  render: ({ onChange }) =>
    toolMenu({
      icon: 'pointer',
      label: 'Pseudo states',
      items: [
        { id: 'hover', title: ':hover', checked: true },
        { id: 'focus', title: ':focus', checked: false },
      ],
      onToggle: onChange,
    }),
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    const summary = canvasElement.querySelector('summary');
    if (summary === null) throw new Error('no menu');
    await userEvent.click(summary);
    await userEvent.click(canvas.getByRole('checkbox', { name: ':focus' }));
    await expect(args.onChange).toHaveBeenCalledWith('focus', true);
  },
};
