# 代码与更改

`@soroe/code` 以 Soroe UI 的外观显示代码，按语言上色并带有行号。它还能显示两段文本之间的更改。它是独立的包，不显示代码的应用不会因此变大。

> `@soroe/code` 还没有发布到 npm。注册名称之后的第一个版本会包含它；在那之前，它在仓库的 `packages/code` 中。

```sh
bun add @soroe/code @soroe/ui
```

```tsx file=src/Source.tsx live=330
import { CodeViewer } from '@soroe/code/react';

const text = `type Item = { price: number; count: number };

/** The sum of a basket, in the smallest unit of the currency. */
export function sumOf(items: readonly Item[]): number {
  let sum = 0;
  for (const { price, count } of items) sum += price * count;
  return sum;
}
`;

export default function Source() {
  return <CodeViewer name="src/price.ts" text={text} marked={[6]} />;
}
```

Preact 从 `@soroe/code/preact` 导入，hono/jsx 从 `@soroe/code/hono` 导入。颜色和尺寸都是 Soroe UI 的令牌，因此页面需要应用的 [`UiProvider`](./install.md)。

- **只加载要显示的语言。** 语言由 `name` 的扩展名或 `language` 决定，在该语言的文本第一次出现时获取。获取完成之前以及没有网络时，文本以单色显示
- **长文件依然轻快。** 只有接近可见区域的行才会逐行绘制，其余的行仍能用浏览器的查找功能找到。超过 200,000 个字符的文本不上色，因为读取它会让页面停顿
- **任何人写的文本都安全。** 代码不会成为浏览器读取的 HTML
- **复制的只有代码。** 行号不是文本的一部分，屏幕阅读器也不会读出

它的高度与代码相同。`className` 可以指定高度，`fill` 让它与所在的框一样高；这时内容在内部滚动。`marked` 标出某些行，`line` 滚动到某一行。只显示文件中间的一段时，`startLine` 是第一行的行号。

<!-- props: CodeViewerProps -->

## 更改了什么 {#changes}

`DiffViewer` 比较两段文本。用户可以选择单列或左右并排。在宽度小于 640 像素的地方始终是单列。

```tsx file=src/Change.tsx live=360
import { DiffViewer } from '@soroe/code/react';

const before = `export function sumOf(items) {
  let sum = 0;
  for (const { price } of items) sum += price;
  return sum;
}
`;
const after = `export function sumOf(items) {
  let sum = 0;
  // One line of a basket can hold several of the same thing
  for (const { price, count } of items) sum += price * count;
  return sum;
}
`;

export default function Change() {
  return <DiffViewer name="src/price.js" before={before} after={after} />;
}
```

- 没有更改的行会折叠，每处更改前后各保留三行。`context` 决定保留多少行
- 行内更改的词会标出。如果一行变成了完全不同的内容，则不标出
- `+` 和 `−` 符号表达与颜色相同的意思，屏幕阅读器会在这些行之前读出“添加”和“删除”
- 左右并排时，复制只包含开始选择的那一侧
- 添加和删除的行合计超过 5,000 行时，可能会显示为整段文本被替换，因为查找保留下来的行会让页面停顿

### 来自 git {#patch}

除了两段文本，也可以把 `git diff` 或 `diff -u` 的输出传给 `patch`。它可以包含多个文件，包括新建、删除和重命名的文件。补丁中没有各处更改之间的行，因此无法展开；查看器会说明每一段从第几行开始。不是补丁的文本会原样显示。

```tsx file=src/Patch.tsx live=300
import { DiffViewer } from '@soroe/code/react';

const patch = `diff --git a/config.json b/config.json
--- a/config.json
+++ b/config.json
@@ -8,3 +8,3 @@
   "name": "tea-shop",
-  "currency": "USD",
+  "currency": "JPY",
   "open": true
diff --git a/notes/old.txt b/notes/new.txt
similarity index 100%
rename from notes/old.txt
rename to notes/new.txt
`;

export default function Patch() {
  return <DiffViewer patch={patch} />;
}
```

<!-- props: DiffViewerProps -->

## 在聊天和 Markdown 中 {#markdown}

[`Markdown`](./markdown.md) 以单色绘制代码块。它的 `code` 可以把代码块交给查看器，例如用于助手的回答。

```tsx file=src/Answer.tsx live=260
import { CodeViewer } from '@soroe/code/react';
import { Markdown } from '@soroe/markdown/react';

const answer = `Add the \`count\` of each item:

\`\`\`ts
const sum = items.reduce((all, { price, count }) => all + price * count, 0);
\`\`\``;

const drawCode = (text: string, language?: string) => (
  <CodeViewer text={text} language={language} lineNumbers={false} />
);

