# 骰子

`Dice` 把骰子掷到托盘上。骰子滚动后停下，掷出的点数朝上，并显示总和。适用于游戏、决定先后顺序和桌上角色扮演游戏。

```tsx file=src/TwoDice.tsx live=330
import { Dice } from '@soroe/ui/react';

export default function TwoDice() {
  return <Dice dice="2d6" onRoll={({ total }) => console.log(total)} />;
}
```

- 按下按钮即可掷骰子。按托盘也可以；用鼠标或手指轻扫，骰子会朝那个方向滚动
- 骰子停下后调用 `onRoll`，传入每个骰子的点数和总和
- 骰子滚动时再次按下不起作用
- 如果用户在设备上设置了减少动态效果，骰子不滚动，直接显示结果
- 屏幕阅读器可以使用按钮，骰子停下后会读出算式和总和
- `accent` 是骰子和按钮的颜色

## 骰子的种类 {#which-dice}

`dice` 采用玩家常用的写法：个数、`d`、面数。

| `dice`       | 掷什么                         |
| ------------ | ------------------------------ |
| `d20`        | 1 个 20 面骰                   |
| `2d6 + 3`    | 2 个 6 面骰，再加 3            |
| `1d8 + 2d4`  | 同时掷不同种类的骰子           |
| `d100`、`d%` | 2 个 10 面骰，分别是十位和个位 |

面数有 4、6、8、10、12、20 和 100，一次最多 20 个。`00` 和 `0` 表示 100。4 面骰以上方顶点处的数字为准。

无法读取 `dice` 时，托盘的位置会显示一句说明。如果让用户自己输入，请先用 `parseDice(text)` 检查：对于无法读取的文字，它返回 `undefined`。

## 不显示托盘 {#without-the-tray}

`rollDice` 只返回数字。它在服务器上也能运行，遇到无法读取的文字会抛出错误。

```ts nocheck
import { rollDice } from '@soroe/ui/react';

const { dice, modifier, total } = rollDice('2d6 + 3');
// dice: [{ sides: 6, value: 4 }, { sides: 6, value: 1 }], modifier: 3, total: 8
```

每一面出现的概率相同：数字来自 `crypto.getRandomValues`，而不是 `Math.random`。点数在骰子滚动之前就已确定，掷的方式不会改变结果。

## 让所有人看到相同的骰子 {#the-same-dice-for-everyone}

在浏览器中掷出的结果，玩家可以修改。如果这会造成问题，或者需要多人看到相同的骰子，请在服务器上调用 `rollDice`，并把结果传给 `roll`。这时没有按钮，由应用决定何时掷。

```tsx file=src/SharedDice.tsx live=370
import { Button, Dice, rollDice, type DiceRoll } from '@soroe/ui/react';
import { useState } from 'react';

// In your app: a request to your server, which calls rollDice
const askServer = async (): Promise<DiceRoll> => rollDice('1d20 + 2');

export default function SharedDice() {
  const [roll, setRoll] = useState<DiceRoll | null>(null);
  return (
    <div>
      <Dice dice="1d20 + 2" roll={roll} />
      <Button onClick={async () => setRoll(await askServer())}>Roll for everyone</Button>
    </div>
  );
}
```

- `null` 表示还没有掷过
- 传入新的对象就是新掷一次，即使数字与之前相同。因此请把结果保存在 state 中，不要直接写在 JSX 里：那样每次渲染都会产生新的对象
- 一开始就传入的结果会直接放在托盘上，不会滚动

## 不支持的功能 {#what-it-does-not-do}

没有声音，不能保留部分骰子或只重掷其中一个，也不包含各种游戏的特殊规则，例如取两个骰子中较大的一个。`onRoll` 会给出每个点数，应用可以自行计算。

<!-- props: Dice -->

<!-- translated from: 5c6f15bb98a4 -->
