/** @jsxImportSource #jsx */
import { FolderPlusIcon, UploadIcon } from '@soroe/icons';
import {
  AppLayout,
  Breadcrumbs,
  Button,
  ConfirmDialog,
  FileBrowser,
  FilePreview,
  Heading,
  SearchField,
  SegmentedControl,
  SelectionBar,
  sortFiles,
  Stack,
  Toasts,
  UiProvider,
  useToast,
  useUi,
  type DroppedFile,
  type Column,
  type Sort,
} from '@soroe/ui/preact';

import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { ChosenActions, FileActions, type Doing } from './actions';
import { pathTo, type Stored } from './data';
import { Details } from './details';
import { insideOf } from './inside';
import { MoveDialog } from './move';
import { DownloadBar, DownloadProgress, Marks, Nothing, Pages } from './parts';
import { ShareDialog } from './share';
import { useStorage, type Storage } from './useStorage';

export type FilesProps = {
  /** The address that is open: `/files`, `/files/photos`, `/starred` or `/trash`. */
  page?: string;
  view?: 'list' | 'tiles';
  selected?: readonly string[];
  /** The file that the preview shows at first. */
  preview?: string;
  /** What is in the storage at first. */
  files?: readonly Stored[];
};

const OWN: readonly Column<Stored>[] = [
  {
    id: 'owner',
    title: 'Owned by',
    sortable: true,
    value: ({ owner }) => owner,
    cell: ({ owner }) => owner,
  },
];
const COLUMNS = [...OWN, 'modified', 'size'] as const;
const VIEWS = [
  { id: 'list', title: 'List' },
  { id: 'tiles', title: 'Tiles' },
] as const;
const idsOf = (files: readonly Stored[]): string[] => files.map(({ id }) => id);

const withMarks = (file: Stored): Stored => ({
  ...file,
  marks: <Marks starred={file.starred} people={file.people} />,
});

const TITLES: Record<string, string> = { starred: 'Starred', trash: 'Trash' };

type BrowserProps = Omit<FilesProps, 'files' | 'page'> & {
  page: string;
  onPage: (page: string) => void;
  storage: Storage;
};

