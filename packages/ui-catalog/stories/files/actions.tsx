/** @jsxImportSource #jsx */
import {
  DownloadIcon,
  MoveIcon,
  PencilIcon,
  ShareIcon,
  StarIcon,
  TrashIcon,
  UndoIcon,
} from '@soroe/icons';
import { Button, MenuItem, MenuSeparator } from '@soroe/ui/preact';

import type { Stored } from './data';

type Files = readonly Stored[];

/** What can be done with files. */
export type Doing = {
  isTrash: boolean;
  toTrash: (files: Files) => void;
  restore: (files: Files) => void;
  download: (files: Files) => void;
  star: (files: Files, on: boolean) => void;
  setRenaming: (id: string) => void;
  /** Says which files the dialog that opens is about. */
  setAsked: (files: Files) => void;
};

type ActionsProps = Doing & { files: Files };

/** The menu of a file, or of all chosen ones. */
export function FileActions({ files, isTrash, ...doing }: ActionsProps) {
  const { toTrash, restore, download, star, setRenaming, setAsked } = doing;
  const ask = (): void => setAsked(files);
  const [one] = files;
  if (one === undefined) return null;
  if (isTrash)
    return (
      <>
        <MenuItem title="Restore" icon={<UndoIcon />} onClick={() => restore(files)} />
        <MenuItem
          title="Delete for good…"
          icon={<TrashIcon />}
          opens="files-delete"
          onClick={ask}
        />
      </>
    );
  const isAlone = files.length === 1;
  const isStarred = files.every(({ starred }) => starred === true);
  return (
    <>
      {isAlone ? (
        <MenuItem title="Share…" icon={<ShareIcon />} opens="files-share" onClick={ask} />
      ) : null}
      <MenuItem title="Download" icon={<DownloadIcon />} onClick={() => download(files)} />
      <MenuItem
        title={isStarred ? 'Remove the star' : 'Add a star'}
        icon={<StarIcon />}
        onClick={() => star(files, !isStarred)}
      />
      <MenuSeparator />
      {isAlone ? (
        <MenuItem
          title="Rename"
          icon={<PencilIcon />}
          keys="F2"
          onClick={() => setRenaming(one.id)}
        />
      ) : null}
      <MenuItem title="Move…" icon={<MoveIcon />} opens="files-move" onClick={ask} />
      <MenuItem title="Move to the trash" icon={<TrashIcon />} onClick={() => toTrash(files)} />
    </>
  );
}

const quiet = { quiet: true, size: 's' } as const;

/** The buttons of the bar that shows while files are chosen. */
export function ChosenActions({ files, isTrash, ...doing }: ActionsProps) {
  const { toTrash, restore, download, setAsked } = doing;
  const ask = (): void => setAsked(files);
  return isTrash ? (
    <>
      <Button {...quiet} onClick={() => restore(files)}>
        Restore
      </Button>
      <Button {...quiet} opens="files-delete" onClick={ask}>
        Delete for good…
      </Button>
    </>
  ) : (
    <>
      <Button {...quiet} onClick={() => download(files)}>
        Download
      </Button>
      <Button {...quiet} opens="files-move" onClick={ask}>
        Move…
      </Button>
      <Button {...quiet} onClick={() => toTrash(files)}>
        Move to the trash
      </Button>
    </>
  );
}
