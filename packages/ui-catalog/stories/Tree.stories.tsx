/** @jsxImportSource #jsx */
import { ComponentIcon, FileIcon, FileTextIcon, FolderIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Dot, Tree, type TreeItem, type TreeProps, type TreeRow } from '@soroe/ui/preact';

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
 * - 行の中身は `children` で描ける。リンクやボタンを置くと、Enter で最初の 1 つが押される
 * - 何千行あってもよい。見える分を先に出し、残りはすぐ後から足す。ページ内検索でも見つかる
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

/** 状態の印やリンクを、行の中に置けます。名前にする要素は `nameId` で教えます。 */
const drawRow = ({ item, level }: TreeRow) => (
  <span
    style={{ display: 'flex', gap: 8, alignItems: 'center', paddingInlineStart: level * 16 - 8 }}
  >
    <a id={`name-${item.id}`} href={`#${item.id}`} tabIndex={-1}>
      {item.title}
    </a>
    {item.children === undefined ? <Dot tone="success" /> : null}
  </span>
);

export const OwnContent: StoryObj<TreeProps> = {
  render: (args) => (
    <Files {...args} nameId={({ id }) => `name-${id}`}>
      {drawRow}
    </Files>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('treeitem', { name: 'keys.ts' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(location.hash).toBe('#src/keys'));
  },
};

/** Enough to be drawn in rounds. The accessibility check of all rows grows with their square: 5,500 took 12 seconds. */
const MANY: TreeItem[] = Array.from({ length: 200 }, (_, i) => ({
  id: `c${String(i)}`,
  title: `Component ${String(i)}`,
  icon: <ComponentIcon />,
  children: Array.from({ length: 10 }, (__, k) => ({
    id: `c${String(i)}-${String(k)}`,
    title: `Story ${String(i)}.${String(k)}`,
    icon: <FileIcon />,
  })),
}));

export const Thousands: StoryObj<TreeProps> = {
  args: { label: 'Stories', items: MANY, expanded: MANY.map(({ id }) => id), selected: 'c0-0' },
  render: (args) => <Files {...args} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    // 2,200 rows: a busy machine takes longer than the usual second
    const slow = { timeout: 10_000 };
    const busy = (): boolean => canvas.getByRole('tree').hasAttribute('aria-busy');
    await waitFor(() => expect(document.activeElement).toHaveTextContent('Story 199.9'), slow);
    await waitFor(() => expect(busy()).toBe(false), slow);
  },
};
