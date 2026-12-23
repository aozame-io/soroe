# PDF 查看器 {#pdf-viewer}

`@soroe/pdf` 用 Soroe UI 的外观显示 PDF：可以滚动、翻页和缩放页面，可以选择并复制文字，还可以加上保存文件的按钮。它是一个独立的包，不用 PDF 的应用不会带上它的任何内容。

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
文件不变时，请传入同一个对象：传入新的对象会重新打开文件。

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

更新 `pdfjs-dist` 之后请重新复制：worker 必须是同一个版本。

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

| 使用                          | 结果                         |
| ----------------------------- | ---------------------------- |
| 按钮和列表                    | 一级，或所选的比例或适应方式 |
| 在页面上按 `+` 和 `-`         | 一级                         |
| Ctrl 加滚轮，或在触控板上捏合 | 一点一点地缩放               |

`Ctrl` 加 `+` 仍然是浏览器自己的缩放。`onZoomChange` 告诉应用读者选了什么。

## 文字、键盘和屏幕阅读器 {#text-keyboard-and-screen-readers}

页面的文字叠在图像之上，所以可以选择、复制，也能被屏幕阅读器读出。没有文字的扫描页面只是一张图。

Tab 依次经过工具栏中的按钮和输入框，工具栏是一个有名称的组。页面区域也是 Tab 的一站，用方向键、Page Up、Page Down、Home 和 End 滚动。
`label` 是查看器的名称，每一页也各有名称（“第 3 页”）。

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

无法绘制的页面会在它的位置上说明，其他页面保持不变。

## PDF 里的东西不会运行 {#nothing-in-a-pdf-runs}

文件中的脚本绝不会执行：pdf.js 中运行脚本的部分根本不加载。表单不能填写，文件中的链接目前也还不是链接。
陌生人发来的 PDF 只会显示为图像和文字，仅此而已。

## 文字和语言 {#words-and-language}

文字跟随 `UiProvider`：英文、日文或中文。`locale` 为单个查看器设定语言，`words` 可以逐个替换文字：`words={{ download: 'Save' }}`。

## 在服务器上 {#on-a-server}

用打包工具构建应用时，样式会随查看器一起带上。由 hono/jsx 在服务器上绘制、又没有用打包工具处理 CSS 的页面，在页面上放一次 `<PdfStyles />`。
不经构建的页面，在 `@soroe/ui/styles.css` 之后链接 `@soroe/pdf/styles.css`。

## 尚未提供 {#not-here-yet}

在文件中搜索、页面缩略图、PDF 中的链接、在触摸屏上用两指捏合、表单、批注和打印。受密码保护的文件，在应用传入 `password` 时可以打开；查看器不会询问密码。

## Props {#props}

<!-- props: PdfViewerProps -->

<!-- translated from: ee23a07301b1 -->