export default function Answer() {
  return <Markdown text={answer} code={drawCode} />;
}
```

请像这里一样把函数放在组件外面。如果每次都传入新的函数，`Markdown` 会每次重新绘制整段文本。

## 在文件预览中 {#files}

`codeFiles` 在 [`FilePreview`](./components/files.md) 中打开代码和纯文本文件，并把 `.diff` 或 `.patch` 显示为更改内容。如果另一个查看器也能打开其中某些文件，请在 `viewers` 中把它放在前面。

```tsx file=src/Files.tsx
import { codeFiles } from '@soroe/code/react';
import { FilePreview, type FileItem } from '@soroe/ui/react';

type Props = { files: FileItem[]; open: string | undefined; onOpen: (id?: string) => void };

export default function Files({ files, open, onOpen }: Props) {
  return (
    <FilePreview
      items={files}
      current={open}
      onCurrent={onOpen}
      viewers={[codeFiles]}
      source={(file) => `/files/${file.id}`}
    />
  );
}
```

## 评论 {#comments}

两个查看器都可以传入 `comments`，让用户像审阅时那样在行上评论。评论由应用保存；`comments` 的内容和每个函数的用途见[文件评论](./components/comments.md)。

```tsx file=src/Review.tsx live=460
import { DiffViewer, type DiffPlace } from '@soroe/code/react';
import type { CommentThread } from '@soroe/ui/react';
import { useState } from 'react';

const before = 'const sum = price;\nshow(sum);\n';
const after = 'const sum = price * count;\nshow(sum);\n';

const first: CommentThread<DiffPlace> = {
  id: '1',
  place: {
    side: 'after',
    line: 1,
    file: 'price.js',
    quote: { text: 'const sum = price * count;' },
  },
  entries: [{ id: '1', name: 'Ada', text: 'Can the count be 0?' }],
};

export default function Review() {
  const [threads, setThreads] = useState([first]);
  const onAdd = (text: string, place: DiffPlace) => {
    const id = crypto.randomUUID();
    setThreads([...threads, { id, place, entries: [{ id, name: 'You', mine: true, text }] }]);
  };
  return (
    <div style={{ height: 420 }}>
      <DiffViewer {...{ before, after }} name="price.js" comments={{ threads, onAdd }} fill />
    </div>
  );
}
```

- 要评论，请选择一段代码并按下旁边的按钮，或先按列表中的加号再按某一行。评论以整行为单位。使用键盘时，按下加号后用上下方向键选择行
- 位置在 `CodeViewer` 中是 `{ line, quote }`，在 `DiffViewer` 中是 `{ side, line, file, quote }`；没有名称的文件没有 `file`。`quote` 包含这些行的文本，因此在更新后的文件中评论会跟随它们。如果这些行已不存在，评论会留在列表中，并在列表中说明。空行没有 `quote`，评论会留在原来的行号
- 在更改内容中，带有未解决评论的折叠行会显示出来
- 请为查看器指定高度，让列表在代码旁边滚动
- `bar={false}` 时没有打开列表的按钮。按下标记或开始新评论时，列表会打开

对于在 `FilePreview` 中打开的文件，请使用带有自己的 `view` 的 `codeFiles`：`{ ...codeFiles, view: (text, file) => <CodeViewer text={text} name={file.name} comments={comments} fill /> }`

## 行旁边的内容 {#gutter}

`gutter` 在行号前绘制您自己的内容，例如标记或小按钮。调用时会传入位置：在 `CodeViewer` 中是 `{ line }`，在 `DiffViewer` 中是 `{ side, line, file }`，其中 `side` 是 `before` 或 `after`。没有更改的行在两段文本中都有，它的位置是更改后的一侧。位置是普通数据，因此可以保存。

## 语言 {#languages}

Shell、C、C++、C#、CSS、Dart、Dockerfile、Elixir、Go、GraphQL、Haskell、HTML 和 XML、Java、JavaScript、JSON、Kotlin、Less、Lua、Makefile、Markdown、Objective-C、Perl、PHP、PowerShell、Python、R、Ruby、Rust、Scala、SCSS、SQL、Swift、TOML 和 INI、TypeScript、YAML，以及补丁。JSX 随 JavaScript 和 TypeScript 一起读取。Vue、Svelte 和 Astro 文件按 HTML 读取。

`languageOf` 根据文件名或 `tsx` 这样的词给出语言；`undefined` 表示没有对应的颜色。

## 服务器上的 hono/jsx {#honojsx-on-a-server}

由 hono/jsx 在服务器上绘制、又没有 CSS 打包工具的页面，需要在 `UiProvider` 中放置一次 `<CodeStyles />`。在其他情况下，导入查看器就会带上样式，`CodeStyles` 不绘制任何内容。完全没有构建的页面，请在 `@soroe/ui/styles.css` 之后链接 `@soroe/code/styles.css`。服务器生成的 HTML 中代码是单色的，颜色在浏览器中加上。

<!-- props: CodeStylesProps -->

## 内部包含的内容 {#what-is-inside}

[highlight.js](https://highlightjs.org)（BSD-3-Clause）读取各种语言，[jsdiff](https://github.com/kpdecker/jsdiff)（BSD-3-Clause）比较文本。两者都在包内，无需再安装其他东西。

<!-- translated from: 332200edc4e8 -->
