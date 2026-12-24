# ファイル

クラウドのドライブのような、ファイルの保管場所を作る部品です。フォルダの中のファイル、ファイルに対する操作、中身のプレビューがあります。部品はファイルを持たず、何も送りません。アプリが送り、新しい `items` を渡します。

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

- ファイルには `id` と `name` が要ります。種類は名前の終わりの拡張子から決まります。フォルダには `kind: 'folder'` と書きます
- `onOpen` を渡すと、フォルダやプレビューを開けます。どのフォルダを開いているかはアプリが決めます。アドレスに入れておくと、ブラウザーの戻るボタンが使えます
- `view="tiles"` では、行の代わりに画像のタイルが並びます。狭い場所では、列が自動で名前の下に入ります
- `loading`、`error`、`onRetry`、`onLoadMore` は [`List`](./data.md) と同じです。渡したファイルは全部描くので、何千もファイルがあるフォルダは `onLoadMore` で少しずつ読み込みます

## ファイルを選ぶ {#choosing-files}

| すること                   | ポインター                  | キー                     |
| -------------------------- | --------------------------- | ------------------------ |
| 1 つ選ぶ                   | 行を押す                    | 矢印のあとに Space       |
| 1 つ足す、1 つ外す         | Ctrl か Cmd、またはチェック | Space                    |
| ここまで全部選ぶ           | Shift                       | Shift と矢印             |
| 全部選ぶ、全部外す         |                             | Ctrl+A か Cmd+A、Escape  |
| 開く                       | 名前を押す、ダブルクリック  | Enter                    |
| 名前を変える（`onRename`） | `menu` に入れる             | F2                       |
| 削除する（`onDelete`）     | `menu` に入れる             | Delete か Cmd+Backspace  |
| 操作を出す（`menu`）       | ボタンか右クリック          | メニューキーか Shift+F10 |

文字のキーを押すと、その文字で始まる次のファイルに移ります。指でタップするとファイルが開きます。チェックボックスで 1 つ選んだあとは、タップで選べます。

`onDelete` はすぐに呼ばれます。先に確認するか、元に戻せるようにします。

## 並び順 {#the-order}

フォルダが先に並びます。列の見出しを押すとその列で並び、もう一度押すと逆の順になります。サーバーで並べ替えるときなど、並び順をアプリで持つには `sort` と `onSort` を渡します。`sort={null}` では、渡した順のまま出ます。

## 移動とアップロード {#moving-and-uploading}

`onMove` を渡すと、ファイルをリストの中のフォルダへドラッグできます。指ではドラッグにならず、スクロールします。ドラッグできない人もいるので、`menu` にも「移動」を入れ、フォルダの [`Tree`](./data.md) を入れた `Dialog` を開きます。

`onFiles` を渡すと、パソコンのファイルをリストか、その中のフォルダに落とせます。フォルダごと落とされたときは、中のファイルがそれぞれパスと一緒に渡ります。その中で読めなかったファイルは渡らず、知らせも出ないので、受け取ったファイルを画面に出してください。アップロードのボタンも横に置きます。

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

送っている途中のファイルもすぐに `items` に入れます。`busy` と、0 から 1 の `progress` を付けます。`busy` の間は、開くことも移動することもできません。

<!-- props: FileBrowser -->

## 選んだもの {#what-is-chosen}

`SelectionBar` には、選んだ数と、選んだものにできる操作が出ます。何も選んでいない間も置いたままにします。高さが変わらないのでリストが動かず、その間は `idle` が出ます。`DataTable` とも一緒に使えます。スマホで 1 行に入るのは短い操作 2 つくらいで、それより多いとバーが高くなります。残りは `Menu` に入れます。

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

## 中身を見る {#a-look-inside}

`FilePreview` はファイルをウィンドウいっぱいに見せます。ボタンと矢印キーで、ほかのファイルに移れます。部品が描くのは枠です。ファイルの中身は、アプリが種類に合わせて渡します。[`Image`](./media.md)、[`PdfViewer`](../pdf.md)、[`Markdown`](../markdown.md) などです。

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

ほかの人がアップロードしたファイルには、スクリプトが入っていることがあります。HTML や SVG を、そのままページに入れないでください。別のドメインから配るか、サンドボックスを付けた [`Frame`](./frames.md) の中で見せます。

<!-- props: FilePreview -->

### ビューアーで開く {#with-viewers}

ビューアーは、拡張子に合ったファイルを開きます。プレビューに `viewers` と、ファイルの取り込み元の `source` を渡してください。ファイルは表示するときに取り込みます。読み込み中、失敗、大きすぎるときの表示も付いています。`children` が何かを返したファイルでは、そちらを優先します。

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

- `endings` は小文字で、点を付けずに書きます。`dockerfile` のような名前全体も書けます
- `read` は `text` か `bytes` です。テキストは UTF-8 として読みます。UTF-8 でなければ、日本語なら Shift_JIS のように、その言語で以前から使われている文字コードとして読みます。自分で用意したバイト列には `decodeText` が使えます
- `view` は、高さの決まった枠の中にファイルを描きます。枠いっぱいに広げ、スクロールは中で行ってください。コンポーネントではなく関数なので、フックは `view` が返すコンポーネントの中で使います
- `maxBytes` より大きいファイルは開きません。省くと 10 MB です

インストールして使えるビューアーもあります。[`@soroe/code`](../code.md#files) の `codeFiles` は、コード、ただのテキスト、パッチを開きます。

`FileContent` は、1 つのファイルをビューアーでページの中に見せます。詳しい情報の横などに置けます。

<!-- props: FileContent -->

## サイズ {#sizes}

`formatBytes` は、サイズをその言語の書き方にします。例: `1.8 MB`。Mac やディスクの表示と同じく、1 kB は 1,000 バイトです。Windows は 1,024 で数えるので、同じファイルでも少し小さい数になります。`fileKind` は名前から種類を決めます。`sortFiles` はファイルをリストと同じ順に並べます。プレビューで順に見ていくときに使います。

`FileThumbnail` は、画像か種類の印だけの部品です。自分で作るリストに使います。

<!-- props: FileThumbnail -->

## 画面の見本 {#a-whole-screen}

カタログに、ここの部品で作った見本の画面があります。上のフォルダへのリンク、アップロード、共有、移動、ゴミ箱、プレビューがそろっています。[ファイルをコピーし](https://github.com/aozame-io/soroe/tree/main/packages/ui-catalog/stories/files)、サーバーへのリクエストを `useStorage.ts` に書きます。

<!-- translated from: 8089259cff9e -->
