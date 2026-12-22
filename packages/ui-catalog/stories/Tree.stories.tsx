/** @jsxImportSource #jsx */
import { FileIcon, FileTextIcon, FolderIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Tree, type TreeItem, type TreeProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

const FILES: TreeItem[] = [
  {
    id: 'src',
    title: 'src',
    icon: <FolderIcon />,
    children: [
      {
        id: 'src/jsx',
        title: 'jsx',
        icon: <FolderIcon />,
        children: [{ id: 'src/jsx/button', title: 'button.tsx', icon: <FileIcon /> }],
      },
      { id: 'src/keys', title: 'keys.ts', icon: <FileIcon /> },
    ],
  },
  { id: 'docs', title: 'docs', icon: <FolderIcon />, children: [] },
  { id: 'readme', title: 'README.md', icon: <FileTextIcon /> },
];

/**
 * フォルダーのように、中に中があるものです。
 *
 * - 右の矢印で開いて中へ、左の矢印で閉じて外へ。上と下、Home と End、題の先頭の文字でも動く
 * - Tab キーで止まるのは 1 か所だけ
 * - ページの行き先を並べるだけなら `NavList`
 */
const meta: Meta<TreeProps> = {
  title: '部品/Tree',
  component: Tree,
  args: { label: 'Files', items: FILES, expanded: ['src'], selected: 'src/keys' },
  argTypes: { items: { control: false } },
};
export default meta;

function Files({ expanded: first, selected: chosen, ...props }: TreeProps) {
  const [expanded, setExpanded] = useState([...first]);
  const [selected, setSelected] = useState(chosen);
  return (
    <Tree
      {...props}
      expanded={expanded}
      onExpand={setExpanded}
      selected={selected}
      onSelect={setSelected}
    />
  );
}

export const Default: StoryObj<TreeProps> = {
  render: (args) => <Files {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const item = (name: string) => canvas.getByRole('treeitem', { name });
    await userEvent.tab();
    await expect(item('keys.ts')).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    await waitFor(() => expect(item('jsx')).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(item('jsx')).toHaveAttribute('aria-expanded', 'true'));
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(item('button.tsx')).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(item('button.tsx')).toHaveAttribute('aria-selected', 'true'));
    await userEvent.click(canvas.getByText('docs'));
    await waitFor(() => expect(item('docs')).toHaveAttribute('aria-expanded', 'true'));
  }),
};
