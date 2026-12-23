# 屏幕键盘（On-screen keyboard）

`Keyboard` 是显示在屏幕上的键盘，用于自助终端、PIN 码、没有键盘的触摸屏和游戏。

```tsx file=src/NameEntry.tsx live=300
import { Keyboard, TextField, latinKeys } from '@soroe/ui/react';

export default function NameEntry() {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <TextField id="name" aria-label="Name" />
      <Keyboard layout={latinKeys} for="name" />
    </div>
  );
}
```

- `for` 是它输入到的输入框的 id，输入框是 `<input>` 或 `<textarea>`
- `layout` 是按键的布局。自带四种布局，应用也可以写[自己的布局](#a-layout-of-your-own)
- 手机和平板还会弹出自己的键盘。对 `for` 指定的输入框，`Keyboard` 在屏幕上时不让设备键盘弹出（`inputmode="none"`）。
  加上 `deviceKeyboard` 则两者都会出现

## 输入方式 {#how-it-types}

- 输入的字符插入到光标处；有选中的内容时替换选中的内容
- 删除键删除选中的内容，或光标前的一个字符。按住不放会连续删除
- 焦点留在输入框里，所以光标一直可见，下一次按键也输入到同一处
- 应用收到的和手动输入时一样：每按一个键都会调用 `onInput`（React 中是 `onChange`）。`maxLength` 仍然有效，超出后按键不再输入
- 确定键在 `<textarea>` 中换行。在 `<input>` 中调用 `onEnter`；没有 `onEnter` 时提交输入框所在的表单

不传 `for` 时，它输入到有焦点的输入框，或最后有过焦点的输入框。不希望设备键盘弹出的输入框，请自己加上
`inputMode="none"`。

它不能输入到带 `contenteditable` 的元素，例如富文本编辑器。

## 自带的布局 {#the-keys-that-come-along}

| 布局          | 按键                                          |
| ------------- | --------------------------------------------- |
| `numberKeys`  | 数字，例如 PIN 码                             |
| `decimalKeys` | 数字和小数点，例如金额                        |
| `latinKeys`   | QWERTY 顺序的字母、大写字母、数字和符号的面板 |
| `kanaKeys`    | 按五十音图顺序排列的平假名                    |

`decimalKeys` 请用于文本输入框（`<input type="text" inputMode="decimal">`）。在 `<input type="number">` 中，`Keyboard` 只能输入整数，不能输入
小数点：浏览器不保留以小数点结尾的数字。

`latinKeys` 的 Shift 键只让下一个字母大写，之后回到小写字母。

### 平假名 {#hiragana}

```tsx file=src/Furigana.tsx
import { Keyboard, TextField, kanaKeys } from '@soroe/ui/react';

export default function Furigana() {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <TextField id="furigana" aria-label="Name in hiragana" lang="ja" />
      <Keyboard layout={kanaKeys} for="furigana" />
    </div>
  );
}
```

浊点等符号是单独的键，在假名之后按：先按 か，再按 ゛，得到 が。゜ 得到 ぱ，小 得到小写假名（っ、ゃ）。再按一次则去掉符号。

`Keyboard` 按原样输入平假名，不转换成汉字：转换需要词典，而词典比 Soroe UI 的其余部分重得多。需要汉字的输入框，请让设备
自己的键盘弹出。

## PIN 码 {#a-pin}

```tsx file=src/Pin.tsx
import { Keyboard, PasswordField, numberKeys } from '@soroe/ui/react';

export default function Pin() {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <PasswordField id="pin" aria-label="PIN" maxLength={4} autoComplete="off" />
      <Keyboard layout={numberKeys} for="pin" shuffle />
    </div>
  );
}
```

加上 `shuffle` 后，每次键盘出现时数字的位置都不同，别人就难以从手指的位置或留下的痕迹读出 PIN 码。顺序在浏览器中决定；
服务器写出的页面上，按键会稍晚一点出现。

每个键仍然会报出自己的数字，所以屏幕阅读器可以按屏幕上的顺序找到它们，但比通常顺序的键盘更费时间。在用户可以选择的
场合，请同时提供不带 `shuffle` 的键盘。

## 自己的布局 {#a-layout-of-your-own}

布局是数据：若干面板，每个面板是若干行，每行是若干按键。按键是一个字符，或一个对象。

```tsx file=src/HexKeys.tsx
import { Keyboard, TextField, type KeyboardLayout } from '@soroe/ui/react';

const hexKeys: KeyboardLayout = {
  planes: {
    hex: [
      ['7', '8', '9', 'A'],
      ['4', '5', '6', 'B'],
      ['1', '2', '3', 'C'],
      ['0', 'F', 'E', 'D'],
      [
        { act: 'backspace', span: 2 },
        { act: 'enter', label: 'OK', span: 2 },
      ],
    ],
  },
};

export default function HexKeys() {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <TextField id="color" aria-label="Color code" maxLength={6} />
      <Keyboard layout={hexKeys} for="color" />
    </div>
  );
}
```

按键可以有的内容如下。

| 项目      | 作用                                                                   |
| --------- | ---------------------------------------------------------------------- |
| `type`    | 它输入的文字。`'a'` 是 `{ type: 'a' }` 的简写                          |
| `act`     | `'backspace'` 删除，`'enter'` 结束输入                                 |
| `change`  | 改变光标前的字符：`{ か: 'が', が: 'か' }`                             |
| `to`      | 显示另一个面板。加上 `once` 时，输入一个字符后回到之前的面板           |
| `shift`   | 与 `to` 一起使用：按大写键的样子绘制和命名                             |
| `pressed` | 用于处于开启状态的键                                                   |
| `label`   | 键上显示的内容，在它与输入的文字不同时填写                             |
| `name`    | 屏幕阅读器读出的名称，在标签是符号或图标时填写。名称中要包含标签的文字 |
| `span`    | 占几列宽。可以写 `1.5`                                                 |
| `tone`    | `'strong'` 用于执行操作的键，`'accent'` 用于结束输入的键               |

`''` 或只有 `span` 的对象会留出空位。列数比最宽的行少的行居中显示。布局上的 `lang` 说明按键是哪种语言。

## 不用输入框 {#without-a-field}

每按一个键都会调用 `onKey`，没有输入框时也一样：游戏的按钮，或由应用自己处理的键盘。

```tsx file=src/Moves.tsx
import { Keyboard, type KeyboardLayout } from '@soroe/ui/react';
import { useState } from 'react';

const moveKeys: KeyboardLayout = {
  planes: {
    moves: [
      ['', { type: 'up', label: '↑', name: 'Up' }, ''],
      [
        { type: 'left', label: '←', name: 'Left' },
        { type: 'down', label: '↓', name: 'Down' },
        { type: 'right', label: '→', name: 'Right' },
      ],
    ],
  },
};

export default function Moves() {
  const [last, setLast] = useState('');
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <p aria-live="polite">{last}</p>
      <Keyboard layout={moveKeys} label="Moves" onKey={(key) => setLast(key.type ?? '')} />
    </div>
  );
}
```

## 使用实体键盘 {#with-a-real-keyboard}

按 Tab 时，整个键盘只占一个停留位置；方向键在按键之间移动，和游戏手柄或遥控器一样。Enter 或空格按下该键。在任何语言中，
按键都从左到右排列。

<!-- props: Keyboard -->

## 其他形式 {#other-shapes}

- 带增减按钮的数字：[`NumberField`](./text-fields.md)
- 在文字中显示的快捷键：[`Kbd`](./data.md)

<!-- translated from: ea3303dfb3f3 -->
