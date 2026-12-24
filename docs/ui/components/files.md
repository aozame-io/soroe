# Files

For a storage such as a drive in the cloud: the files of a folder, what can be done with them, and a look inside. The
components keep no files and send nothing. Your app does, and gives them the new `items`.

```tsx file=src/MyFiles.tsx live=340
import { FileBrowser, type FileItem } from '@soroe/ui/react';
import { useState } from 'react';

const FILES: FileItem[] = [
  { id: 'photos', name: 'Photos', kind: 'folder', modified: '2026-12-20' },
  { id: 'report', name: 'Quarterly report.pdf', size: 1_840_000, modified: '2026-12-21' },
  { id: 'budget', name: 'Budget 2027.xlsx', size: 84_200, modified: '2026-12-22' },
  { id: 'notes', name: 'Meeting notes.md', size: 5400, modified: '2026-12-19' },
];

export default function MyFiles() {
  const [files, setFiles] = useState(FILES);
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <FileBrowser
      label="My files"
      items={files}
      selected={selected}
      onSelect={setSelected}
      onRename={({ id }, name) =>
        setFiles((all) => all.map((file) => (file.id === id ? { ...file, name } : file)))
      }
      onMove={(moved) => setFiles((all) => all.filter((file) => !moved.includes(file)))}
    />
  );
}
```

- A file needs an `id` and a `name`. Its kind is told from the end of the name; a folder has to say `kind: 'folder'`
- Give `onOpen` to open a folder or a preview. Which folder is open is up to your app: put it in the address, so that
  the back button works
- `view="tiles"` shows pictures instead of rows. In a narrow place the columns go below the name by themselves
- `loading`, `error`, `onRetry` and `onLoadMore` are the same as those of a [`List`](./data.md). All the files it has
  are drawn, so bring a folder with thousands of files part by part with `onLoadMore`

## Choosing files

| What                         | With the pointer             | With the keys              |
| ---------------------------- | ---------------------------- | -------------------------- |
| One file                     | A press on the row           | Arrows, then Space         |
| One more, or one less        | Ctrl or Cmd, or the box      | Space                      |
| All up to this one           | Shift                        | Shift with an arrow        |
| All, or none                 |                              | Ctrl+A or Cmd+A, or Escape |
| Open                         | The name, or a double click  | Enter                      |
| Rename, with `onRename`      | From your `menu`             | F2                         |
| Delete, with `onDelete`      | From your `menu`             | Delete, or Cmd+Backspace   |
| The actions, with the `menu` | The button, or a right click | The menu key, or Shift+F10 |

A letter goes to the next file that starts with it. A tap of a finger opens the file, and once one is chosen by its box,
a tap chooses.

`onDelete` is called at once. Ask first, or offer to undo it.

## The order

Folders come first. A press on the head of a column sorts by it, and a second press turns the order. To keep the order
yourself, for example to ask the server for it, give `sort` and `onSort`. `sort={null}` leaves the files as they come.

## Moving and uploading

With `onMove`, files are dragged onto a folder in the list. A finger scrolls instead, and not everyone can drag, so offer
"Move" in the `menu` as well: a `Dialog` with a [`Tree`](./data.md) of the folders.

With `onFiles`, files are dropped from the computer, onto the list or onto a folder in it. When a whole folder is
dropped, each file in it comes with its path. A file in it that cannot be read is left out and nothing says so,
so show which files you got. Give a button to upload beside it.

```tsx file=src/Upload.tsx
import { FileBrowser, type DroppedFile, type FileItem } from '@soroe/ui/react';

type Props = {
  files: FileItem[];
  /** Your request. The `path` says which folder a file was in, such as `Trip/2026/sea.jpg`. */
  send: (file: File, path: string, folder: string | undefined) => void;
};

export default function Upload({ files, send }: Props) {
  const onFiles = (dropped: DroppedFile[], folder: FileItem | undefined) => {
    for (const { file, path } of dropped) send(file, path, folder?.id);
  };
  return <FileBrowser label="My files" items={files} onFiles={onFiles} />;
}
```

Put a file that is being sent into `items` at once, with `busy` and with `progress` from 0 to 1. While it is `busy` it
cannot be opened or moved.

<!-- props: FileBrowser -->

## What is chosen

`SelectionBar` says how many are chosen, and has the actions for them. Leave it there while nothing is chosen: it keeps
its height, so the list does not jump, and `idle` stands in it. It works with a `DataTable` too. On a
phone only two short actions fit in the line, and more of them make it higher: put the others in a `Menu`.

