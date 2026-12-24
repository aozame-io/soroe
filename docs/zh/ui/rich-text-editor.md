# 富文本编辑器

`RichTextEditor` 是按成品的样子书写文本的编辑框：粗体就是粗体，列表就是列表。应用得到的是 Markdown，与 [Markdown 编辑器](./markdown-editor.md)相同，所以写下的内容可以用 [`Markdown`](./markdown.md) 显示，不需要保存新的格式。

> `@soroe/markdown` 还没有发布到 npm。包名注册后的第一个版本会包含它；在那之前，它在仓库的
> `packages/markdown` 里。

```tsx file=src/Note.tsx live=330
import { RichTextEditor } from '@soroe/markdown/react/rich';
import { useState } from 'react';

export default function Note() {
  const [text, setText] = useState('Tea for the meeting\n\n- Order **green tea**\n- Wash the cups');
  return <RichTextEditor aria-label="Note" value={text} onChange={setText} />;
}
```

这个编辑器在单独的路径上：`@soroe/markdown/react/rich`、`@soroe/markdown/preact/rich` 或 `@soroe/markdown/hono/rich`。它带有编辑引擎（[ProseMirror](https://prosemirror.net/)），加上读取 Markdown 的部分和按钮，压缩后约 110 KB；只有导入这个路径的页面才会加载它。在带服务器组件的 React 框架中，它是客户端组件。

- **进来和出去的都是 Markdown。** `value` 和 `onChange` 都是 Markdown 文本。对同一份保存的文本，应用可以在这个编辑器和 Markdown 编辑器之间切换，也可以两个都提供
- **日语等输入法可以使用。** 组字过程中按下的键交给输入法处理，见[日语等输入法](#input-methods)
- **文本里的东西不会运行。** Markdown 里的 HTML 按文字显示，链接只会得到链接可以使用的地址，见[保留的内容](#what-is-kept)
- **不用鼠标也能使用。** 按钮栏是一个工具栏，只占 Tab 键的一站，编辑框从不拦截 Tab 键

`RichTextEditor` 接受以下 props：

<!-- props: RichTextEditorProps -->

## 按钮和按键 {#buttons-and-keys}

| 按钮     | 快捷键             | 在行首输入             |
| -------- | ------------------ | ---------------------- |
| 粗体     | `Ctrl` `B`         |                        |
| 斜体     | `Ctrl` `I`         |                        |
| 删除线   | `Ctrl` `Shift` `X` |                        |
| 标题     |                    | `#` 到 `######` 加空格 |
| 引用     |                    | `>` 加空格             |
| 代码     | `Ctrl` `E`         | 三个反引号             |
| 链接     | `Ctrl` `K`         |                        |
| 无序列表 |                    | `-` 加空格             |
| 有序列表 |                    | `1.` 加空格            |
| 任务列表 |                    | `[ ]` 加空格           |

在 Mac、iPhone 和 iPad 上，快捷键用 `⌘` 代替 `Ctrl`。

光标在编辑框里时，这些按键由编辑器处理，而不是浏览器：例如在 Firefox 中按 `Ctrl` `K` 不会跳到搜索栏。在页面的其他地方，它们照常由浏览器处理。

- **按钮显示光标所在的位置。** 光标在粗体文字里时，粗体按钮处于按下状态（`aria-pressed`）；在列表里时，对应种类的按钮处于按下状态。再按一次，这种格式就去掉
- **代码**按钮在选中文字时把这些文字标为代码。没有选中内容时，它把段落变成代码块，把代码块变回段落。`Ctrl` `E` 只用于文字：标记选中的内容，或接下来输入的内容。按 `Shift` `Enter` 离开代码块
- **链接**按钮在按钮栏下面打开一行，用来填写地址。按 Enter 或“应用”生成链接，按 Escape 关闭这一行，光标回到文本里。`example.com` 会变成 `https://example.com`。光标在链接上时，这一行显示它的地址和一个移除链接的按钮
- **在列表里**，Enter 开始下一项，在空的项目上按 Enter 结束列表。`Ctrl` `]` 把项目缩进一级，`Ctrl` `[` 减少一级。`Ctrl` `Enter` 或任务前的复选框可以勾选任务
- **`Shift` `Enter`** 在段落内换行
- **`Ctrl` `Z`** 撤销上一次更改，`Ctrl` `Shift` `Z` 或 `Ctrl` `Y` 重做。一行刚变成列表或标题时按 Backspace，会变回输入的符号

和其他输入框一样，Tab 键会离开编辑框：拦截 Tab 键的输入框会困住只用键盘的人。在按钮栏里，方向键、Home 和 End 在按钮之间移动，Tab 键回到上次使用的按钮。

对屏幕阅读器来说，这个编辑框是多行文本框（`role="textbox"`、`aria-multiline`）。它的名称来自 `aria-label` 或 `FormField` 的标签，并会说明必填、有错误或只读的状态。

## 日语等输入法 {#input-methods}

输入法先组字，再把词放进文本：日语先输入假名，用空格键转换成汉字，再用 Enter 确认。在词确认之前，编辑器自己不做任何事：

- 确认词的 Enter 不会开始新的段落或列表项
- 组字过程中按下快捷键，不会改变这个词
- 由应用保存文本（`value`）时，正在组字的词不会被打断：新的 `value` 会等到词确认之后

粗体和斜体在不用空格分词的日语和中文文本中也有效。Markdown 是 `これは**強調**です`。

以上在 Chromium 中检查过：按输入法发送的方式发送组字，分别在 React、Preact 和 hono/jsx 中检查。各系统上真实的输入法、Safari 和 Firefox、屏幕阅读器和手机上还没有检查。

## 保留的内容 {#what-is-kept}

编辑器写出的 Markdown 读回来是同样的文本：同样的块、文字、链接和代码，每个字母和数字上的强调也相同。不是用编辑器写的文本，经过编辑器也不会被损坏：`Markdown` 显示出同样的文字和同样的外观，同样的链接和图片，标题、列表项、引用、表格和复选框的数量也和之前一样。

- **没有按钮的 Markdown 按原样保留。** 表格、HTML、图片、另起一行给出链接地址的定义（`[1]: https://…`）：编辑器把它们按 Markdown 的原文显示在虚线框中，并一字不差地写回去。在那里可以把它们当作文字修改
- **写法可能改变。** 用 `*` 写的列表会写成 `-`，用 `===` 下划线写的标题会写成 `#`，地址另写的链接（`[文字][1]`）会把地址写在里面，列表项之间的空行会统一。读出来的结果相同
- **强调加在文字上。** Markdown 不把 `**「強調」**です` 读作粗体，因为符号的一侧必须挨着文字。所以编辑器把粗体、斜体和删除线两端的空格、括号和其他标点写在符号外面：`「**強調**」です`。粗体末尾的代码也是这样
- **链接里的代码**如果含有反引号或 `]:`，会写成普通文字
- **空段落**和块末尾的换行不会写出：Markdown 没有表示它们的写法

在编辑器里生成的链接可以使用 `http:`、`https:`、`mailto:`、`tel:` 和站内地址。其他地址（例如 `javascript:`）会在填写地址的那一行被拒绝。随 Markdown 进来的这类地址会留在 Markdown 里，但在页面中不带地址，与 `Markdown` 的显示相同。

## 在表单中 {#in-a-form}

放在 [`FormField`](./forms.md) 里时，编辑器会得到标签、提示和错误信息。有了 `name`，Markdown 会随表单一起提交。

```tsx file=src/CommentForm.tsx live=330
import { RichTextEditor } from '@soroe/markdown/react/rich';
import { Button, FormField } from '@soroe/ui/react';

export default function CommentForm() {
  return (
    <form action="/comments" method="post">
      <FormField label="Comment" hint="Lists and links work here.">
        {(control) => <RichTextEditor {...control} name="comment" rows={4} />}
      </FormField>
      <Button type="submit">Send</Button>
    </form>
  );
}
```

没有 `value` 时，编辑器自己保存文本，从 `defaultValue` 开始。`readOnly` 显示可以阅读和选择但不能更改的文本；`disabled` 关闭整个编辑器。

由服务器写出的页面在任何脚本运行之前就显示按钮和文本，并随表单提交文本。页面的脚本加载后才能编辑。

## 文字 {#words}

按钮的名称是英语、日语或中文，取决于 [`UiProvider`](./install.md) 的区域设置或页面的 `lang`。`words` 可以换成别的文字，或其他语言的文字：

```tsx file=src/Notiz.tsx
import { RichTextEditor } from '@soroe/markdown/react/rich';

export default function Notiz() {
  return (
    <RichTextEditor
      aria-label="Notiz"
      words={{ bold: 'Fett', italic: 'Kursiv', linkAddress: 'Adresse des Links' }}
    />
  );
}
```

## 它不做的事 {#what-it-does-not-do}

- 没有表格、图片、颜色、字号和对齐的按钮。Markdown 没有颜色和字号；Markdown 有而没有按钮的内容会[按原样保留](#what-is-kept)
- 不上传图片或文件
- 不支持多人同时编辑同一份文本
- 不给出 HTML。要显示文本，把 Markdown 交给 [`Markdown`](./markdown.md)

<!-- translated from: 28b64d7cb91f -->
