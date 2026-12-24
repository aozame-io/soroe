/** @jsxImportSource #jsx */
import { ResetIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { Button, ButtonGroup, ButtonLink, IconButton, type ButtonProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * A button for an action. Its label is a verb that says what will happen.
 *
 * - `tone="primary"` is for the one action that matters most in a view. `danger` is for what cannot
 *   be undone
 * - `quiet` is for bars and rows: no frame until it is pointed at. In a narrow row, add `size="s"`
 * - A button that sends a form needs `type="submit"`. Without it, it is a `button`
 * - To open or close a dialog, give `opens` / `closes` the `id` of the dialog instead of using
 *   `onClick`
 * - While people wait after a press, `busy`: the focus stays, and another press does nothing
 * - In tight places such as rows and tables, use `IconButton`. For a link that looks like a button,
 *   use `ButtonLink`
 * - Buttons for one thing, such as back and forward, can be joined in a `ButtonGroup`. Give it a
 *   `label` that says what they share
 */
const meta: Meta<ButtonProps> = {
  title: 'Components/Button',
  component: Button,
  subcomponents: { ButtonLink, IconButton, ButtonGroup },
  args: {
    children: 'Save',
    tone: 'neutral',
    quiet: false,
    size: 'm',
    disabled: false,
    busy: false,
    onClick: fn(),
  },
  argTypes: {
    tone: { options: ['neutral', 'primary', 'danger'], control: 'inline-radio' },
    size: { options: ['s', 'm'], control: 'inline-radio' },
  },
};
export default meta;

export const Default: StoryObj<ButtonProps> = {
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  }),
};
export const Primary: StoryObj<ButtonProps> = { args: { tone: 'primary' } };
export const Danger: StoryObj<ButtonProps> = { args: { tone: 'danger', children: 'Delete' } };
export const Quiet: StoryObj<ButtonProps> = { args: { quiet: true, children: 'Run tests' } };
export const Small: StoryObj<ButtonProps> = { args: { size: 's', children: 'Exclude' } };
export const Disabled: StoryObj<ButtonProps> = { args: { disabled: true } };
export const Busy: StoryObj<ButtonProps> = {
  args: { busy: true, tone: 'primary' },
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole('button', { name: 'Save' });
    await userEvent.click(button);
    await expect(args.onClick).not.toHaveBeenCalled();
    await expect(button).toHaveFocus();
  }),
};
export const IconOnly: StoryObj<ButtonProps> = {
  render: ({ onClick }) => (
    <IconButton icon={<ResetIcon />} label="Reset all controls" onClick={onClick} />
  ),
};
export const IconOnlyBusy: StoryObj<ButtonProps> = {
  render: ({ onClick }) => (
    <IconButton icon={<ResetIcon />} label="Reset all controls" busy onClick={onClick} />
  ),
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Reset all controls' }));
    await expect(args.onClick).not.toHaveBeenCalled();
  }),
};
export const Link: StoryObj<ButtonProps> = {
  render: () => <ButtonLink href="https://aozame-io.github.io/soroe/">Documentation</ButtonLink>,
};

/** Joined into one shape, with one line between two buttons. Screen readers hear the `label` once. */
export const Group: StoryObj<ButtonProps> = {
  render: () => (
    <ButtonGroup label="History">
      <Button>Undo</Button>
      <Button>Redo</Button>
      <Button disabled>Reset</Button>
    </ButtonGroup>
  ),
  play: inEnglish(async ({ canvas }) => {
    const group = canvas.getByRole('group', { name: 'History' });
    await expect(group.querySelectorAll('button')).toHaveLength(3);
  }),
};
