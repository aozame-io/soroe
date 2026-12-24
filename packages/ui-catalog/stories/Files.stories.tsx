/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import { FIRST } from './files/data';
import { FilesApp, type FilesProps } from './files/filesApp';
import { inEnglish } from './language';

/**
 * A storage for files, made of the components alone: folders, uploads, a preview, sharing and a
 * trash. Copy the files of `stories/files/`, and put your requests in `useStorage.ts`. Nothing is
 * sent from here.
 */
const meta: Meta<FilesProps> = {
  title: 'Examples/File storage',
  component: FilesApp,
  argTypes: { files: { control: false } },
};
export default meta;

type Story = StoryObj<FilesProps>;

export const Files: Story = {};
/** Open a folder and come back with the links above it. */
export const OpenFolder: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.dblClick(canvas.getByRole('row', { name: /Photos/u }));
    await expect(await canvas.findByRole('heading', { level: 1 })).toHaveTextContent('Photos');
    await expect(canvas.getByRole('row', { name: /Lighthouse\.jpg/u })).toBeVisible();
    await userEvent.click(
      canvas.getAllByRole('link', { name: 'My files' }).at(-1) ?? document.body,
    );
    await waitFor(() =>
      expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('My files'),
    );
  }),
};
export const Tiles: Story = { args: { view: 'tiles' } };
/** The bar above the list has what can be done with the chosen ones. */
export const Chosen: Story = { args: { selected: ['report', 'budget', 'slides'] } };
/** Files on their way are in the list at once. */
export const Uploading: Story = {
  args: {
    files: [
      ...FIRST,
      {
        id: 'sending',
        parent: null,
        owner: 'Aoi Tanaka',
        name: 'Team photo.jpg',
        size: 4_200_000,
        modified: '2026-12-23',
        busy: true,
        progress: 0.4,
      },
    ],
  },
};
/** The downloads stay at the bottom in every folder. Each can be stopped while it is on its way. */
export const Downloading: Story = {
  args: { selected: ['report', 'logo'] },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Download' }));
    await expect(
      await canvas.findByRole('progressbar', { name: 'Downloading Chosen files.zip' }),
    ).toBeVisible();
    const done = { name: 'Remove Chosen files.zip' };
    await userEvent.click(await canvas.findByRole('button', done, { timeout: 5000 }));
    await expect(canvas.queryByText('Chosen files.zip')).toBeNull();
  }),
};
export const Preview: Story = { args: { preview: 'hills' } };
/** A table that is kept as text, in the viewer for it. The arrows go through its cells, not the files. */
export const TablePreview: Story = {
  args: { page: '/files/shop', preview: 'stock' },
  play: inEnglish(async ({ canvas }) => {
    await expect(await canvas.findByRole('grid', { name: 'Stock.csv' })).toBeVisible();
  }),
};
/** A file that the app cannot show: its sign, and a way to download it. */
export const NoPreview: Story = { args: { preview: 'logo' } };
export const EmptyFolder: Story = { args: { page: '/files/contracts' } };
export const Trash: Story = { args: { page: '/trash' } };
/** Moving without dragging: from the menu, or from the bar. */
export const Move: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Choose Meeting notes.md' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Move…' }));
    const dialog = await canvas.findByRole('dialog', { name: 'Move to a folder' });
    await expect(dialog).toBeVisible();
    await userEvent.click(canvas.getByRole('treeitem', { name: 'New shop' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Move here' }));
    await waitFor(() => expect(canvas.queryByRole('row', { name: /Meeting notes/u })).toBeNull());
    await userEvent.click(await canvas.findByRole('button', { name: 'Undo' }));
    await expect(await canvas.findByRole('row', { name: /Meeting notes/u })).toBeVisible();
  }),
};
