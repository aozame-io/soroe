# 按钮（Buttons）

```tsx file=src/Buttons.tsx live
import { SettingsIcon } from '@soroe/icons/react';
import { Button, IconButton, Stack } from '@soroe/ui/react';

export default function Buttons() {
  return (
    <Stack row>
      <Button tone="primary">Save</Button>
      <Button>Cancel</Button>
      <Button tone="danger">Delete…</Button>
      <Button disabled>Publish</Button>
      <Button busy>Sending</Button>
      <IconButton icon={<SettingsIcon />} label="Settings" />
    </Stack>
  );
}
```

- `primary` 用于一个界面中最重要的那件事。如果有两个，就都不突出了
- `danger` 用于无法撤销的操作。执行之前请用 [`ConfirmDialog`](./overlays.md#ask-before-you-delete) 确认
- 写明会发生什么：“删除报告”，而不是“确定”。如果会先打开对话框，请以 `…` 结尾
- 禁用的按钮不会说明原因。往往更好的做法是保持可用，在按下后说明缺少什么
- `busy` 用于按下之后的等待。按钮保留焦点，再次按下不会有任何作用

除非写了 `type="submit"`，`Button` 不会发送表单。

<!-- props: Button IconButton -->

## 看起来像按钮的链接 {#a-link-that-looks-like-a-button}

`ButtonLink` 会前往另一个地址。其他链接请使用 [`Link`](./navigation.md#links)。

```tsx file=src/GetStarted.tsx live
import { ButtonLink } from '@soroe/ui/react';

export default function GetStarted() {
  return (
    <ButtonLink href="https://aozame-io.github.io/soroe/ui/install" target="_blank" tone="primary">
      Get started
    </ButtonLink>
  );
}
```

<!-- props: ButtonLink -->

## 开和关 {#on-and-off}

`ToggleButton` 会保持按下状态。两种状态下标签相同，屏幕阅读器会读作“粗体，已按下”。

```tsx file=src/Format.tsx live
import { Stack, ToggleButton } from '@soroe/ui/react';
import { useState } from 'react';

export default function Format() {
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  return (
    <Stack row gap="s">
      <ToggleButton pressed={bold} onChange={setBold}>
        Bold
      </ToggleButton>
      <ToggleButton pressed={italic} onChange={setItalic}>
        Italic
      </ToggleButton>
    </Stack>
  );
}
```

设置项请使用 [`Switch`](./choosing.md#on-or-off)。从几项中选一项请使用 [`SegmentedControl`](./choosing.md#one-of-a-few)。

<!-- props: ToggleButton -->

## 复制 {#copy}

`CopyButton` 把文本或图片放进剪贴板，并告知已完成。浏览器只在 `https` 和 `localhost` 上允许这样做。其他网站用 `<iframe>` 嵌入你的页面时，该 `<iframe>` 需要 `allow="clipboard-write"`。

```tsx file=src/CopyLink.tsx live
import { Code, CopyButton, Stack } from '@soroe/ui/react';

export default function CopyLink() {
  return (
    <Stack row>
      <Code>https://example.com/r/8f2k</Code>
      <CopyButton text="https://example.com/r/8f2k" />
    </Stack>
  );
}
```

图片用 `image` 传入：文件、页面可以读取的地址，或在按下按钮时生成文件的函数。图片会以所有浏览器都接受的 PNG 格式复制，长边不超过 4096 像素。本来就是 PNG 的文件会原样复制。

```tsx file=src/CopyChart.tsx
import { CopyButton } from '@soroe/ui/react';

export default function CopyChart() {
  const draw = async () => {
    const answer = await fetch('/charts/sales.png');
    return answer.blob();
  };
  return <CopyButton label="Copy the chart" image={draw} />;
}
```

没能复制时，原因和接下来该做什么会作为警告显示在按钮旁边。`errors` 可以替换各个原因的文字。`onError` 会收到浏览器返回的错误，以及下面三个词之一：

- `denied`：浏览器或放置 `<iframe>` 的页面不允许
- `unsupported`：页面不是 `https`，或浏览器无法复制图片
- `failed`：其他情况，例如图片没能加载

<!-- props: CopyButton -->

`useCopy` 是不绘制任何内容的同一功能，用于一行中的按钮或菜单项。`copy` 接受文本或 `{ text, image }`。请在按下按钮时调用它，并自己告知已完成：`state` 会有 3 秒是 `copied`。

```tsx file=src/CopyRow.tsx live
import { CopyIcon } from '@soroe/icons/react';
import { IconButton, useCopy } from '@soroe/ui/react';

export default function CopyRow() {
  const { state, error, copy } = useCopy();
  return (
    <p>
      ORDER-1024{' '}
      <IconButton icon={<CopyIcon />} label="Copy the number" onClick={() => copy('ORDER-1024')} />
      <span role="status">{state === 'copied' ? 'Copied' : ''}</span>
      <span role="alert">{error === undefined ? '' : 'Select the number and copy it.'}</span>
    </p>
  );
}
```

## 成组的按钮 {#buttons-that-belong-together}

`ButtonGroup` 把后退和前进这类为同一件事服务的按钮连成一个形状。在 `label` 中写明它们的共同用途。要从几项中选一项，请用
[`SegmentedControl`](./choosing.md#one-of-a-few)。

```tsx file=src/History.tsx live
import { Button, ButtonGroup } from '@soroe/ui/react';

export default function History() {
  return (
    <ButtonGroup label="History">
      <Button>Undo</Button>
      <Button>Redo</Button>
    </ButtonGroup>
  );
}
```

<!-- props: ButtonGroup -->

<!-- translated from: 5c6ab76fa551 -->
