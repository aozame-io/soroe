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
import {
  MenuField,
  Select as SelectField,
  Tool,
  ToolButton,
  ToolMenu,
  ToolSelect,
  ToolSeparator,
} from '@soroe/ui/preact';

import { inEnglish } from './language';

import s from './layout.module.css';

type Args = { onClick: () => void; onChange: (value: string) => void };

/**
 * Parts of a toolbar.
 *
 * - `ToolButton` is only an icon. Add the shortcut to its `label` (`Zoom in [⌥ +]`)
 * - `ToolSelect` chooses one, `ToolMenu` several. A `MenuField` puts a field below its checkboxes
 * - For attributes that `ToolButton` does not have, such as `aria-expanded`, use `Tool`. It has the
 *   same size and holds only an icon
 * - `ToolSeparator` goes only between groups with different roles
 */
const meta: Meta<Args> = {
  title: 'Components/Toolbar',
  subcomponents: { ToolButton, ToolMenu, ToolSelect, ToolSeparator, MenuField },
  args: { onClick: fn(), onChange: fn() },
};
export default meta;

export const Buttons: StoryObj<Args> = {
  render: ({ onClick }) => (
    <div className={s['row']}>
      <ToolButton icon={<ReloadIcon />} label="Remount" onClick={onClick} />
      <ToolSeparator />
      <ToolButton icon={<GridIcon />} label="Grid" pressed onClick={onClick} />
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

/**
 * `iconOnly` is for what changes now and then. The value is in the name and the tooltip, and the
 * button is colored while something is chosen.
 */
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
/** With a field below the checkboxes. It stays open after a choice, so several can be changed in a row. */
export const Fields: StoryObj<Args> = {
  parameters: { docs: { story: { inline: false, height: '200px' } } },
  render: ({ onChange }) => (
    <ToolMenu
      icon={<GridIcon />}
      label="View"
      items={[
        { id: 'grid', title: 'Grid', checked: true },
        { id: 'outline', title: 'Outline', checked: false },
      ]}
      onToggle={(id) => onChange(id)}
    >
      <MenuField label="Zoom">
        <SelectField defaultValue="100">
          <option value="100">100%</option>
          <option value="200">200%</option>
        </SelectField>
      </MenuField>
    </ToolMenu>
  ),
  play: inEnglish(async ({ canvas, canvasElement, userEvent, args }) => {
    const summary = canvasElement.querySelector('summary');
    if (summary === null) throw new Error('no menu');
    await userEvent.click(summary);
    await expect(canvas.getByRole('checkbox', { name: 'Grid' })).toBeChecked();
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Outline' }));
    await expect(args.onChange).toHaveBeenCalledWith('outline');
    await expect(canvas.getByRole('combobox', { name: 'Zoom' })).toBeVisible();
  }),
};
