/** @jsxImportSource #jsx */
import { LinkIcon, MoonIcon, PlusIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Button, CommandPalette, type CommandPaletteProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

type Args = CommandPaletteProps & { onRun: () => void };

/**
 * Find anything the app can do by its name, and run it.
 *
 * - `<Button opens={id}>` opens it. For a shortcut such as ⌘K, the app calls `showModal()`
 * - Do not put actions only here. It is a faster way to what menus and buttons do too
 * - Put other words that people may type in `keywords`
 */
const meta: Meta<Args> = {
  title: 'Components/CommandPalette',
  component: CommandPalette,
  args: {
    id: 'commands',
    title: 'Commands',
    searchLabel: 'Find a command',
    onRun: fn(),
  },
  render: ({ onRun, ...args }) => (
    <>
      <Button opens={args.id}>Commands…</Button>
      <CommandPalette
        {...args}
        commands={[
          { id: 'new', title: 'New story', icon: <PlusIcon />, keys: 'N', group: 'Stories', onRun },
          { id: 'copy', title: 'Copy the link', icon: <LinkIcon />, group: 'Stories', onRun },
          {
            id: 'dark',
            title: 'Dark theme',
            icon: <MoonIcon />,
            keywords: 'night',
            group: 'View',
            onRun,
          },
        ]}
      />
    </>
  ),
};
export default meta;

export const Default: StoryObj<Args> = {
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole('button', { name: 'Commands…' });
    await userEvent.click(button);
    const field = await canvas.findByRole('combobox', { name: 'Find a command' });
    await expect(field).toHaveFocus();
    await userEvent.type(field, 'night');
    await waitFor(() => expect(canvas.getAllByRole('option')).toHaveLength(1));
    await userEvent.keyboard('{Enter}');
    await expect(args.onRun).toHaveBeenCalledOnce();
    await waitFor(() => expect(button).toHaveFocus());
  }),
};
/** Shown open. */
export const Open: StoryObj<Args> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Commands…' }));
    await expect(await canvas.findByRole('option', { name: /^New story/u })).toBeVisible();
  }),
};
