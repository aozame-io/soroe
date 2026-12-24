# 表情符号选择器

`EmojiPicker` 列出所有可选的表情符号：按名称搜索、Unicode 的分组、最近使用的表情符号，以及肤色。`EmojiButton` 是一个按钮，按下后在旁边打开选择器，可以放在聊天输入框或编辑器的工具栏里，也可以放在消息下方用来添加回应。

```tsx file=src/Reaction.tsx live=460
import { EmojiPicker } from '@soroe/ui/react';
import { useState } from 'react';

export default function Reaction() {
  const [chosen, setChosen] = useState('');
  return (
    <>
      <p>Chosen: {chosen === '' ? 'nothing yet' : chosen}</p>
      <EmojiPicker onSelect={(emoji, { name }) => setChosen(`${emoji} ${name}`)} />
    </>
  );
}
```

`onSelect` 会收到要输入的表情符号，同时收到它在选择器语言中的名称，以及不带肤色的表情符号（`plain`）。统计回应时按 `plain` 计数。

选择器的宽度随所在位置变化，一行最多九个表情符号。高度用 `style` 或 `className` 设置。

<!-- props: EmojiPicker -->

## 由设备绘制 {#what-the-device-draws}

表情符号是文字，由设备绘制：Soroe UI 不附带图片，也不附带字体。2021 年的手机没有 2025 年表情符号的图形，会显示成空方框。因此选择器在打开时会在设备上逐年试一个表情符号，把设备画不出来的年份和旗帜去掉。无法判断时，则全部显示。

## 加载的内容 {#what-is-loaded}

名称和搜索词每种语言压缩后约 30 KB。它们不在组件里：选择器第一次显示时才加载，不绘制选择器的应用永远不会加载。加载完成之前，选择器会显示正在加载；加载失败时会说明，并提供重试按钮。

## 搜索 {#search}

名称和搜索词有英语、日语和中文三种，依次按选择器的 `locale`、[`UiProvider`](../languages.md)、页面的语言决定。其他语言使用英语。在日语和中文下，用英语单词也能找到表情符号。

- 不区分大小写、全角与半角、平假名与片假名
- 名称完全相同的表情符号排在最前，其次是名称以该词开头的，再次是带有该搜索词的
- 有多个词时，每个词都要匹配
- 粘贴到输入框里的表情符号能找到它自己

## 肤色 {#skin-tones}

按下搜索框旁边的手，会打开六种肤色。选中的肤色会用于所有可以带肤色的表情符号，`onSelect` 收到的也是该肤色的表情符号。用 `tone` 和 `onToneChange` 保存用户的选择，或者用 `defaultTone` 指定初始肤色。

## 最近使用 {#recently-used}

选择器自己不保存任何内容。每次选择后，`onRecentChange` 会给出列表；把它保存在应用平时保存这类数据的地方，再通过 `recent` 传回（或者下次用 `defaultRecent`）。

```tsx file=src/Remembered.tsx
import { EmojiPicker } from '@soroe/ui/react';
import { useState } from 'react';

const KEY = 'recent-emoji';

export default function Remembered({ onSelect }: { onSelect: (emoji: string) => void }) {
  const [recent, setRecent] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem(KEY) ?? '[]'),
  );
  return (
    <EmojiPicker
      recent={recent}
      onRecentChange={(next) => {
        setRecent(next);
        localStorage.setItem(KEY, JSON.stringify(next));
      }}
      onSelect={onSelect}
    />
  );
}
```

新的表情符号排在最前，超过 16 个时去掉最旧的。已经在列表里的表情符号位置不变，这样指针下方的内容不会移动。

## 键盘 {#keyboard}

- 在搜索框中，下箭头键移到表情符号，Enter 选择找到的第一个。用来确认日语或中文输入法转换的 Enter 不会选择
- 在表情符号中，箭头键像在网格里一样移动，Home 和 End 移到行的两端，第一行的上箭头键回到搜索框
- Tab 键只停在一个表情符号上，即上次离开的那个

每个表情符号都是带名称的按钮，每个分组都有标题。搜索时会读出找到的数量。

## 打开选择器的按钮 {#button}

`EmojiButton` 在按下时把选择器绘制在弹出层里，焦点位于搜索框。选择后关闭，按 Escape 或点击别处也会关闭。加上 `keepOpen` 后，选择之后仍保持打开，可以连续选择。`label` 是按钮的名称，要写明它的用途。

要把表情符号放进文本，使用 `insertAtCaret`：它把表情符号输入到输入框中光标原来的位置。输入框会把它当作键入，因此 `onChange` 会被调用，也可以撤销。它适用于 `<input>`、`<textarea>` 和带 `contenteditable` 的元素。

```tsx file=src/Comment.tsx live=140
import { EmojiButton, insertAtCaret, Stack, TextArea } from '@soroe/ui/react';
import { useRef } from 'react';

export default function Comment() {
  const ref = useRef<HTMLTextAreaElement>(null);
  return (
    <Stack row gap="s">
      <TextArea ref={ref} aria-label="Comment" defaultValue="Thank you" />
      <EmojiButton
        onSelect={(emoji) => {
          if (ref.current !== null) insertAtCaret(ref.current, emoji);
        }}
      />
    </Stack>
  );
}
```

在[聊天](./chat.md)中，把按钮放进 `ChatInput` 的 `tools`。用于回应时，把它放进 `ChatMessage` 的 `actions`，与应用自己的计数按钮并排，并按 `plain` 计数。

```tsx file=src/AddReaction.tsx
import { EmojiButton } from '@soroe/ui/react';

export function AddReaction({ onReact }: { onReact: (emoji: string) => void }) {
  return (
    <EmojiButton label="Add a reaction" size="s" onSelect={(_, { plain }) => onReact(plain)} />
  );
}
```

<!-- props: EmojiButton -->

## 数据来源 {#data}

表情符号的列表、顺序和分组来自 Unicode 的 `emoji-test.txt`（Emoji 17.0）。名称和搜索词是 CLDR 49 的注释。两者均由 Unicode Consortium 以 Unicode License v3 发布，许可证文本随包附带（`emoji/LICENSE-UNICODE.txt`）。只在两个人的肤色组合上不同的表情符号没有收录。

尚未提供的有：这三种语言以外的名称、繁体中文名称（`zh-Hant` 的区域设置会得到简体名称），以及应用自己的表情符号。

<!-- translated from: c15b88581fe4 -->
