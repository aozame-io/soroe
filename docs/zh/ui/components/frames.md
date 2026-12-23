# 内嵌框架 {#frames}

## 页面里的页面 {#a-page-inside-the-page}

`Frame` 在你的页面里显示另一个页面：地图、视频、其他网站的表单、邮件、用户所写内容的预览。它是一个 `<iframe>`，一开始就放在 sandbox 里，
大小由你指定，页面加载慢或没有加载出来时会告诉用户。

```tsx file=src/Letter.tsx live
import { Frame } from '@soroe/ui/react';

const LETTER = `
  <body style="margin: 0; padding: 16px; font: 16px/1.6 system-ui, sans-serif; color: #1f2328; background: #fff">
    <h1 style="margin: 0 0 8px; font-size: 20px">Your order is on its way</h1>
    <p style="margin: 0">It left our warehouse this morning and should arrive on Friday.</p>
  </body>`;

export default function Letter() {
  return <Frame title="The letter about your order" html={LETTER} fit />;
}
```

- `title` 向屏幕阅读器说明内嵌框架里是什么，必须填写
- `src` 是页面的地址。`html` 是你手里的 HTML 文本：它会成为一个独立的页面，样式不会影响你的应用，脚本不会运行，也读不到你的页面
- 页面在接近屏幕时才加载。`loading="eager"` 会让它和你的页面一起加载

<!-- props: Frame -->

## 内嵌框架的大小 {#the-size-of-a-frame}

内嵌框架不知道里面的页面有多大。请指定下面其中一项：

- `height`：像素数，或任意 CSS 长度
- `ratio`：宽高比，用于视频或地图：`ratio={16 / 9}`
- `fit`：和里面的页面一样高，之后高度变化时也会跟随（文字换行、晚到的图片或字体、展开的内容）。这时 `height` 是页面报告自己高度之前的
  高度，这样你的页面不会跳动；`minHeight` 和 `maxHeight` 限定范围
- `pageWidth`：里面的页面排版时使用的宽度。内嵌框架比它窄时，页面会被缩小显示，而不是被挤压，就像一张宽页面的小图。它可以和上面三项中的
  任意一项一起使用

