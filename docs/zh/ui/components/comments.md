# 对文件的评论 {#comments-on-files}

人们可以在查看器中对文件发表评论：针对文字、某个位置或整页。文件中有标记，旁边的列表里有评论和回复。评论由应用保存；查看器负责绘制，并告诉应用用户做了什么。

## 在 PDF 查看器中 {#in-the-pdf-viewer}

[`PdfViewer`](../pdf.md) 已内置评论功能。传入 `comments` 即可：

```tsx file=src/Report.tsx
import { PdfViewer, type PdfPlace } from '@soroe/pdf/react';
import type { CommentEntry, CommentThread } from '@soroe/ui/react';
import { useState } from 'react';

type Thread = CommentThread<PdfPlace>;

/** Here the app asks its server. This one only makes an id. */
const save = async (text: string): Promise<CommentEntry> =>
  Promise.resolve({ id: crypto.randomUUID(), name: 'You', mine: true, date: new Date(), text });

export default function Report() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const change = (id: string, next: Partial<Thread>) =>
    setThreads((all) => all.map((one) => (one.id === id ? { ...one, ...next } : one)));
  return (
    <PdfViewer
      src="/files/report.pdf"
      label="Quarterly report"
      comments={{
        threads,
        onAdd: async (text, place) => {
          const entry = await save(text);
          setThreads((all) => [...all, { id: entry.id, place, entries: [entry] }]);
        },
        onReply: async (text, thread) =>
          change(thread.id, { entries: [...thread.entries, await save(text)] }),
        onResolve: (thread, resolved) => change(thread.id, { resolved }),
      }}
    />
  );
}
```

发表评论时，选中文字后按旁边的按钮，或先按列表中的加号，再按要评论的位置。使用键盘时，按加号后可以选择当前页面。按 Ctrl 或 ⌘ 加 Enter 发送。

