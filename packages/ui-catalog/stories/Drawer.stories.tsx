/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Button, ConfirmDialog, Drawer, NavList, type ConfirmDialogProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * Relatives of `Dialog`. `<Button opens={id}>` opens them.
 *
 * - `Drawer`: comes from the edge of the window. For navigation on small screens, or the details of
 *   a row
 * - `ConfirmDialog`: asks before something that cannot be undone. Say in the title what it is
 *   about, and on the button what it does, not "OK". If it can be undone, do not ask: a `Toast`
 *   with "Undo" is better
 */
const meta: Meta<ConfirmDialogProps> = {
  title: 'Components/Drawer',
  component: ConfirmDialog,
  subcomponents: { Drawer },
  args: {
    id: 'confirm',
    title: 'Delete “Report”?',
    description: 'It cannot be brought back.',
    confirmLabel: 'Delete',
    onConfirm: fn(),
  },
};
export default meta;

/** Shown open. */
export const ConfirmOpen: StoryObj<ConfirmDialogProps> = {
  render: (args) => (
    <>
      <Button opens={args.id}>Delete…</Button>
      <ConfirmDialog {...args} />
    </>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete…' }));
    await expect(await canvas.findByRole('alertdialog')).toBeVisible();
  }),
};
export const Side: StoryObj<ConfirmDialogProps> = {
  render: () => (
    <>
      <Button opens="pages">Pages</Button>
      <Drawer id="pages" title="Pages" side="start">
        <NavList
          label="Pages"
          items={[
            { title: 'Home', href: '#home', current: true },
            { title: 'Docs', href: '#docs' },
          ]}
        />
      </Drawer>
    </>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Pages' });
    await userEvent.click(button);
    const drawer = await canvas.findByRole('dialog', { name: 'Pages' });
    await waitFor(() => expect(drawer.getBoundingClientRect().left).toBe(0));
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(drawer).not.toBeVisible());
    await expect(button).toHaveFocus();
  }),
};
/**
 * A sheet from the bottom, as phone apps have them. It is as high as what is in it. Pulling the
 * handle down closes it; so do the close button and Escape.
 */
export const Bottom: StoryObj<ConfirmDialogProps> = {
  render: () => (
    <>
      <Button opens="sort">Sort…</Button>
      <Drawer id="sort" title="Sort the reports" side="bottom">
        <NavList
          label="Sort the reports"
          items={[
            { title: 'Newest first', href: '?sort=new', current: true },
            { title: 'Oldest first', href: '?sort=old' },
            { title: 'By name', href: '?sort=name' },
          ]}
        />
      </Drawer>
    </>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Sort…' });
    await userEvent.click(button);
    const sheet = await canvas.findByRole('dialog', { name: 'Sort the reports' });
    await expect(sheet).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(sheet).not.toBeVisible());
    await expect(button).toHaveFocus();
    await userEvent.click(button);
    await expect(sheet).toBeVisible();
  }),
};
/** Shown open. The automatic checks look at its colors and its edges too. */
export const Open: StoryObj<ConfirmDialogProps> = {
  render: () => (
    <>
      <Button opens="details">Details</Button>
      <Drawer id="details" title="Details of the first report">
        It was made yesterday.
      </Drawer>
    </>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Details' }));
    await expect(await canvas.findByText('It was made yesterday.')).toBeVisible();
  }),
};
export const Confirm: StoryObj<ConfirmDialogProps> = {
  render: (args) => (
    <>
      <Button opens={args.id}>Delete…</Button>
      <ConfirmDialog {...args} />
    </>
  ),
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete…' }));
    const dialog = await canvas.findByRole('alertdialog', { name: 'Delete “Report”?' });
    await expect(dialog).toHaveAccessibleDescription('It cannot be brought back.');
    await expect(canvas.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
    await expect(args.onConfirm).toHaveBeenCalledOnce();
    await waitFor(() => expect(dialog).not.toBeVisible());
  }),
};

function Deleting({ fails, ...props }: ConfirmDialogProps & { fails: boolean }) {
  const [state, setState] = useState<'ready' | 'busy' | 'failed'>('ready');
  return (
    <>
      <Button opens={props.id}>Delete…</Button>
      <ConfirmDialog
        {...props}
        busy={state === 'busy'}
        error={state === 'failed' ? 'It could not be deleted. Try again.' : undefined}
        onConfirm={() => {
          setState('busy');
          setTimeout(() => setState(fails ? 'failed' : 'ready'), 600);
        }}
      />
    </>
  );
}

/**
 * With `busy` the dialog stays until the answer is there. Nothing in it can be pressed, and it
 * closes by itself when that went well.
 */
export const Busy: StoryObj<ConfirmDialogProps> = {
  render: (args) => <Deleting {...args} fails={false} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete…' }));
    const dialog = await canvas.findByRole('alertdialog');
    const confirm = canvas.getByRole('button', { name: 'Delete' });
    await userEvent.click(confirm);
    await expect(confirm).toHaveFocus();
    await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    await expect(dialog).toBeVisible();
    await waitFor(() => expect(dialog).not.toBeVisible());
  }),
};

/** When it did not work, the dialog stays open with the `error`, and the same button tries again. */
export const Failure: StoryObj<ConfirmDialogProps> = {
  render: (args) => <Deleting {...args} fails />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete…' }));
    await canvas.findByRole('alertdialog');
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(canvas.getByRole('alert')).toHaveTextContent('It could not be deleted. Try again.'),
    );
    await expect(canvas.getByRole('button', { name: 'Delete' })).toHaveFocus();
  }),
};
