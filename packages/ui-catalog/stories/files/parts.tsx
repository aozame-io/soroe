/** @jsxImportSource #jsx */
import {
  CloudIcon,
  FolderOpenIcon,
  SearchIcon,
  StarIcon,
  TrashIcon,
  UsersIcon,
} from '@soroe/icons';
import {
  Button,
  Card,
  DownloadList,
  DownloadStatus,
  Empty,
  Meter,
  NavList,
  Stack,
  VisuallyHidden,
  type DownloadsState,
} from '@soroe/ui/preact';

import type { ReactElement } from '#jsx';

import type { Stored } from './data';
import { sourceOf } from './server';

import s from './filesApp.module.css';

/** The signs behind a name. */
export function Marks({ starred, people }: Pick<Stored, 'starred' | 'people'>) {
  const isShared = people !== undefined && people.length > 1;
  return (
    <>
      {starred === true ? (
        <span title="Starred">
          <StarIcon />
          <VisuallyHidden>Starred</VisuallyHidden>
        </span>
      ) : null}
      {isShared ? (
        <span title="Shared">
          <UsersIcon />
          <VisuallyHidden>Shared</VisuallyHidden>
        </span>
      ) : null}
    </>
  );
}

/** What stands in the place of the files where there are none. */
export function Nothing({ section, isSearching }: { section: string; isSearching: boolean }) {
  if (isSearching)
    return (
      <Empty icon={<SearchIcon />} title="No file has this name">
        Look in another folder, or write less of the name.
      </Empty>
    );
  if (section === 'trash') return <Empty icon={<TrashIcon />} title="The trash is empty" />;
  if (section === 'starred')
    return (
      <Empty icon={<StarIcon />} title="No file has a star">
        Give one to what you open often.
      </Empty>
    );
  return (
    <Empty icon={<FolderOpenIcon />} title="This folder is empty">
      Drop files here, or press “Upload”.
    </Empty>
  );
}

/** The downloads, at the bottom of the window: they stay there in every folder. */
export function Downloads({ of }: { of: DownloadsState }) {
  const { items, cancel, retry, remove } = of;
  if (items.length === 0) return null;
  return (
    <Card className={s['downloads']}>
      <DownloadList
        label="Downloads"
        items={items}
        onCancel={cancel}
        onRetry={retry}
        onRemove={remove}
      />
    </Card>
  );
}

/** Downloads the file that the preview shows. How far it is stands in the place of the button. */
export function DownloadOne({ file, of }: { file: Stored; of: DownloadsState }) {
  const item = of.items.findLast(({ name }) => name === file.name);
  return (
    <>
      <DownloadStatus
        className={s['one']}
        item={item}
        onCancel={of.cancel}
        onRetry={of.retry}
        onRemove={of.remove}
      />
      {item === undefined ? (
        <Button quiet onClick={() => of.start(sourceOf([file]), file.name)}>
          Download
        </Button>
      ) : null}
    </>
  );
}

/** The places at the side, and how full the storage is. */
export function Pages({ section }: { section: string }) {
  const page = (id: string, title: string, icon: ReactElement) => ({
    href: `/${id}`,
    title,
    icon,
    current: section === id,
  });
  return (
    <Stack>
      <NavList
        label="Places"
        items={[
          page('files', 'My files', <CloudIcon />),
          page('starred', 'Starred', <StarIcon />),
          page('trash', 'Trash', <TrashIcon />),
        ]}
      />
      <div className={s['storage']}>
        <Meter label="Storage" value={8.2} max={15} text="8.2 of 15 GB" />
      </div>
    </Stack>
  );
}
