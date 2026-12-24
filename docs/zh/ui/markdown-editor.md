# Markdown 编辑器

`MarkdownEditor` 是用来书写 Markdown 的文本框，带有写符号的按钮和预览。它来自 `@soroe/markdown`，也就是 [`Markdown`](./markdown.md) 所在的包，预览由 `Markdown` 绘制。

> `@soroe/markdown` 还没有发布到 npm。包名注册后的第一个版本会包含它；在那之前，它在仓库的
> `packages/markdown` 里。

```tsx file=src/Note.tsx live=330
import { MarkdownEditor } from '@soroe/markdown/react';
import { useState } from 'react';

export default function Note() {
  const [text, setText] = useState('Tea for the meeting\n\n- Order **green tea**\n- Wash the cups');
  return <MarkdownEditor aria-label="Note" value={text} onChange={setText} />;
}
```

Preact 从 `@soroe/markdown/preact` 导入，hono/jsx 从 `@soroe/markdown/hono` 导入。编辑器保存输入的内容并监听按键，所以在带有服务器组件的 React 框架中，它是客户端组件。

- **普通的文本框。** 输入的内容就是 Markdown 本身，放在 `<textarea>` 里。输入法、撤销、拼写检查、语音输入和手机键盘都像在其他文本框里一样工作；见[日语等输入法](#input-methods)
- **按钮负责写符号。** 不必知道粗体是 `**`。再按一次按钮，符号就会去掉
- **不用鼠标也能用。** 这一排按钮是一个工具栏，对 Tab 键来说只是一站；文本框从不占用 Tab 键

`MarkdownEditor` 接受以下 props：

<!-- props: MarkdownEditorProps -->

## 按钮和按键 {#buttons-and-keys}

| 按钮     | 快捷键     | 写入的内容                                               |
| -------- | ---------- | -------------------------------------------------------- |
| 粗体     | `Ctrl` `B` | 在选中内容两侧写 `**`                                    |
| 斜体     | `Ctrl` `I` | 在选中内容两侧写 `*`                                     |
| 删除线   |            | 在选中内容两侧写 `~~`                                    |
| 标题     |            | 在行首写 `##`                                            |
| 引用     |            | 在每行行首写 `>`                                         |
| 代码     | `Ctrl` `E` | 在选中内容两侧写 `` ` ``；选中多行时，在前后各加一行围栏 |
| 链接     | `Ctrl` `K` | `[选中内容](url)`，并选中 `url`，以便直接输入或粘贴      |
| 无序列表 |            | 在每行行首写 `-`                                         |
| 有序列表 |            | 在每行行首写 `1.`、`2.`、…                               |
| 任务列表 |            | 在每行行首写 `- [ ]`                                     |

行首的符号后面跟一个空格。在 Mac、iPhone 和 iPad 上，快捷键用 `⌘` 代替 `Ctrl`。在这些设备上，`Ctrl` 加字母会移动光标，编辑器不去动它。

光标在文本框里时，这些按键由编辑器处理，而不是浏览器：例如在 Firefox 中按 `Ctrl` `K` 不会跳到搜索栏。在页面的其他地方，它们照常由浏览器处理。

- **文字两侧的符号**紧贴着文字：选中内容两端的空格留在外面，因为 `** 粗体 **` 不是粗体。没有选中任何内容时，写入一对符号，光标停在两者之间。再按一次，符号去掉，同样的文字仍然被选中
- **行首的符号**写在选中内容碰到的每一行前面，中间的空行会跳过。如果这些行都已经有这个符号，按钮就把它去掉。列表可以换种类：把无序列表改成有序列表时，`-` 被替换，每行的缩进保留
- **在列表中按 Enter** 会用同样的符号开始下一项：下一个编号，或一个空的复选框。在没有内容的项上按 Enter 会去掉符号，列表就此结束。引用也以同样的方式继续
- **链接**：如果选中的是一个地址（`https://…`），它会被放进地址的括号里，光标则停在写链接文字的位置

每次更改都像输入一样写入，所以浏览器的撤销会把它撤回，每次撤回一个按钮的操作。

按 Tab 键会离开文本框，和其他文本框一样：占用 Tab 键的文本框会困住只用键盘的人。在这一排按钮中，方向键、Home 和 End 在按钮之间移动，Tab 键会回到上次用过的那个按钮。

## 日语等输入法 {#input-methods}

输入法在文字进入文本之前先组字：日语先输入假名，用空格键转换成汉字，再用 Enter 确认。在文字确认之前，编辑器自己什么也不做：

- 确认文字的 Enter 不会开始新的列表项
- 在组字途中按快捷键，不会把符号写进文字里
- 由应用保存文本（`value`）时，也不会打断正在组的字

粗体和斜体在日语和中文里也有效，这些语言的词之间没有空格：`これは**強調**です`。因此斜体用 `*` 而不是 `_` 来写，Markdown 只在词的边缘读取 `_`。

有一点取决于 Markdown：当选中内容的第一个或最后一个字符是括号或其他标点，而它的另一侧紧挨着文字时，CommonMark 不会把这些符号读成粗体（`これは**「強調」**です`）。预览会显示实际结果。

## 在表单中 {#in-a-form}

放在 [`FormField`](./forms.md) 里时，编辑器会得到标签、提示和错误信息。有了 `name`，文本会随表单一起提交，预览打开时也一样。

```tsx file=src/CommentForm.tsx live=330
import { MarkdownEditor } from '@soroe/markdown/react';
import { Button, FormField } from '@soroe/ui/react';

export default function CommentForm() {
  return (
    <form action="/comments" method="post">
      <FormField label="Comment" hint="Markdown works here.">
        {(control) => <MarkdownEditor {...control} name="comment" rows={4} />}
      </FormField>
      <Button type="submit">Send</Button>
    </form>
  );
}
```

没有 `value` 时，编辑器自己保存文本，从 `defaultValue` 开始。`readOnly` 显示可以预览但不能更改的文本；`disabled` 关闭整个编辑器。

## 预览 {#the-preview}

最后一个按钮按阅读时的样子显示文本，再按一次回到文本框。预览由 [`Markdown`](./markdown.md) 绘制，所以任何人写的文本在这里和之后显示的地方一样安全。给 `viewer` 传入页面显示文本时使用的 props，让两处以同样的方式读取文本：

```tsx file=src/CommentField.tsx
import { MarkdownEditor } from '@soroe/markdown/react';

export default function CommentField() {
  return (
    <MarkdownEditor
      aria-label="Comment"
      name="comment"
      viewer={{ headingLevel: 3, breaks: true, images: false }}
    />
  );
}
```

预览打开时，写符号的按钮暂时不可用。`preview={false}` 会去掉预览按钮，适用于自己在文本框旁边显示文本的应用。

## 文字 {#words}

按钮的名称是英语、日语或中文，取决于 [`UiProvider`](./install.md) 的区域设置或页面的 `lang`。`words` 可以换成别的文字，或其他语言的文字：

```tsx file=src/Notiz.tsx
import { MarkdownEditor } from '@soroe/markdown/react';

export default function Notiz() {
  return (
    <MarkdownEditor
      aria-label="Notiz"
      words={{ bold: 'Fett', italic: 'Kursiv', preview: 'Vorschau' }}
    />
  );
}
```

## 它不做的事 {#what-it-does-not-do}

- 输入时不显示带格式的效果：文本框显示 Markdown，预览显示结果。[富文本编辑器](./rich-text-editor.md)会显示，并给出同样的 Markdown
- 不上传图片或文件。图片写成 `![描述](地址)`
- 不给符号上色
- 没有写表格的按钮。手写的表格由 `Markdown` 读取

<!-- translated from: 721d2e870d81 -->
