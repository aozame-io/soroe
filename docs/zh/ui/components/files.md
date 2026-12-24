# 文件

用于搭建云端硬盘这样的文件存储：文件夹里的文件、可以对它们做的操作，以及查看内容。组件不保存文件，也不发送任何内容。这些由你的应用完成，再把新的 `items` 交给组件。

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

- 每个文件需要 `id` 和 `name`。种类根据名称末尾的扩展名判断；文件夹必须写 `kind: 'folder'`
- 传入 `onOpen` 可以打开文件夹或预览。当前打开哪个文件夹由你的应用决定：把它放进地址里，浏览器的后退按钮就能用
- `view="tiles"` 用图片平铺代替行。在窄的地方，各列会自动移到名称下方
- `loading`、`error`、`onRetry` 和 `onLoadMore` 与 [`List`](./data.md) 相同。传入的文件会全部绘制，因此有几千个文件的文件夹请用 `onLoadMore` 分批加载

## 选择文件 {#choosing-files}

| 操作                     | 指针                  | 按键                       |
| ------------------------ | --------------------- | -------------------------- |
| 选择一个文件             | 点击该行              | 方向键，然后按空格         |
| 多选一个或取消一个       | Ctrl 或 Cmd，或复选框 | 空格                       |
| 选择到这里为止的所有文件 | Shift                 | Shift 加方向键             |
| 全选或全不选             |                       | Ctrl+A 或 Cmd+A，或 Escape |
| 打开                     | 点击名称，或双击      | Enter                      |
| 重命名（`onRename`）     | 放进 `menu`           | F2                         |
| 删除（`onDelete`）       | 放进 `menu`           | Delete，或 Cmd+Backspace   |
| 显示操作（`menu`）       | 按钮，或右键点击      | 菜单键，或 Shift+F10       |

按下字符键会移到下一个以该字符开头的文件。用手指轻触会打开文件；用复选框选中一个之后，轻触就是选择。

`onDelete` 会立即调用。请先确认，或提供撤销的方法。

## 顺序 {#the-order}

文件夹排在前面。点击列标题会按该列排序，再次点击则反转顺序。如果要自己保存顺序，例如由服务器排序，请传入 `sort` 和 `onSort`。`sort={null}` 会保持传入的顺序。

## 移动和上传 {#moving-and-uploading}

传入 `onMove` 后，可以把文件拖到列表中的文件夹上。用手指则是滚动，而且并非每个人都能拖动，因此请在 `menu` 里也提供“移动”：打开一个带有文件夹 [`Tree`](./data.md) 的 `Dialog`。

传入 `onFiles` 后，可以把电脑里的文件放到列表或其中的文件夹上。放下整个文件夹时，其中的每个文件都会带上路径。其中无法读取的文件会被略过，而且没有提示，因此请显示收到了哪些文件。请在旁边放一个上传按钮。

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

正在上传的文件请立即放进 `items`，带上 `busy` 和从 0 到 1 的 `progress`。带有 `busy` 时，它不能被打开或移动。

<!-- props: FileBrowser -->

## 所选内容 {#what-is-chosen}

`SelectionBar` 显示选择了多少个，以及可以对它们做的操作。没有选择时也请保留它：高度不变，列表就不会跳动，这时里面显示 `idle`。它也可以和 `DataTable` 一起使用。在手机上一行只放得下两个简短的操作，再多就会变高，其余的请放进 `Menu`。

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

## 查看内容 {#a-look-inside}

`FilePreview` 在整个窗口中显示文件，并用按钮和方向键切换到其他文件。它只绘制外框。文件的内容由你按种类提供：[`Image`](./media.md)、[`PdfViewer`](../pdf.md)、[`Markdown`](../markdown.md)。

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

别人上传的文件里可能含有脚本。不要把他们的 HTML 或 SVG 原样放进页面；请从另一个域名提供，或在带沙箱的 [`Frame`](./frames.md) 中显示。

<!-- props: FilePreview -->

### 使用查看器 {#with-viewers}

查看器按扩展名打开文件。请为预览提供 `viewers` 和文件的 `source`。文件在显示时才获取，并会提示正在加载、加载失败或文件过大。`children` 返回的内容优先。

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

- `endings` 用小写书写，不带点。也可以写完整的名称，例如 `dockerfile`
- `read` 为 `text` 或 `bytes`。文本按 UTF-8 读取；如果不是 UTF-8，则按该语言较早的编码读取，例如日语用 Shift_JIS。你自己的字节可以用 `decodeText` 处理
- `view` 在一个有高度的框里绘制文件：请占满它，并在内部滚动。它是函数而不是组件，因此只能在它返回的组件里使用 Hook
- 超过 `maxBytes` 的文件不会打开，省略时为 10 MB

也有可以安装的查看器：[`@soroe/code`](../code.md#files) 的 `codeFiles` 打开代码、纯文本和补丁。

`FileContent` 用查看器在页面中显示一个文件，例如放在详细信息旁边。

<!-- props: FileContent -->

## 大小 {#sizes}

`formatBytes` 按语言写出大小，例如 `1.8 MB`。1 kB 是 1,000 字节，与 Mac 和磁盘标签上的写法相同。Windows 按 1,024 计算，因此同一个文件显示的数字会小一些。`fileKind` 根据名称判断种类，`sortFiles` 按列表的顺序排列文件，用于依次查看它们的预览。

`FileThumbnail` 只有图片或图标，用于你自己的列表。

<!-- props: FileThumbnail -->

## 完整的界面 {#a-whole-screen}

组件目录里有一个用这些组件搭建的示例：带有上级链接的文件夹、上传、共享、移动、回收站和预览。[复制它的文件](https://github.com/aozame-io/soroe/tree/main/packages/ui-catalog/stories/files)，并把你的请求写进 `useStorage.ts`。

<!-- translated from: 8089259cff9e -->