function Browser({ page, onPage, storage, ...first }: BrowserProps) {
  const { files, change, remove, addFolder, upload, downloading } = storage;
  const toast = useToast();
  const { locale } = useUi();
  const [, section = 'files', folder = null] = page.split('/');
  const isTrash = section === 'trash';
  const isFolder = section === 'files';
  const [view, setView] = useState<'list' | 'tiles'>(first.view ?? 'list');
  const [selected, setSelected] = useState<readonly string[]>(first.selected ?? []);
  const [text, setText] = useState('');
  const [sort, setSort] = useState<Sort>({ column: 'name', direction: 'ascending' });
  const [renaming, setRenaming] = useState<string | undefined>(undefined);
  const [shown, setShown] = useState(first.preview);
  /** What a dialog is about: the menu may be for another file than the chosen ones. */
  const [asked, setAsked] = useState<readonly Stored[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const pageRef = useRef(page);
  // Another folder: what was chosen and searched for in this one is over
  useEffect(() => {
    if (pageRef.current === page) return;
    pageRef.current = page;
    setSelected([]);
    setText('');
  }, [page]);

  const isHere = (file: Stored): boolean => {
    if ((file.isDeleted === true) !== isTrash) return false;
    if (section === 'starred') return file.starred === true;
    return isTrash || file.parent === folder;
  };
  const words = text.trim().toLowerCase();
  const items = files
    .filter((file) => isHere(file) && file.name.toLowerCase().includes(words))
    .map(withMarks);
  const chosen = items.filter(({ id }) => selected.includes(id));
  const path = pathTo(files, folder);

  const toTrash = (some: readonly Stored[]): void => {
    const undo = change(idsOf(some), { isDeleted: true });
    setSelected([]);
    toast('Moved to the trash.', { action: { label: 'Undo', onPress: undo } });
  };
  const move = (some: readonly Stored[], to: string | null): void => {
    const undo = change(idsOf(some), { parent: to });
    setSelected([]);
    toast('Moved.', { action: { label: 'Undo', onPress: undo } });
  };
  const restore = (some: readonly Stored[]): void => {
    change(idsOf(some), { isDeleted: false });
    setSelected([]);
    toast('Restored.');
  };
  const download = (some: readonly Stored[]): void => {
    const name = some.length === 1 ? (some[0]?.name ?? '') : 'Chosen files';
    storage.download(name, () => toast('Downloaded.'));
  };
  const star = (some: readonly Stored[], starred: boolean): void => {
    change(idsOf(some), { starred });
  };
  const doing: Doing = { isTrash, toTrash, restore, download, star, setRenaming, setAsked };
  const menu = (some: Stored[]): ReactNode => <FileActions {...doing} files={some} />;
  const upper = path.slice(0, -1).map(({ id, name }) => ({ title: name, href: `/files/${id}` }));
  const title = isFolder ? (path.at(-1)?.name ?? 'My files') : (TITLES[section] ?? '');
  return (
    <AppLayout
      title="Our files"
      width="full"
      nav={<Pages section={section} />}
      aside={<Details files={chosen} shareId="files-share" onShare={() => setAsked(chosen)} />}
      asideLabel="Details"
      defaultAsideOpen={false}
    >
      <Stack>
        {path.length === 0 ? null : (
          <Breadcrumbs
            label="Folders above"
            max={3}
            items={[{ title: 'My files', href: '/files' }, ...upper, { title }]}
          />
        )}
        <Stack row align="between">
          <Heading level={1}>{title}</Heading>
          <Stack row>
            <SegmentedControl label="View" items={VIEWS} selected={view} onSelect={setView} />
            {isFolder ? (
              <>
                <Button
                  onClick={() => {
                    setRenaming(addFolder(folder));
                  }}
                >
                  <FolderPlusIcon />
                  New folder
                </Button>
                <Button tone="primary" onClick={() => inputRef.current?.click()}>
                  <UploadIcon />
                  Upload
                </Button>
              </>
            ) : null}
            <input
              ref={inputRef}
              type="file"
              multiple
              hidden
              onChange={(e: { target: EventTarget | null }) => {
                if (!(e.target instanceof HTMLInputElement)) return;
                const picked = [...(e.target.files ?? [])];
                upload(
                  picked.map((file) => ({ file, path: file.name })),
                  folder,
                );
                e.target.value = ''; // so that the same file can be chosen again
              }}
            />
          </Stack>
        </Stack>
        <SelectionBar
          count={chosen.length}
          onClear={() => setSelected([])}
          idle={
            <SearchField
              aria-label="Search here"
              placeholder="Search here"
              value={text}
              onInput={(e: { target: EventTarget | null }) => {
                if (e.target instanceof HTMLInputElement) setText(e.target.value);
              }}
            />
          }
        >
          <ChosenActions {...doing} files={chosen} />
        </SelectionBar>
        <FileBrowser
          label={title}
          items={items}
          view={view}
          sort={sort}
          onSort={setSort}
          columns={COLUMNS}
          selected={selected}
          onSelect={setSelected}
          onOpen={({ id, kind }) => {
            if (kind === 'folder') onPage(`/files/${id}`);
            else setShown(id);
          }}
          menu={menu}
          onDelete={isTrash ? undefined : toTrash}
          renaming={renaming}
          onRenaming={setRenaming}
          onRename={({ id }, name) => {
            change([id], { name });
          }}
          empty={<Nothing section={section} isSearching={words !== ''} />}
          {...(isFolder
            ? {
                onMove: (some: Stored[], to: Stored) => move(some, to.id),
                onFiles: (dropped: DroppedFile[], to: Stored | undefined) =>
                  upload(dropped, to?.id ?? folder),
              }
            : {})}
        />
      </Stack>
      {downloading === undefined ? null : (
        <DownloadBar now={downloading} onCancel={storage.cancelDownload} />
      )}
      {/* In the order of the list, so that the next file is the one below */}
      <FilePreview
        items={sortFiles(items, sort, locale, OWN)}
        current={shown}
        onCurrent={setShown}
        // oxlint-disable-next-line react/no-unstable-nested-components -- called as a function, not drawn as a component
        actions={(file) =>
          downloading === undefined ? (
            <Button quiet onClick={() => download([file])}>
              Download
            </Button>
          ) : (
            <DownloadProgress {...downloading} />
          )
        }
      >
        {insideOf}
      </FilePreview>
      <MoveDialog id="files-move" files={files} moving={asked} onMove={move} />
      <ShareDialog
        id="files-share"
        file={files.find(({ id }) => id === asked[0]?.id)}
        onPeople={({ id }, people) => {
          change([id], { people });
        }}
      />
      <ConfirmDialog
        id="files-delete"
        title="Delete for good?"
        description={asked.length === 1 ? (asked[0]?.name ?? '') : 'All chosen files are deleted.'}
        confirmLabel="Delete"
        onConfirm={() => {
          remove(idsOf(asked));
          setSelected([]);
          toast('Deleted.');
        }}
      />
    </AppLayout>
  );
}

/** A storage for files: folders, uploads, a preview, sharing and a trash. */
export function FilesApp({ page: firstPage = '/files', files, ...first }: FilesProps) {
  const [page, setPage] = useState(firstPage);
  // Kept here, so that a file goes on being sent while another page is open
  const storage = useStorage(files);
  return (
    <UiProvider navigate={setPage}>
      <Toasts>
        <Browser {...first} page={page} onPage={setPage} storage={storage} />
      </Toasts>
    </UiProvider>
  );
}