[`CodeViewer` 和 `DiffViewer`](../code.md#comments) 也接受同样的 `comments`，用于代码行和更改的行。

## 在 CSV 和 JSON 查看器中 {#in-the-viewers-for-csv-and-json}

[`CsvViewer`](./viewers.md) 和 [`JsonViewer`](./viewers.md#a-tree-of-json) 接受同样的 `comments`，只有位置的形式不同：

```tsx file=src/Prices.tsx
import { CsvViewer, type CommentThread, type CsvPlace } from '@soroe/ui/react';
import { useState } from 'react';

type Thread = CommentThread<CsvPlace>;

export default function Prices({ text }: { text: string }) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const onAdd = (words: string, place: CsvPlace) => {
    const id = crypto.randomUUID();
    setThreads([
      ...threads,
      { id, place, entries: [{ id, name: 'You', mine: true, text: words }] },
    ]);
  };
  return <CsvViewer label="Prices" text={text} comments={{ threads, onAdd }} />;
}
```

- 在表格中，选择单元格或标题，再按表格下方的“评论”。`CsvPlace` 的 `row` 是该行在文件中的编号，标题为第 0 行；`column` 从 1 开始
- 在 JSON 中，选择一个值。`JsonPlace` 的 `path` 是通向它的路径，例如 `$.items[0].price`；整个文件为 `$`
- 按列表中的加号，会对当前选中的内容发表评论；没有选中时会询问位置。在表格中，可以用方向键移动到单元格，再按 Enter 确定。在两种查看器中，提示旁的按钮都会使用当前选中的内容
- 行重新排序时，评论会跟随它的单元格。在列表中选择被搜索隐藏的评论时，搜索会结束
- 一个单元格有多条评论时只有一个标记，列表中会显示全部

对于在 [`FilePreview`](./files.md#with-viewers) 中打开的文件，请在绘制查看器的地方传入 `comments`：`{ ...csvFiles, view: (text, file) => <CsvViewer text={text} label={file.name} comments={commentsOf(file)} /> }`。

[Excel 和 Word 查看器](../office.md#comments)和[字体查看器](./fonts.md#comments)也接受 `comments`，各有自己的位置形式。

## 应用提供什么 {#what-the-app-gives}

`comments` 包含 `threads`，以及用户每种操作对应的函数。省略某个函数，对应的按钮就不会出现；只有 `threads` 时，评论只能阅读。

| `comments` 中 | 含义                                                               |
| ------------- | ------------------------------------------------------------------ |
| `threads`     | 评论，每条都有 `place`（位置）和 `entries`（评论本身及其后的回复） |
| `onAdd`       | 有人对某个位置发表了评论。请保存，并添加带有该 `place` 的讨论串    |
| `onReply`     | 有人回复了讨论串                                                   |
| `onResolve`   | 讨论串已解决，或被重新打开。请更新它的 `resolved`                  |
| `onEdit`      | 有人修改了自己的文字（`mine`）                                     |
| `onDelete`    | 有人经确认后删除了自己的文字                                       |
| `people`      | 可以用 `@` 提及的人                                                |
| `loading`     | 评论正在加载。`error` 和 `onRetry` 表示加载失败                    |

- 函数可以返回 Promise。按钮会等待它完成；如果被拒绝，查看器会说明失败，并保留已写的文字。
- `place` 是普通数据。请以 JSON 保存，并原样传回。
- `mine` 只决定显示哪些按钮。谁可以修改或删除评论，需要由你的服务器检查。
- 传入新的 `threads` 后，其他人的新评论就会出现；正在书写的内容会保留。

已解决的评论会从文件中消失，保留在列表的“已解决”中。

## 换成较新的文件时 {#in-a-newer-file}

文件换成新版本后，文字的位置会改变。因此，针对文字的评论会在 `place.quote` 中保存这些文字，以及前后各最多 32 个字符。查看器会在当前打开的文件中查找它们：

- 前后增加了文字，或换行位置改变，都不影响查找。在 PDF 中，文字移到其他页面时，评论也会跟随。
- 相同的文字出现多次时，选择前后文字也相同的那一处。
- 评论绝不会被移到只是看起来相同的位置。文字已不存在，或只剩下处于不同上下文中的短词时，评论仍留在列表中，并说明它的位置已不在文件中。

针对页面上某一点的评论没有可供查找的文字：无论那里现在是什么，它都留在同一页的同一位置。[3D 模型](../model.md)上的点也是如此，只要那里仍有模型的表面。

在表格和 JSON 中，用来查找的文字是单元格或值本身的文字，前后文字则是同一行或同一对象中相邻的内容。因此，针对某个 `0` 的评论在前面插入其他行后会跟随自己的行，而不会移到另一行的 `0` 上。标题只在标题中查找，JSON 的值只在相同的键下查找。如果文字本身已更改，评论会留在列表中，并说明它的位置已不存在。空单元格、对象和列表没有自己的文字：针对它们的评论留在原来的行和列，或原来的路径。

## 在你自己的查看器中 {#in-a-viewer-of-your-own}

`CommentArea` 包住文件并绘制列表。`useComments` 保存当前选中的评论和正在书写的位置。`CommentToggle` 显示列表，`CommentPin` 标记位置。位置是什么由你决定：任何普通数据都可以，这里是行号。

```tsx file=src/Notes.tsx live=420
import {
  CommentArea,
  CommentPin,
  CommentToggle,
  useComments,
  type CommentPlace,
  type CommentThread,
} from '@soroe/ui/react';
import { useState } from 'react';

type Line = CommentPlace & { line: number };

const LINES = ['The door is 90 cm wide.', 'The roof is red.', 'There are two windows.'];

export default function Notes() {
  const [threads, setThreads] = useState<CommentThread<Line>[]>([
    { id: 'roof', place: { line: 2 }, entries: [{ id: '1', name: 'Ada', text: 'Not blue?' }] },
  ]);
  const state = useComments<Line>();
  const comments = {
    threads,
    onAdd: (text: string, place: Line) => {
      const id = crypto.randomUUID();
      setThreads([...threads, { id, place, entries: [{ id, name: 'You', mine: true, text }] }]);
    },
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 380 }}>
      <CommentToggle comments={comments} state={state} />
      <CommentArea
        comments={comments}
        state={state}
        placeLabel={({ line }) => `Line ${line}`}
        orderOf={({ place }) => place.line}
        onShow={() => undefined}
        onNew={() => state.pick(true)}
        pickHint="Press a line."
        whole={{ label: 'Comment on line 1', place: { line: 1 } }}
      >
        <ol>
          {LINES.map((text, index) => (
            <li key={text} onClick={() => state.isPicking && state.start({ line: index + 1 })}>
              {text}{' '}
              {threads
                .filter(({ place }) => place.line === index + 1)
                .map((thread) => (
                  <CommentPin key={thread.id} thread={thread} state={state} />
                ))}
            </li>
          ))}
        </ol>
      </CommentArea>
    </div>
  );
}
```

- 按下加号时会调用 `onNew`。用文件中选中的内容调用 `state.start(place)`，或调用 `state.pick(true)` 让用户指出位置。`state.isPicking` 期间，下一次在文件上按下的地方就是该位置。
- `whole` 是为无法指点的人准备的：不需要指针就能确定的位置，例如当前页面或选中的单元格。
- 在列表中选择评论时会调用 `onShow`：请滚动到它的位置。
- `state.draft` 是正在书写评论的位置，用于在文件中标记它。
- `CommentOffer` 是放在刚选中的文字旁边的按钮。
- `CommentArea` 会填满一个设有 `display: flex` 和高度的元素。宽度小于 600 像素时，列表会移到文件下方。

要在较新的文件中重新找到文字，请保存 `quoteAt` 的结果，并用 `findQuote` 查找。找不到的讨论串通过 `isLost` 告知：

```ts file=src/places.ts
import { findQuote, quoteAt } from '@soroe/ui/react';

const old = 'Orders grew by 12% in June.';
const place = { quote: quoteAt(old, 15, 18) };

const newer = 'A short summary. Orders grew by 12% in June.';
export const found = place.quote && findQuote(newer, place.quote); // [32, 35]
```

## 文字与屏幕阅读器 {#words-and-screen-readers}

列表中的文字默认是英语。与其他组件一样，为 `UiProvider` 传入 `words={{ 'zh-Hans': zhHans }}` 后会变为中文（[语言](../languages.md)）。在 `PdfViewer` 中也是如此，即使查看器有自己的 `locale`。

每个标记都是一个按钮，会读出是谁写的评论以及内容（“Ada 的评论：这样对吗？”）。按下后，列表会在该评论处打开，键盘操作也转到列表中。添加、解决或删除评论时，也会读出结果。

## CommentArea 的 props {#props-of-commentarea}

<!-- props: CommentArea -->

## CommentPin 的 props {#props-of-commentpin}

<!-- props: CommentPin -->

## CommentToggle 的 props {#props-of-commenttoggle}

<!-- props: CommentToggle -->

## CommentOffer 的 props {#props-of-commentoffer}

<!-- props: CommentOffer -->

<!-- translated from: 610b44117cf7 -->