```tsx file=src/ChosenFiles.tsx live=160
import { Button, FileBrowser, SelectionBar, type FileItem } from '@soroe/ui/react';
import { useState } from 'react';

const FILES: FileItem[] = [
  { id: 'a', name: 'Floor plan.pdf', size: 920_000 },
  { id: 'b', name: 'Logo files.zip', size: 48_000_000 },
];

export default function ChosenFiles() {
  const [selected, setSelected] = useState(['a']);
  return (
    <>
      <SelectionBar
        count={selected.length}
        onClear={() => setSelected([])}
        idle={<span>Choose files to download them together.</span>}
      >
        <Button quiet size="s">
          Download
        </Button>
      </SelectionBar>
      <FileBrowser
        label="Plans"
        items={FILES}
        columns={['size']}
        selected={selected}
        onSelect={setSelected}
      />
    </>
  );
}
```

<!-- props: SelectionBar -->

## A look inside

`FilePreview` shows a file over the whole window, and goes to the others with the buttons and the arrow keys. It draws
the frame. What is in the file is yours, by its kind: an [`Image`](./media.md), a [`PdfViewer`](../pdf.md), a
[`Markdown`](../markdown.md).

```tsx file=src/Preview.tsx
import { Button, fileKind, FilePreview, Image, type FileItem } from '@soroe/ui/react';

type Props = {
  files: FileItem[];
  open: string | undefined;
  onOpen: (id: string | undefined) => void;
  addressOf: (file: FileItem) => string;
};

export default function Preview({ files, open, onOpen, addressOf }: Props) {
  return (
    <FilePreview
      items={files}
      current={open}
      onCurrent={onOpen}
      actions={(file) => (
        <Button quiet onClick={() => location.assign(addressOf(file))}>
          Download
        </Button>
      )}
    >
      {(file) => {
        const kind = fileKind(file.name);
        if (kind === 'image') return <Image src={addressOf(file)} alt={file.name} />;
        if (kind === 'audio') return <audio src={addressOf(file)} controls />;
        // Nothing: the sign of the file and a few words stand there
        return undefined;
      }}
    </FilePreview>
  );
}
```

Files that other people uploaded can hold scripts. Do not put HTML or SVG of theirs into the page as it is; serve it from
another domain, or show it in a sandboxed [`Frame`](./frames.md).

<!-- props: FilePreview -->

### With viewers

A viewer opens files by the ends of their names. Give the preview its `viewers` and the `source` of a file. It fetches the
file when it is shown, and says when it is on its way, did not come or is too large. What `children` returns comes first.

```tsx file=src/PreviewWithViewers.tsx
import { FilePreview, Image, type FileItem, type FileViewer } from '@soroe/ui/react';

const logFiles: FileViewer = {
  endings: ['log', 'txt'],
  read: 'text',
  view: (text) => <pre style={{ height: '100%', margin: 0, overflow: 'auto' }}>{text}</pre>,
};

type Props = { files: FileItem[]; open: string | undefined; onOpen: (id?: string) => void };

export default function PreviewWithViewers({ files, open, onOpen }: Props) {
  return (
    <FilePreview
      items={files}
      current={open}
      onCurrent={onOpen}
      viewers={[logFiles]}
      source={(file) => `/files/${file.id}`}
    >
      {(file) => (file.src === undefined ? undefined : <Image src={file.src} alt={file.name} />)}
    </FilePreview>
  );
}
```

- `endings` are in small letters, without the dot. A whole name counts too: `dockerfile`
- `read` is `text` or `bytes`. A text is taken as UTF-8, and else as the older encoding of the language, such as Shift_JIS in
  Japanese. `decodeText` does the same for bytes of your own
- `view` draws the file in a box with a height: fill it, and scroll inside. It is a function and not a component, so
  use hooks only in the component that it returns
- A file of more than `maxBytes` is not opened: 10 MB when left out

There are viewers to install: `codeFiles` of [`@soroe/code`](../code.md#files) opens code, plain text and patches.

`FileContent` shows one file with a viewer in a page, such as beside its details.

<!-- props: FileContent -->

## Sizes

`formatBytes` writes a size in the language: `1.8 MB`. 1 kB is 1,000 bytes, as on a Mac and on the label of a disk.
Windows counts 1,024, so it says a little less for the same file. `fileKind` tells the kind from a name, and
`sortFiles` puts files in the order of the list, for a preview that goes through them.

`FileThumbnail` is the picture or the sign alone, for a list of your own.

<!-- props: FileThumbnail -->

## A whole screen

The catalog has a sample made of these components: folders with links above them, uploads, sharing, moving, a trash and a
preview. [Copy its files](https://github.com/aozame-io/soroe/tree/main/packages/ui-catalog/stories/files), and put your requests in `useStorage.ts`.