对于 `html`，以及去掉了 sandbox（`sandbox={false}`）的与你的应用同源的页面，`fit` 自己就能工作。其他页面需要报告自己的高度：
它调用一次 `connectParent`
（[见下文](#calling-the-page-inside)）。两样都不做的页面会保持你给的 `height`。

`fit` 做不到的事：

- 把自己拉伸到窗口大小的页面（`body { min-height: 100vh }`）不会比内嵌框架矮，所以内嵌框架会跟着它变高，但不会再变矮
- 总是比窗口高一点的页面（`min-height: 100vh` 再加上外边距）会让内嵌框架不停变高。内嵌框架在几步之后会发现这一点，退回去，并停在那个高度
- 宽度不会自适应：内嵌框架的宽度就是你放置它的地方的宽度
- 里面的页面打开的对话框或菜单会在内嵌框架边缘被截断。请给内嵌框架留出空间，或者让里面的页面请你的页面来显示
  （[互相调用](#calling-the-page-inside)）

## 里面的页面可以做什么 {#what-the-page-inside-may-do}

里面的页面处在 [sandbox](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe#sandbox) 中。`sandbox`
列出它可以做的事：

- 不写 `sandbox` 时，**其他来源**的页面以它自己的身份运行脚本和表单，可以使用自己的 Cookie 和存储（`allow-scripts`、
  `allow-same-origin`、`allow-forms`）。它不能把你的页面带到别的地址，不能打开窗口、开始下载或显示 `alert` 对话框
- 不写 `sandbox` 时，**与你的应用同源**的页面可以运行脚本和表单，但不是以它自己的身份（`allow-scripts`、`allow-forms`）。
  对你信任的页面，请写 `sandbox={false}`
- 不写 `sandbox` 时，`html` 什么都不能做：没有脚本，没有表单，也没有会打开窗口的链接
- `sandbox={['allow-scripts', 'allow-popups']}` 精确列出允许的事。`sandbox={false}` 去掉 sandbox

```tsx file=src/Video.tsx
import { Frame } from '@soroe/ui/react';

export default function Video() {
  return (
    <Frame
      title="How to brew coffee"
      src="https://videos.example/embed/42"
      ratio={16 / 9}
      sandbox={['allow-scripts', 'allow-same-origin', 'allow-presentation', 'allow-popups']}
      allow="fullscreen; picture-in-picture"
    />
  );
}
```

sandbox 不做的两件事：

- **与你的应用同源**的页面如果可以以自己的身份运行脚本（同时有 `allow-scripts` 和 `allow-same-origin`），就能接触你的页面，并去掉
  自己的 sandbox。所以对你自己的页面，除非你把它列出来，`Frame` 不加 `allow-same-origin`。绝不要把不是你写的 HTML 放进同时允许这两项的内嵌框架。
  服务器不知道你的应用的地址：在服务器上，带主机名的地址（`https://…`）即使是你自己的，也被当作其他来源。
  你自己的页面的地址请不带主机名来写（`/help`）
- 只有 `allow-scripts` 而没有 `allow-same-origin` 时，页面的来源没有名字。很多页面这样就无法工作：浏览器会拒绝它们的 Cookie 和存储，
  而且除非服务器允许任意来源，还会拒绝它们自己的脚本

`allow` 传递摄像头、全屏等设备功能，`referrerPolicy` 决定对方网站能得知你的页面的哪些信息。两者都是 `<iframe>` 的属性。

## 慢的页面和加载不出来的页面 {#slow-pages-and-pages-that-do-not-come}

页面还在加载时，内嵌框架会在片刻之后显示“正在加载”。超过 `timeout`（15 秒）仍未加载出来时，内嵌框架会说明情况，并提供重试按钮和在新标签页中
打开该地址的链接。`fallback` 可以替换这句话，`timeout={0}` 表示一直等待。

浏览器不会告诉你的页面内嵌框架为什么是空的。拒绝被嵌入的网站（`X-Frame-Options`，或 Content-Security-Policy 中的
`frame-ancestors`）在你的页面看来像是加载好了，而用户看到的是浏览器自己的提示，或者什么都没有。只有页面自己说明时，内嵌框架才能知道
页面确实在那里：加上 `awaitLink` 后，内嵌框架会等到里面的页面调用 `connectParent`，没有回音就当作页面没有加载出来。这需要一个你能修改的页面。

加上 `poster` 后，在用户按下按钮之前什么都不会加载，所以在那之前对方网站对这次访问一无所知：

```tsx file=src/Map.tsx live
import { Frame } from '@soroe/ui/react';

const MAP = `
  <body style="margin: 0; display: grid; place-items: center; height: 100vh; font: 16px system-ui, sans-serif; background: #d7ebdd">
    The map would be here.
  </body>`;

export default function Map() {
  return <Frame title="the map" html={MAP} height={160} poster />;
}
```

`poster` 是显示在按钮后面的图片，传 `true` 则只有按钮。

## 调用里面的页面 {#calling-the-page-inside}

不同来源的两个页面无法互相接触。它们可以发送消息，而消息可能来自任何地方，所以每一方都要检查自己在听谁说话。`useFrameLink` 和
`connectParent` 负责这件事，并让每个页面像调用自己的 `async` 函数一样，调用对方列出的函数。

外面的页面，在你的应用里：

```tsx file=src/Editor.tsx
import { Button, Frame, useFrameLink } from '@soroe/ui/react';
import { useState } from 'react';

/** What the page inside lets this page call. */
type Inside = { setTheme: (theme: 'light' | 'dark') => void; text: () => string };

export default function Editor() {
  const [saved, setSaved] = useState('');
  const link = useFrameLink<Inside>({
    // What the page inside may call here
    methods: { save: (text: string) => setSaved(text) },
    // Types are gone when the app runs: look at what really came
    accepts: (name, args) => name === 'save' && typeof args[0] === 'string',
  });
  return (
    <>
      <Button onClick={() => void link.remote.setTheme('dark')}>Dark</Button>
      <Button onClick={async () => setSaved(await link.remote.text())}>Read the text</Button>
      <Frame title="Editor" src="https://editor.example/embed" link={link} fit />
      <p>{saved}</p>
    </>
  );
}
```

里面的页面，在另一个网站上。`@soroe/ui/frame` 里没有框架库，也没有样式：

```ts file=src/embed.ts
import { connectParent } from '@soroe/ui/frame';

/** What the page around lets this page call. */
type Around = { save: (text: string) => void };

const field = document.querySelector('textarea');

const parent = connectParent<Around>({
  // Which sites may frame this page and call it
  origin: 'https://app.example',
  methods: {
    setTheme: (theme: 'light' | 'dark') => {
      document.documentElement.dataset['theme'] = theme;
    },
    text: () => field?.value ?? '',
  },
  accepts: (name, args) => name === 'text' || args[0] === 'light' || args[0] === 'dark',
});

field?.addEventListener('change', () => void parent.remote.save(field.value));
```

它的工作方式，以及它检查什么：

- 里面的页面向父页面打招呼。你的页面只回应来自这个内嵌框架的窗口、并且来源是其 `src` 的来源（或你给的 `origin`）的招呼，并交出一条私有的
  通道。里面的页面只接受来自父页面、并且来源在它所列范围内的通道。其他窗口无法使用或读取这条通道
- 只有 `methods` 中的函数可以被调用，而且只能用它们自己的名字。`accepts` 在每次调用运行之前先查看，返回 `false` 就拒绝。
  模式校验库就用在这里
- 参数和结果会被复制（`structuredClone`）：普通数据、日期、Map、类型化数组可以发送。函数和 DOM 元素不能发送
- 调用会等待里面的页面连接。在 `timeout`（10 秒）内没有回答时，它会以 `code` 为 `timeout` 的 `FrameError` 失败；其他的 `code`
  有 `closed`（里面的页面被重新加载）、`unknown`（没有这个函数）、`refused`（`accepts` 拒绝了）和 `failed`（函数抛出了异常；只有它的
  消息会传过去）。`isFrameError(error)` 可以把这种错误和其他错误区分开
- 被重新加载的里面的页面会自己重新连接
- `connectParent` 还会为 `fit` 报告页面的高度。`height: false` 可以关掉它

它不做的事：

- 它不能让你无法控制的页面作出回答。对方的页面必须调用 `connectParent`
- 没有 `allow-same-origin` 的 sandbox 中的内嵌框架没有可供检查的来源。这时你的页面只知道回答来自这个内嵌框架的窗口，不知道里面是哪个网站。
  内嵌框架里跳转到的页面同样可以打招呼。不要向这样的内嵌框架发送任何秘密的内容，`methods` 里只列出里面的任何人都可以调用的函数
- 任何一方写 `origin: '*'` 都会关闭来源检查。只在谁都可以调用你所列函数的页面上使用

不用 `Frame` 组件时，`@soroe/ui/frame` 的 `connectFrame(iframe, options)` 可以为页面上已有的 `<iframe>` 建立同样的连接。

## 往里面的页面放东西 {#putting-things-into-the-page-inside}

`Frame` 可以往里面的页面放三样东西：CSS（`css`）、主题（`theme`）和在那里运行的函数（`scripts`）。

```tsx file=src/Receipt.tsx
import { Frame, frameScript } from '@soroe/ui/react';

const CSS = `
  body { margin: 0; font: var(--soroe-text-m)/1.6 var(--soroe-font); color: var(--soroe-text); background: var(--soroe-surface); }
  .found { background: var(--soroe-accent-soft); }
`;

/** Runs in the page inside: `document` is that page, and only the arguments come along. */
function mark(word: string): void {
  for (const cell of document.querySelectorAll('td'))
    if (cell.textContent?.includes(word)) cell.classList.add('found');
}

export default function Receipt({ html, word }: { html: string; word: string }) {
  return (
    <Frame
      title="Receipt"
      html={html}
      height={320}
      sandbox={['allow-scripts']}
      css={CSS}
      theme
      scripts={[frameScript(mark, word)]}
    />
  );
}
```

- `css` 是给里面的页面的 CSS。它排在页面自己的 CSS 之后
- `theme` 把浅色或深色（`color-scheme`）以及每个 `--soroe-*` 令牌在内嵌框架所在位置的值交给页面。页面在自己的 CSS 里，
  或在你给的 `css` 里使用它们。主题变化时，页面会得到新的值
- `scripts` 是用 `frameScript(fn, ...args)` 生成的函数。函数写在你的应用里，用 TypeScript：它和应用一起被检查和构建。
  每个函数在进入内嵌框架的每个页面中运行一次
- `link.run(fn, ...args)` 立刻在来自某个地址的页面中运行一个函数，并把它返回的值交回来：

```ts file=src/total.ts
import type { FrameLink } from '@soroe/ui/react';

export async function total(link: FrameLink): Promise<string> {
  const text = await link.run((id: string) => document.getElementById(id)?.textContent, 'total');
  return text ?? '';
}
```

函数以源代码文本的形式进入里面的页面。所以它只能看到自己的参数和里面的页面拥有的东西：没有 import，
也没有它周围的变量。参数以 JSON 传递。

放进去的方式取决于页面：

- **`html`** 会连同这些东西一起写出。CSS 和主题总是有效。脚本只在 `sandbox` 含有 `allow-scripts` 时运行，
  这时 HTML 自己的脚本也会运行。改变 `css`、`theme` 或 `scripts` 会重新加载 HTML
- **去掉了 sandbox（`sandbox={false}`）的与你的应用同源的页面**，会直接放进它的文档
- **其他页面**通过连接来请求，页面只接受它列出的东西：

```ts file=src/widget.ts
import { connectParent } from '@soroe/ui/frame';

connectParent({ origin: 'https://app.example', takes: ['css', 'theme'] });
```

什么都没列的页面什么也得不到，`link.run` 在那里会以 `unknown` 这个 `code` 失败。

需要记住的事：

- `takes: ['scripts']` 把页面交给 `origin` 中的来源：它们可以在那里做页面自己能做的任何事。
  只为专门由外面的页面驱动的页面列出它
- Content-Security-Policy 不允许 `unsafe-eval` 的页面会拒绝发给它的函数
- 字符串里的 TypeScript 不会在浏览器里被转成 JavaScript。请把函数写在应用里
- 不能把组件画进里面的页面

<!-- translated from: 7275c221af03 -->
