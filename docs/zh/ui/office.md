# Excel 和 Word 查看器 {#excel-and-word-viewers}

`@soroe/office` 用 Soroe UI 的外观显示 Excel 和 Word 文件，让人阅读其中的内容。它是一个独立的包，不用这类文件的应用不会带上它的任何内容。

> `@soroe/office` 还不在 npm 上。它的名称注册之后，会随下一个版本发布；在那之前，它在仓库的 `packages/office` 中。

```sh
bun add @soroe/office @soroe/ui
```

```tsx file=src/Files.tsx
import { DocxViewer, XlsxViewer } from '@soroe/office/react';

export default function Files() {
  return (
    <>
      <XlsxViewer src="/files/sales.xlsx" label="Sales by shop" download />
      <DocxViewer src="/files/report.docx" label="Report" download />
    </>
  );
}
```

文件由这个包自己在浏览器中读取：不会向服务器发送任何内容，也不需要安装其他库。

它们用于阅读，不是 Excel 和 Word 打印结果的副本。选用之前，请先看[不显示的内容](#what-is-not-shown)；如果页面的外观很重要，请把文件转成 PDF，用 [PDF 查看器](./pdf.md)显示。

在[组件目录](https://aozame-io.github.io/soroe/demo/ui/)中可以试用这两个查看器，其中有一个五万行的工作簿。

## 文件 {#the-file}

`src` 是文件的地址，或者文件的字节（`Uint8Array`、`ArrayBuffer` 或 `Blob`）。字节用于用户选择的文件，或应用自己取来的文件。
文件不变时，请传入同一个对象：传入新的对象会重新打开文件。有两种可以在应用每次绘制时重新创建：地址相同的 `URL`，以及指向同一块内存的 `Uint8Array`。

Excel 文件的扩展名是 `.xlsx`、`.xlsm`、`.xltx` 或 `.xltm`，Word 文件是 `.docx`、`.docm`、`.dotx` 或 `.dotm`。较旧的 `.xls` 和 `.doc` 无法读取，查看器会说明这一点。

查看器高 640 像素，可以用 `className` 设定别的高度。

`download` 会加上一个按钮，按原样保存读到的文件。传入文字时，它是保存的文件名；传入 `true` 时，文件名取自地址。

## Excel 文件 {#excel-files}

工作表是单元格下方的标签页，隐藏的工作表不显示。数值按 Excel 的写法显示：日期、时间、金额、百分比、分数，以及日本年号。
粗体和文字颜色、填充、边框、对齐、合并的单元格、宽度和高度、隐藏的行和列、冻结的行，都与文件一致。

公式显示随文件保存的结果，不做任何计算。由程序写出、没有带上结果的文件，在用 Excel 打开并保存之前，那些单元格是空的。

`sheet` 按名称显示一个工作表，`onSheetChange` 告诉应用读者切换到了哪里，`onLoad` 给出工作表的名称。

```tsx file=src/Sales.tsx
import { XlsxViewer } from '@soroe/office/react';
import { useState } from 'react';

export default function Sales() {
  const [sheet, setSheet] = useState('April');
  return (
    <>
      <p>You are reading: {sheet}</p>
      <XlsxViewer
        src="/files/sales.xlsx"
        label="Sales by shop"
        sheet={sheet}
        onSheetChange={setSheet}
      />
    </>
  );
}
```

只绘制看得见的单元格，所以长的工作表和短的一样顺畅地滚动。

## Word 文件 {#word-files}

文档是一张随可用宽度变化的长页。会显示标题、带编号的列表、表格、图片、链接、脚注、汉字上方的注音和简单的公式。作者分页的地方有一条虚线。

修订按全部接受来显示：添加的内容会出现，删除的内容不会。

标题、列表和表格都是真正的元素，读屏软件可以据此移动。注释的编号通向注释，注释后面的箭头通回正文。

## 评论 {#comments}

传入 `comments` 后，可以对工作簿的单元格和文档的文字发表评论。与其他查看器一样，评论由应用保存。应用要提供什么、会收到什么，见[对文件的评论](./components/comments.md)。

```tsx file=src/Review.tsx
import { DocxViewer, type DocxPlace } from '@soroe/office/react';
import type { CommentThread } from '@soroe/ui/react';
import { useState } from 'react';

export default function Review() {
  const [threads, setThreads] = useState<CommentThread<DocxPlace>[]>([]);
  const onAdd = (text: string, place: DocxPlace) => {
    const id = crypto.randomUUID();
    setThreads([...threads, { id, place, entries: [{ id, name: 'You', mine: true, text }] }]);
  };
  return <DocxViewer src="/files/report.docx" label="Report" comments={{ threads, onAdd }} />;
}
```

- 在工作簿中，选择一个单元格，再按表格下方的按钮。`XlsxPlace` 包含工作表的名称 `sheet`，以及按 Excel 的写法表示的单元格 `cell`，例如 `B12`。合并的单元格算作其中的第一个
- 在文档中，选择文字后按旁边的按钮，或者先按列表中的加号，再点按段落。`DocxPlace` 包含 `block`，即段落、表格或注释从 1 开始的编号

被评论的文字会和位置一起保存，所以换成较新的文件时，评论会跟着这些文字走。文字已不存在或被改动时，评论仍留在列表中，并会加以说明。在工作簿中，要等某个工作表打开过一次，才知道它的情况；工作表改名后，它的评论算作位置已不存在。

评论与文件分开保存：不会读取 Excel 或 Word 保存在文件中的批注，也不会写入任何批注。

## 用于文件预览 {#in-a-preview-of-files}

把 `xlsxFiles` 和 `docxFiles` 放进 [`FilePreview`](./components/files.md#with-viewers) 的 `viewers`，它就会按扩展名用这些查看器打开文件。

```tsx file=src/Preview.tsx
import { docxFiles, xlsxFiles } from '@soroe/office/react';
import { FilePreview, type FileItem } from '@soroe/ui/react';

type Props = { files: FileItem[]; open: string | undefined; onOpen: (id?: string) => void };

export default function Preview({ files, open, onOpen }: Props) {
  return (
    <FilePreview
      items={files}
      current={open}
      onCurrent={onOpen}
      viewers={[xlsxFiles, docxFiles]}
      source={(file) => `/files/${file.id}`}
    />
  );
}
```

## 不显示的内容 {#what-is-not-shown}

- 两者：文件指定的字体（文字使用应用的字体）、绘图、图表，以及 EMF、WMF 或 SVG 格式的图片
- Excel 文件：图片、保存在文件中的批注、条件格式的颜色、表格样式的条纹、筛选和分组。工作表中有图片或图表时，查看器会在下方说明没有显示
- Word 文件：保存在文件中的批注、打印时的换行和分页、页眉和页脚、分栏，以及环绕图片的文字

目前还没有查找和缩放。受密码保护的文件无法打开。

## 陌生人发来的文件 {#files-from-strangers}

文件可能来自任何人，所以查看器只取它要显示的内容：

- 宏从不读取，因此也绝不会运行
- 不获取文件之外的任何东西：文件只给出地址的图片不会加载
- 链接只打开网页或邮件地址（`http`、`https`、`mailto`），并在另一个标签页中打开，那个标签页无法控制你的应用
- 文件的内容作为文字放到页面上，绝不作为 HTML
- 解压后远大于它所声明的大小，或无休止嵌套的文件，会被放弃，不会占满内存

可以打开不超过 100 MB 的文件，在预览中不超过 50 MB。内容非常多的文件只显示开头部分，并附有说明：一个工作表 50 万个单元格，或一个文档 2 万个段落和表格。

## 加载和失败 {#loading-and-failures}

读取文件时，查看器会稍等片刻再说明，这样很快读完的文件不会闪一下。无法显示时，查看器会说明原因；再试一次可能有用时，还有一个重试的按钮。`onError` 会告诉应用，`error.kind` 是下列之一：

| `kind`     | 原因                     |
| ---------- | ------------------------ |
| `missing`  | 地址返回了 404 或 410    |
| `network`  | 无法取得文件             |
| `invalid`  | 属于其他类型，或已损坏   |
| `password` | 受密码保护               |
| `old`      | Office 97 到 2003 的文件 |
| `large`    | 超过查看器能打开的大小   |
| `unknown`  | 其他情况                 |

## 文字和语言 {#words-and-language}

文字以及星期和月份的名称跟随 `UiProvider`。`locale` 为单个查看器设定语言，`words` 可以逐个替换文字：`words={{ download: 'Save' }}`。

## 在服务器上 {#on-a-server}

用打包工具构建应用时，样式会随查看器一起带上。由 hono/jsx 在服务器上绘制、又没有用打包工具处理 CSS 的页面，在页面上放一次 `<OfficeStyles />`。
不经构建的页面，在 `@soroe/ui/styles.css` 之后链接 `@soroe/office/styles.css`。

## Props {#props}

### XlsxViewer {#xlsxviewer}

<!-- props: XlsxViewerProps -->

### DocxViewer {#docxviewer}

<!-- props: DocxViewerProps -->

<!-- translated from: 9c68932312a9 -->
