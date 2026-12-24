# Markdown

`@soroe/markdown` 以 Soroe UI 的外观显示用 Markdown 写的文本。它是独立的包，所以不用 Markdown 的应用不会带上它。

> `@soroe/markdown` 还没有发布到 npm。包名注册后的第一个版本会包含它；在那之前，它在仓库的
> `packages/markdown` 里。[Markdown 编辑器](./markdown-editor.md)和[富文本编辑器](./rich-text-editor.md)在同一个包里。

```sh
bun add @soroe/markdown @soroe/ui
```

```tsx file=src/Recipe.tsx live=340
import { Markdown } from '@soroe/markdown/react';

const recipe = `# Brewing tea

Good tea needs **fresh water** and a little patience.

1. Warm the pot with hot water, then pour it out
2. Add the leaves and the water
3. Wait, then pour through a strainer

> Water that is still boiling makes green tea bitter.

More in the [guide to tea](https://example.com/tea).`;

export default function Recipe() {
  return <Markdown text={recipe} />;
}
```

Preact 从 `@soroe/markdown/preact` 导入，hono/jsx 从 `@soroe/markdown/hono` 导入。颜色和尺寸是 Soroe UI 的令牌，
所以页面需要应用的 [`UiProvider`](./install.md)。

- **任何人写的文本都安全。** 文本会变成元素，绝不会成为浏览器读取的 HTML；见
  [任何人写的文本](#a-text-from-anybody)
- **HTML 本身就是完整的。** 服务器写出整段文本，浏览器里没有等待脚本的东西。在带服务器组件的 React 框架里，
  `Markdown` 就是服务器组件
- **看不见也能读。** 标题保持顺序，宽表格和很长的代码行可以用键盘滚动，任务的复选框以该项的文字为名称

`Markdown` 接受这些 props：

<!-- props: MarkdownProps -->

## 能读的写法 {#what-it-reads}

它读取 [CommonMark](https://commonmark.org/)，以及 GitHub 在其上增加的内容：表格、任务列表、删除线，以及不加任何标记就成为链接的地址。

```tsx file=src/Week.tsx live=330
import { Markdown } from '@soroe/markdown/react';

const week = `| Tea | Water | Minutes |
| :-- | :-: | --: |
| Green | 80 °C | 2 |
| Black | 95 °C | 4 |

- [x] Order green tea
- [ ] Try the ~~oolong~~ herbal blend

Questions to tea@example.com, or see https://example.com/tea.`;

export default function Week() {
  return <Markdown text={week} />;
}
```

- 表格可以指定每一列的对齐方式。比所在位置更宽时，它就地滚动，也可以用键盘滚动；对屏幕阅读器来说，各列的标题就是它的名称
- 任务的复选框显示是否完成。它不能点击：文本只是显示，不是编辑
- 代码保留输入的每一个字符。围栏后面的语言会成为 `<code>` 的类 `language-…`，这正是高亮工具要找的；`Markdown` 自己不上色。用 `code` 可以把代码块交给带颜色的查看器：见[在聊天和 Markdown 中](./code.md#markdown)
- 段落中的换行是一个空格，和 HTML 一样。夹在两个日文或中文字符之间的换行什么也不是，因为这些语言书写时不加空格
- 命名字符引用中，读取 HTML 4 的那些（`&copy;`、`&nbsp;`、`&rarr;` 以及另外 250 个），数字字符引用（`&#169;`）全部读取。其他名称按原样显示

不读取：脚注、数学公式和 GitHub 的提示（`> [!NOTE]`）。脚注按其文字显示。

## 页面中的标题 {#headings}

一个页面只有一个 `<h1>`，来自数据库字段的文本不应该再带来第二个。`headingLevel` 是 `#` 得到的级别：
`headingLevel={3}` 时，`#` 是 `<h3>`，`##` 是 `<h4>`。大小仍是文本中的大小，所以 `#` 依然最大。标题不会超过 `<h6>`。

## 任何人写的文本 {#a-text-from-anybody}

`Markdown` 是为访客写的文本而做的：评论、描述、语言模型的回答。无论文本是什么，其中的内容都不会运行。

```tsx file=src/Comment.tsx live=300
import { Markdown } from '@soroe/markdown/react';

const comment = `# Thanks!
This worked for me.

<img src="x" onerror="alert('hello')">

[Click here](javascript:alert('hello')) to see what I mean.
![A photo of my cup](https://example.com/cup.jpg)`;

export default function Comment() {
  return <Markdown text={comment} headingLevel={3} breaks images={false} newTab />;
}
```

- **HTML 绝不运行。** 文本中的 HTML 按原样以代码字体显示。注释（`<!-- … -->`）被省略，`<br>` 是换行，这是在表格中换行的唯一方法。
  文本从不作为 HTML 交给浏览器，所以没有需要净化的东西，也没有可以绕过的东西
- **链接只通向任何人写的文本可以去的地方**：`https:` 和 `http:`、邮件地址（`mailto:`）、电话号码（`tel:`），或你自己网站的路径。
  通向其他地方的链接，例如 `javascript:` 或 `data:`，只剩下文字。地址中的大写字母、制表符和字符引用都无法让它通过
- **图片只来自 `https:`、`http:` 或你自己的网站。** 来自别处的图片会告诉它的服务器，谁在什么时候打开了这段文本。
  设置 `images={false}` 时不加载任何图片；每张图片都是带有其描述的链接
- **无法读取的文本按原样显示。** 嵌套几千层的文本不会让页面停住

`breaks` 让每个换行都成为换行，就像 GitHub 的评论或聊天中那样。`newTab` 让链接在新标签页中打开，并带有 `rel="noopener noreferrer"`。

仍由应用决定的是：陌生人的链接可以通向哪里。`Markdown` 放行网络上的所有地址，包括伪装成你的网站的地址。

## 服务器上的 hono/jsx {#honojsx-on-a-server}

由 hono/jsx 在服务器上绘制、没有 CSS 打包工具的页面，在 `UiProvider` 内放一次 `<MarkdownStyles />`。
其他情况下，导入 `Markdown` 就会带上它的样式，`MarkdownStyles` 什么也不绘制。完全没有构建的页面，在
`@soroe/ui/styles.css` 之后链接 `@soroe/markdown/styles.css`。

<!-- props: MarkdownStylesProps -->

## 里面有什么 {#what-is-inside}

读取 Markdown 的是 [marked](https://github.com/markedjs/marked)；只使用它读取的部分，不使用写 HTML 的部分。
它在包的内部，所以不需要另外安装任何东西。显示 Markdown 的应用，压缩后的脚本大约增加 22 KB。

<!-- translated from: 867f887520a3 -->
