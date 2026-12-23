/** @jsxImportSource #jsx */
import {
  GridIcon,
  LanguageIcon,
  PaletteIcon,
  PointerIcon,
  ReloadIcon,
  ResetIcon,
  RulerIcon,
} from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, screen } from '@soroe/soroe/test';
import { Tool, ToolButton, ToolMenu, ToolSelect, ToolSeparator } from '@soroe/ui/preact';

import { inEnglish } from './language';

import s from './layout.module.css';

type Args = { onClick: () => void; onChange: (value: string) => void };

/**
 * ツールバーの部品です。
 *
 * - `ToolButton` はアイコンだけ。`label` にはショートカットも添える（`Zoom in [⌥ +]`）
 * - 1 つ選ぶなら `ToolSelect`、いくつも選ぶなら `ToolMenu`
 * - `ToolButton` に無い属性（`aria-expanded` など）が要るときは `Tool`。大きさは同じで、中身はアイコンだけ
 * - 役割の違うまとまりの間にだけ `ToolSeparator` を置く
 */
const meta: Meta<Args> = {
  title: '部品/Toolbar',
  subcomponents: { ToolButton, ToolMenu, ToolSelect, ToolSeparator },
  args: { onClick: fn(), onChange: fn() },
};
export default meta;

export const Buttons: StoryObj<Args> = {
  render: ({ onClick }) => (
    <div className={s['row']}>
      <ToolButton icon={<ReloadIcon />} label="Remount" onClick={onClick} />
      <ToolSeparator />
      <ToolButton icon={<GridIcon />} label="Grid" active onClick={onClick} />
      <ToolButton icon={<RulerIcon />} label="Measure" disabled onClick={onClick} />
      <Tool title="Reset" aria-label="Reset" aria-keyshortcuts="R" onClick={onClick}>
        <ResetIcon />
      </Tool>
    </div>
  ),
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('button', { name: 'Grid', pressed: true })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Remount' }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  }),
};

export const Select: StoryObj<Args> = {
  parameters: { docs: { story: { inline: false, height: '160px' } } },
  render: ({ onChange }) => (
    <ToolSelect
      label="Theme"
      prefix={<PaletteIcon />}
      items={[
        { value: 'light', title: 'Light' },
        { value: 'dark', title: 'Dark' },
      ]}
      value="light"
      onChange={onChange}
    />
  ),
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    canvas.getByRole('button', { name: 'Theme: Light' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    // The list hangs on <body>, outside the story
    await userEvent.click(screen.getByRole('option', { name: 'Dark' }));
    await expect(args.onChange).toHaveBeenCalledWith('dark');
  }),
};

/** ときどき変えるだけのものは `iconOnly`。値は名前とツールチップにあり、選んでいる間は色が付く */
export const IconOnly: StoryObj<Args> = {
  parameters: { docs: { story: { inline: false, height: '160px' } } },
  render: ({ onChange }) => (
    <ToolSelect
      label="Language"
      prefix={<LanguageIcon />}
      iconOnly
      items={[
        { value: '', title: 'Automatic' },
        { value: 'ja', title: '日本語' },
      ]}
      value="ja"
      onChange={onChange}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Language: 日本語' })).toHaveTextContent('');
  },
};

export const Menu: StoryObj<Args> = {
  parameters: { docs: { story: { inline: false, height: '160px' } } },
  render: ({ onChange }) => (
    <ToolMenu
      icon={<PointerIcon />}
      label="Pseudo states"
      items={[
        { id: 'hover', title: ':hover', checked: true },
        { id: 'focus', title: ':focus', checked: false },
      ]}
      onToggle={(id) => onChange(id)}
    />
  ),
  play: inEnglish(async ({ canvas, canvasElement, userEvent, args }) => {
    const summary = canvasElement.querySelector('summary');
    if (summary === null) throw new Error('no menu');
    await userEvent.click(summary);
    await userEvent.click(canvas.getByRole('checkbox', { name: ':focus' }));
    await expect(args.onChange).toHaveBeenCalledWith('focus');
    await userEvent.keyboard('{Escape}');
    await expect(summary).toHaveFocus();
    await expect(canvas.getByLabelText(':focus')).not.toBeVisible();
    await userEvent.click(summary);
  }),
};
