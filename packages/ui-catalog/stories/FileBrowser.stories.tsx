/** @jsxImportSource #jsx */
import { FolderOpenIcon, PencilIcon, TrashIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Empty, FileBrowser, MenuItem, type FileBrowserProps } from '@soroe/ui/preact';

import { useState, type ReactNode } from '#jsx';

import { FIRST, type Stored } from './files/data';
import { inEnglish } from './language';

type Props = FileBrowserProps<Stored>;

const TOP = FIRST.filter((file) => file.parent === null && file.isDeleted !== true);

/** Keeps what the user does, as an app would. */
function Folder({ items: first, selected: chosen, ...props }: Props) {
  const [items, setItems] = useState(first);
  const [selected, setSelected] = useState<readonly string[]>(chosen ?? []);
  const [renaming, setRenaming] = useState<string | undefined>(undefined);
  const without = (gone: readonly Stored[]): void => {
    setItems(items.filter((item) => !gone.includes(item)));
    setSelected([]);
  };
  const menu = (some: Stored[]): ReactNode => (
    <>
      {some.length === 1 ? (
        <MenuItem
          title="Rename"
          icon={<PencilIcon />}
          keys="F2"
          onClick={() => setRenaming(some[0]?.id)}
        />
      ) : null}
      <MenuItem title="Move to the trash" icon={<TrashIcon />} onClick={() => without(some)} />
    </>
  );
  return (
    <FileBrowser
      {...props}
      items={items}
      selected={selected}
      onSelect={setSelected}
      menu={menu}
      renaming={renaming}
      onRenaming={setRenaming}
      onRename={({ id }, name) => {
        const at = items.findIndex((item) => item.id === id);
        const item = items[at];
        if (item !== undefined) setItems(items.with(at, { ...item, name }));
      }}
      onDelete={without}
      onMove={(some, folder) => {
        without(some);
        props.onMove?.(some, folder);
      }}
    />
  );
}

/**
 * The files and folders of a storage, as rows or as tiles.
 *
 * - A press chooses a file. Shift and Ctrl or Cmd choose more. A press on the name, a double click,
 *   Enter or a tap opens it
 * - Everything has a key: arrows, Space, F2, Delete, Ctrl+A, and the first letters of a name
 * - Files are dragged into a folder with `onMove`, and dropped from the computer with `onFiles`. Offer
 *   the same in the `menu` and with a button: not everyone drags
 * - It keeps no files and sends nothing. Your app does, and gives the new `items`
 */
const meta: Meta<Props> = {
  title: 'Components/FileBrowser',
  component: FileBrowser,
  render: (args) => <Folder {...args} />,
  args: { label: 'My files', items: TOP, onOpen: fn(), onMove: fn(), onFiles: fn() },
  argTypes: {
    view: { options: ['list', 'tiles'], control: 'inline-radio' },
    items: { control: false },
    columns: { control: false },
    empty: { control: false },
  },
};
export default meta;

type Story = StoryObj<Props>;

export const Default: Story = {
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Quarterly report.pdf' }));
    await expect(args.onOpen).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Choose Jingle.mp3' }));
    await expect(canvas.getByRole('row', { name: /Jingle\.mp3/u })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await userEvent.keyboard('{F2}');
    const field = await canvas.findByRole('textbox');
    await userEvent.clear(field);
    await userEvent.type(field, 'Song.mp3{Enter}');
    await waitFor(() => expect(canvas.getByRole('row', { name: /Song\.mp3/u })).toHaveFocus());
  }),
};
/** For pictures and videos. The arrow keys go in all four directions. */
export const Tiles: Story = { args: { view: 'tiles' } };
/**
 * `'modified'` and `'size'` are there already. A column of your own is written as in a `DataTable`.
 */
export const OwnColumn: Story = {
  args: {
    columns: [
      {
        id: 'owner',
        title: 'Owned by',
        sortable: true,
        value: ({ owner }) => owner,
        cell: ({ owner }) => owner,
      },
      'modified',
    ],
  },
};
/** A file on its way is in the list at once, with `busy` and its `progress`. */
export const OnTheirWay: Story = {
  args: {
    items: [
      ...TOP.slice(0, 4),
      { id: 'a', parent: null, owner: 'Aoi Tanaka', name: 'Coffee.jpg', busy: true, progress: 0.4 },
      { id: 'b', parent: null, owner: 'Aoi Tanaka', name: 'Lighthouse.jpg', busy: true },
    ],
  },
};
/** `loading` before the first files are there. */
export const FirstLoad: Story = { args: { items: [], loading: true } };
/** `empty` says what can be done here. */
export const NoFiles: Story = {
  args: {
    items: [],
    empty: (
      <Empty icon={<FolderOpenIcon />} title="This folder is empty">
        Drop files here, or press “Upload”.
      </Empty>
    ),
  },
};
