# PDF 查看器 {#pdf-viewer}

`@soroe/pdf` 用 Soroe UI 的外观显示 PDF：可以滚动、翻页和缩放页面，可以选择、复制和查找文字，有页面的小图，还可以加上保存文件的按钮。它是一个独立的包，不用 PDF 的应用不会带上它的任何内容。

> `@soroe/pdf` 还不在 npm 上。它的名称注册之后，会随下一个版本发布；在那之前，它在仓库的 `packages/pdf` 中。

```sh
bun add @soroe/pdf @soroe/ui pdfjs-dist
```

```tsx file=src/Report.tsx
import { PdfViewer } from '@soroe/pdf/react';

export default function Report() {
  return <PdfViewer src="/files/report.pdf" label="Quarterly report" download />;
}
```

文件由 [pdf.js](https://mozilla.github.io/pdf.js/)（`pdfjs-dist`，Apache-2.0）读取。它不在 `@soroe/pdf` 里面：你把它装在旁边，想更新时就更新。它在第一个查看器出现时才加载，而不是随应用一起加载。

在[组件目录](https://aozame-io.github.io/soroe/demo/ui/)中，可以用一个短文件、一个日文文件和一个 500 页的文件试用查看器。

## 文件 {#the-file}

`src` 是文件的地址，或者文件的字节（`Uint8Array`、`ArrayBuffer` 或 `Blob`）。字节用于用户选择的文件，或应用自己取来的文件。
文件不变时，请传入同一个对象：传入新的对象会重新打开文件。有两种可以在应用每次绘制时重新创建：地址相同的 `URL`，以及指向同一块内存的 `Uint8Array`。

```tsx file=src/Picked.tsx
import { PdfViewer } from '@soroe/pdf/react';
import { useState } from 'react';

export default function Picked() {
  const [file, setFile] = useState<File>();
  return (
    <>
      <input
        type="file"
        accept="application/pdf"
        aria-label="A PDF to show"
        onChange={(event) => setFile(event.currentTarget.files?.[0])}
      />
      {file === undefined ? null : <PdfViewer src={file} label={file.name} />}
    </>
  );
}
```

查看器的高度是 640 像素，可以用 `className` 改成别的高度。

## 日文文件和大文件 {#japanese-files-and-large-ones}

pdf.js 有两类东西是由你的应用提供的文件。没有它们，大多数拉丁文字的文件仍然可以显示。

```sh
mkdir -p public/pdfjs
cp -r node_modules/pdfjs-dist/{cmaps,standard_fonts,wasm,iccs} public/pdfjs/
cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/pdfjs/
```

```tsx file=src/Japanese.tsx
import { PdfViewer } from '@soroe/pdf/react';

export default function Japanese() {
  return (
    <PdfViewer
      src="/files/report.pdf"
      label="四半期レポート"
      assets="/pdfjs/"
      worker="/pdfjs/pdf.worker.min.mjs"
    />
  );
}
```

- `assets`：日文、中文和韩文的文字需要 `cmaps/`。没有内嵌字体的文件需要 `standard_fonts/`。部分扫描的页面需要 `wasm/`，部分颜色需要 `iccs/`。
- `worker`：传入后，文件在另一个线程中读取，这期间页面保持流畅。不传入时，打开大文件会让页面停顿片刻。

更新 `pdfjs-dist` 之后请重新复制：worker 必须是同一个版本。`worker` 设置的是 pdf.js 的 `GlobalWorkerOptions.workerSrc`，一个页面只有一个：如果你的应用自己也使用 pdf.js，两者会用同一个 worker。

## 长文件 {#long-files}

每一页从一开始就有自己的位置，所以滚动条立刻就是正确的。只绘制看得见的页面，以及上下各多一页，离得远的页面会被释放。一千页的文件和五页的文件占用的画布一样多。

工具栏中的页码，是占据查看器最多的那一页的页码。`page` 用来跳到某一页，`onPageChange` 告诉应用读者在哪里。

```tsx file=src/Contract.tsx
import { PdfViewer } from '@soroe/pdf/react';
import { useState } from 'react';

export default function Contract() {
  const [page, setPage] = useState(12);
  return (
    <>
      <p>Page {page}</p>
      <PdfViewer src="/files/contract.pdf" label="Contract" page={page} onPageChange={setPage} />
    </>
  );
}
```

在读到某一页之前，它的位置是第一页的大小。非常大的页面会用较少的像素绘制，让手机也能承受。

## 缩放 {#zoom}

`zoom` 是 `width`（页面占满宽度，初始值）、`page`（能看到整页）或一个比例，`1` 是 100%。比例从 25% 到 500%。
两种适应方式都以第一页为准，所以在读取页面大小不一的文件时，比例不会跳动。

比例变化时，以及查看器变宽或变窄时，你正在读的位置都留在顶部。

| 使用                          | 结果                                       |
| ----------------------------- | ------------------------------------------ |
| 按钮和列表                    | 一级，或所选的比例或适应方式               |
| 在页面上按 `+` 和 `-`         | 一级                                       |
| Ctrl 加滚轮，或在触控板上捏合 | 一点一点地缩放；指针下的位置保持不动       |
| 在触摸屏上用两根手指          | 手指张开多少就放大多少，合拢多少就缩小多少 |

`Ctrl` 加 `+` 仍然是浏览器自己的缩放。在页面上用两根手指只缩放页面，两指之间的位置仍留在两指之间；在页面之外，两根手指照常缩放整个屏幕。
`onZoomChange` 告诉应用读者选了什么。

## 文字、键盘和屏幕阅读器 {#text-keyboard-and-screen-readers}

页面的文字叠在图像之上，所以可以选择、复制，也能被屏幕阅读器读出。没有文字的扫描页面只是一张图。

Tab 依次经过工具栏中的按钮和输入框，工具栏是一个有名称的组。页面区域也是 Tab 的一站，用方向键、Page Up、Page Down、Home 和 End 滚动。
`label` 是查看器的名称，每一页也各有名称（“第 3 页”）。

## 查找 {#search}

工具栏上的放大镜会打开一行，用来查找整个文件，包括没有绘制的页面。在查看器里，Ctrl+F 和 ⌘F 也会打开它，因为浏览器自己的查找只能找到看得见的页面。
这一行打开时，同样的按键会打开浏览器的查找。

- 这一行会显示找到了多少处，以及你在第几处（“第 3 个，共 12 个”）。已绘制页面上的每一处都会上色，你所在的那一处颜色更深。
- Enter 到下一处，Shift+Enter 到上一处；最后一处之后回到第一处。Escape 关闭这一行。
- 不区分大写和小写，也不区分全角和半角的字母与数字（`ＡＢＣ` 能找到 `abc`）。行尾算作一个空格。
  在日文、中文或韩文中，行尾什么也不算，所以接到下一行的词也能找到。
- 没有文字的扫描页面里找不到任何东西。

`search={false}` 会去掉查找。

## 页面的小图 {#small-pictures-of-the-pages}

工具栏的第一个按钮会显示一列，里面是每一页的小图。按一下就到那一页，你所在的页面会有标记。
`thumbnails="open"` 让这一列从一开始就显示，`thumbnails={false}` 会去掉这个按钮。

和页面一样，只绘制这一列里看得见的小图。用键盘时，Tab 在这一列里只停一次，停在你所在的页面上；
方向键、Page Up、Page Down、Home 和 End 在其中移动，Enter 到那一页。

这一列占 120 像素的宽度，所以在手机上最好用的时候打开，用完再关上。

## 链接 {#links}

文件里的链接可以使用。指向文件中某一页的链接会到那一页。指向网页地址或邮件地址（`http`、`https`、`mailto`）的链接会在另一个标签页中打开，
那个标签页无法操作你的应用，也不会被告知读者从哪里来。

其他种类的地址（`javascript:`、`data:`、`file:` 等）不会成为链接，会执行文件中某个动作的链接也不会。`links={false}` 会去掉所有链接。

屏幕阅读器按链接通向哪里来朗读它（“前往第 3 页”，或者地址）：链接下面的词在页面的文字里。

## 评论 {#comments}

传入 `comments` 后，可以对文字、某个位置和整页发表评论。评论由应用保存。换成较新的文件时，会重新查找这些文字；文字已不存在的评论仍留在列表中，并会加以说明。
代码见[对文件的评论](./components/comments.md)。评论的界面文字由 `UiProvider` 的 `words` 决定，而不是 `locale`。评论与文件分开保存：不会读取或写入保存在 PDF 内部的批注。

## 保存文件 {#saving-the-file}

`download` 会加上一个按钮，把文件按读取时的原样保存。传入文字时，它就是保存的文件名；传入 `true` 时，文件名取自地址。

## 加载与失败 {#loading-and-failures}

读取文件时，查看器会稍等片刻再显示“正在加载”，这样很快读完的文件不会闪一下。文件打不开时，查看器会说明原因，并带有重试的按钮。
`onLoad` 和 `onError` 会通知应用；`error.kind` 是下面之一：

| `kind`     | 原因                                        |
| ---------- | ------------------------------------------- |
| `missing`  | 地址返回了 404 或 410                       |
| `network`  | 无法取得文件                                |
| `invalid`  | 不是 PDF，或已损坏                          |
| `password` | 受保护，而 `password` 缺失或不正确          |
| `engine`   | 无法加载 pdf.js（安装 `pdfjs-dist` 了吗？） |
| `unknown`  | 其他情况                                    |

无法绘制的页面会在它的位置上说明，并带有一个只重试这一页的按钮，其他页面保持不变。

## PDF 里的东西不会运行 {#nothing-in-a-pdf-runs}

文件中的脚本绝不会执行：pdf.js 中运行脚本的部分根本不加载。表单不能填写。对于链接，查看器只读取它在哪里、通向哪里，并且只跟随[链接](#links)一节列出的那几种地址。
陌生人发来的 PDF 只会显示为图像、文字和这些链接，仅此而已。

## 文字和语言 {#words-and-language}

文字跟随 `UiProvider`：英文、日文或中文。`locale` 为单个查看器设定语言，`words` 可以逐个替换文字：`words={{ download: 'Save' }}`。

## 在服务器上 {#on-a-server}

用打包工具构建应用时，样式会随查看器一起带上。由 hono/jsx 在服务器上绘制、又没有用打包工具处理 CSS 的页面，在页面上放一次 `<PdfStyles />`。
不经构建的页面，在 `@soroe/ui/styles.css` 之后链接 `@soroe/pdf/styles.css`。

## 尚未提供 {#not-here-yet}

表单、保存在 PDF 内部的批注、文件的大纲（书签）和打印。受密码保护的文件，在应用传入 `password` 时可以打开；查看器不会询问密码。

## Props {#props}

<!-- props: PdfViewerProps -->

<!-- translated from: fc9582e7e945 -->
