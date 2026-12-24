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
  Empty,
  Meter,
  NavList,
  Progress,
  Stack,
  VisuallyHidden,
} from '@soroe/ui/preact';

import type { ReactElement } from '#jsx';

import type { Stored } from './data';
import type { Download } from './useStorage';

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

/** How far a download is, at the bottom of the window: it stays there in every folder. */
export function DownloadBar({ now, onCancel }: { now: Download; onCancel: () => void }) {
  return (
    <Card className={s['download']}>
      <DownloadProgress {...now} />
      <Button quiet size="s" onClick={onCancel}>
        Cancel
      </Button>
    </Card>
  );
}

export function DownloadProgress({ name, progress }: Download) {
  return (
    <Progress
      className={s['progress']}
      label={name}
      value={progress}
      max={1}
      text={`${String(Math.round(progress * 100))}%`}
    />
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
