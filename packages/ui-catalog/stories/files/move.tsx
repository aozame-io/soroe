/** @jsxImportSource #jsx */
import { FolderIcon } from '@soroe/icons';
import { Button, Dialog, DialogActions, Stack, Tree, type TreeItem } from '@soroe/ui/preact';

import { useMemo, useState } from '#jsx';

import { folderTree, type Stored } from './data';

/** The id of the row for the top, which is no folder of its own. */
const TOP = 'top';

const withIcons = (items: readonly TreeItem[]): TreeItem[] =>
  items.map(({ children, ...item }) => ({
    ...item,
    icon: <FolderIcon />,
    ...(children === undefined ? {} : { children: withIcons(children) }),
  }));

type MoveProps = {
  id: string;
  files: readonly Stored[];
  /** What is moved. */
  moving: readonly Stored[];
  onMove: (items: readonly Stored[], to: string | null) => void;
};

/** Where to put the files: the way without dragging, for the keyboard, a finger and a screen reader. */
export function MoveDialog({ id, files, moving, onMove }: MoveProps) {
  const [expanded, setExpanded] = useState<string[]>([TOP]);
  const [to, setTo] = useState<string | undefined>(undefined);
  const items = useMemo(() => {
    const ids = moving.map((item) => item.id);
    return withIcons([{ id: TOP, title: 'My files', children: folderTree(files, ids) }]);
  }, [files, moving]);
  const now = moving[0]?.parent ?? TOP;
  return (
    <Dialog
      id={id}
      title="Move to a folder"
      onClose={() => {
        setTo(undefined);
      }}
    >
      <Stack>
        <Tree
          label="Folders"
          items={items}
          expanded={expanded}
          onExpand={setExpanded}
          selected={to}
          onSelect={setTo}
        />
        <DialogActions>
          <Button closes={id}>Cancel</Button>
          <Button
            tone="primary"
            closes={id}
            disabled={to === undefined || to === now}
            onClick={() => {
              if (to !== undefined) onMove(moving, to === TOP ? null : to);
            }}
          >
            Move here
          </Button>
        </DialogActions>
      </Stack>
    </Dialog>
  );
}
