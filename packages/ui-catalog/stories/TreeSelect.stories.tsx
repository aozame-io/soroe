/** @jsxImportSource #jsx */
import { FileTextIcon, FolderIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { TreeSelect, type TreeSelectProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

const FOLDERS = [
  {
    id: 'docs',
    title: 'Docs',
    icon: <FolderIcon />,
    children: [
      { id: 'guide', title: 'Guide', icon: <FolderIcon />, children: [] },
      { id: 'install', title: 'Install', icon: <FileTextIcon /> },
    ],
  },
  { id: 'pictures', title: 'Pictures', icon: <FolderIcon />, children: [] },
];

/**
 * One item out of a tree, such as a folder to move a file to.
 *
 * - The tree opens below the field, with the way to what is chosen open
 * - The keys are those of `Tree`: the arrows move and open, Enter chooses, Escape closes
 * - With `leavesOnly`, an item that holds others only opens and closes
 * - For a flat list, use `RichSelect` or `Select`
 */
const meta: Meta<TreeSelectProps> = {
  title: 'Components/TreeSelect',
  component: TreeSelect,
  args: { 'aria-label': 'Move to', placeholder: 'Choose a folder', items: FOLDERS, value: 'guide' },
  argTypes: { items: { control: false }, onChange: { control: false } },
};
export default meta;

function Kept({ value: first, ...props }: TreeSelectProps) {
  const [value, setValue] = useState(first);
  return <TreeSelect {...props} value={value} onChange={setValue} />;
}

export const Default: StoryObj<TreeSelectProps> = {
  render: (args) => <Kept {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('combobox', { name: 'Move to' });
    await expect(field).toHaveTextContent('Guide');
    await userEvent.click(field);
    await waitFor(() => expect(canvas.getByRole('treeitem', { name: 'Guide' })).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(field).toHaveTextContent('Install'));
    await expect(field).toHaveFocus();
  }),
};
/** Nothing is chosen yet, and only the items that hold no others can be. */
export const LeavesOnly: StoryObj<TreeSelectProps> = {
  args: { value: undefined, leavesOnly: true },
  render: (args) => <Kept {...args} />,
};
