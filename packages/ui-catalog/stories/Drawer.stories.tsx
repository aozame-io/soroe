/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { Button, ConfirmDialog, Drawer, NavList, type ConfirmDialogProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * `Dialog` の仲間です。開くのは `<Button opens={id}>`。
 *
 * - `Drawer`: 窓の端から出る。小さい画面の行き先や、選んだ行のくわしい中身に使う
 * - `ConfirmDialog`: 取り消せないことの前に聞く。題に何のことか、ボタンに何をするかを書く（「OK」にしない）。
 *   取り消せることなら、聞かずにして、`Toast` に「元に戻す」を置くほうがよい
 */
const meta: Meta<ConfirmDialogProps> = {
  title: '部品/Drawer',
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

/** 開いたままの見本。 */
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
    await expect(drawer.getBoundingClientRect().left).toBe(0);
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await expect(drawer).not.toBeVisible();
    await expect(button).toHaveFocus();
  }),
};
/** 開いたままの見本。色やはみ出しを、自動の検査でも見る。 */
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
    await expect(dialog).not.toBeVisible();
  }),
};
