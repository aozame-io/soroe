/** @jsxImportSource #jsx */
import { ComponentIcon, FileIcon, FileTextIcon, FolderIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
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
 * Things in things, like folders.
 *
 * - The right arrow opens and goes in, the left arrow closes and goes out. Up, down, Home, End and
 *   the first letters of a title move too
 * - The Tab key stops at one place only
 * - For a plain list of places to go, use `NavList`
 * - Draw your own rows with `children`. If a row has links or buttons, Enter presses the first
 * - Thousands of rows are fine: what is in view comes first, the rest right after, so find in page
 *   works
 * - Content that is fetched when a folder is opened: `loading` and `error` of the item say how it goes
 */
const meta: Meta<TreeProps> = {
  title: 'Components/Tree',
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

/** A row may have a mark or links in it. `nameId` goes on the element that names the row. */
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
  parameters: {
    // On 5,500 rows these two take 12 seconds. The rows are those of `Default`, which has them checked
    a11y: { rules: { 'color-contrast': { enabled: false }, 'target-size': { enabled: false } } },
  },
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

/**
 * Folders that are fetched when they are opened. `onExpand` gets the id of the folder. Give it
 * `children: []` and `loading` until its content is there, or `error`. The arrows reach the line that
 * says so, and Enter on it calls `onRetryItem`.
 */
export const OnDemand: StoryObj<TreeProps> = {
  args: {
    items: [
      { id: 'src', title: 'src', icon: <FolderIcon />, children: [], loading: true },
      {
        id: 'docs',
        title: 'docs',
        icon: <FolderIcon />,
        children: [],
        error: 'The folder could not be loaded.',
      },
      { id: 'tests', title: 'tests', icon: <FolderIcon />, children: [] },
    ],
    expanded: ['src', 'docs'],
    selected: 'docs',
    onRetryItem: fn(),
  },
  render: (args) => <Files {...args} />,
  play: inEnglish(async ({ args, canvas, userEvent }) => {
    const docs = canvas.getByRole('treeitem', { name: 'docs' });
    await expect(canvas.getByRole('status')).toHaveTextContent('src: Loading');
    await userEvent.tab();
    await expect(docs).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(document.activeElement).toHaveTextContent('Try again'));
    await userEvent.keyboard('{Enter}');
    await expect(args.onRetryItem).toHaveBeenCalledWith('docs');
    await waitFor(() => expect(docs).toHaveFocus());
  }),
};
