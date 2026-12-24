# 链接预览

把链接粘贴到聊天、帖子或维基中，就会出现带有标题和图片的卡片。这些组件覆盖两端：您的页面向其他网站提供的信息，以及您自己应用中的卡片。

- `LinkCard` 展示别人粘贴到您应用中的链接
- `ShareTags` 把页面的信息写入 `<head>`
- `ShareImage` 是现成的分享图片设计

```tsx file=src/Note.tsx live=130
import { LinkCard } from '@soroe/ui/react';

export default function Note() {
  return (
    <LinkCard
      href="https://www.example.com/beans"
      title="Coffee beans, roasted this morning"
      description="Two kinds from small farms, sent on the day they are roasted."
      siteName="Example Shop"
    />
  );
}
```

## 页面提供的信息 {#what-your-page-says}

把页面的标题和完整地址交给 `ShareTags`。标签必须位于**服务器发送**的 HTML 的 `<head>` 中：读取它的网站不运行 JavaScript，所以应用在浏览器中添加的标签不会被看到。在 React 19 中，组件可以放在页面的任何位置，React 会把标签移到 `<head>`。

```tsx file=src/ProductPage.tsx
import { ShareTags } from '@soroe/ui/react';

export function ProductPage() {
  return (
    <main>
      <ShareTags
        title="Coffee beans, roasted this morning"
        description="Two kinds from small farms, sent on the day they are roasted."
        url="https://www.example.com/beans"
        image={{ src: '/beans.png', alt: 'A bag of coffee beans', width: 1200, height: 630 }}
        siteName="Example Shop"
        locale="en-US"
      />
      <h1>Coffee beans</h1>
    </main>
  );
}
```

- 页面仍然需要自己的 `<title>` 和 `<meta name="description">`，搜索引擎读取的是它们
- `image.src` 或 `embed` 中的路径会用页面的地址补全。任何网站都无法读取的地址（例如没有 `https://` 的 `url`）会抛出错误，因为缺少卡片很容易被忽略
- 在 Next.js 中请使用它自己的 `metadata`，它会写出相同的标签
- 对于不由组件绘制的页面，`shareTags(info)` 以数据形式返回这些元素，`shareTagsHtml(info)` 以文本形式返回

显示的内容取决于链接粘贴在哪里：

| 位置                            | 显示的内容                                               |
| ------------------------------- | -------------------------------------------------------- |
| X、Facebook、Slack、Discord 等  | 由这些标签生成的卡片                                     |
| Confluence Cloud                | 智能链接，取自页面公开的信息。需要登录的页面仍显示为 URL |
| GitHub 的 Issue、拉取请求、评论 | 普通链接，不会为其他网站显示卡片                         |

对于 GitHub，`shareMarkdown` 把卡片写成 Markdown，图片和标题都链接到页面。可以把它放在 `CopyButton` 中：

```tsx file=src/ShareButton.tsx live
import { CopyButton, shareMarkdown } from '@soroe/ui/react';

const page = {
  title: 'Coffee beans, roasted this morning',
  url: 'https://www.example.com/beans',
  image: { src: '/beans.png', alt: 'A bag of coffee beans' },
};

export default function ShareButton() {
  return <CopyButton text={shareMarkdown(page)} label="Copy as Markdown" />;
}
```

任何拿到链接的人都能看到卡片，链接被转发到的地方也一样。只有登录用户才能阅读的内容，不要写进标题、说明和图片。

<!-- props: ShareTags -->

## 图片 {#the-picture}

`ShareImage` 绘制 1200 × 630 像素的图片，这个大小适合多数网站。文字会自行选择大小，过长的部分会被截断。网站需要 PNG 或 JPEG，因此要由程序生成图片文件。在 Next.js 中，只需在页面旁边放一个文件：

```tsx nocheck
// app/beans/opengraph-image.tsx
import { ShareImage } from '@soroe/ui/react';
import { ImageResponse } from 'next/og';

export const alt = 'Coffee beans, roasted this morning';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    <ShareImage title="Coffee beans, roasted this morning" siteName="Example Shop" />,
    size,
  );
}
```

- 使用这种文件时，不要给 `ShareTags` 传 `image`：图片的标签由 Next.js 写出
- 在其他环境中，[satori](https://github.com/vercel/satori) 把组件变成 SVG，再由 resvg 等程序生成 PNG。请把想用的字体传给 satori 的 `fonts`：它自身不带字体，中文、日文等字符需要包含它们的字体
- 也可以用浏览器截图：在 1200 × 630 的窗口中打开只显示 `ShareImage` 的页面，例如在构建时使用 Playwright
- `picture` 在右侧放置照片或页面的画面。`logo`、`accent` 和 `theme` 让图片符合您的风格
- 各网站会保留已加载的图片。更换图片时请使用新的地址，例如 `/beans.2.png`

<!-- props: ShareImage -->

## 应用中的卡片 {#the-card-in-your-app}

`LinkCard` 只绘制收到的内容，不发出查询。由应用在服务器上请求页面，因为浏览器通常不能读取其他网站的页面。等待期间，`loading` 会保留位置，此时地址已经可以打开。

```tsx file=src/Attached.tsx live=320
import { CloseIcon } from '@soroe/icons/react';
import { IconButton, LinkCard, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Attached() {
  const [isAttached, setIsAttached] = useState(true);
  return (
    <Stack>
      <LinkCard href="https://www.example.com/beans" loading />
      {isAttached && (
        <LinkCard
          href="https://www.example.com/roastery"
          title="How we roast"
          description="A morning in the roastery, from the first bag to the last."
          siteName="Example Shop"
          target="_blank"
          rel="nofollow ugc"
          actions={
            <IconButton
              icon={<CloseIcon />}
              label="Remove the preview"
              onClick={() => setIsAttached(false)}
            />
          }
        />
      )}
    </Stack>
  );
}
```

- 页面可以随意自称，所以卡片上始终显示地址的主机名
- 只有网页地址和您自己网站的路径可以打开。含有脚本的地址不会成为链接
- 图片来自对方网站。对方能看到读者的 IP 地址，但不知道读者在哪个页面。如果也不想透露 IP 地址，请通过您自己的服务器加载图片
- 地址由用户提供。服务器请求之前，请拒绝指向内部网络的地址，重定向之后也要检查，并限制时间和大小
- 放在消息下方时，可以与 [`ChatText`](./messaging.md) 一起使用，它会找出文字中的链接

<!-- props: LinkCard -->

<!-- translated from: 63c7f4ee60db -->
