# 计算器 {#calculator}

`Calculator` 是一个和桌上的计算器用法相同的计算器：四则运算、百分比和正负号。它用来顺手算出一个数，例如含税的价格，放在要填这个数的输入框旁边。

```tsx file=src/Sums.tsx live=380
import { Calculator } from '@soroe/ui/react';

export default function Sums() {
  return <Calculator onResult={(value, text) => console.log(value, text)} />;
}
```

- 每一步在按下一个键时计算，从左到右。`2 + 3 × 4 =` 是 20，和桌上的计算器一样，而不是按算式算出的 14
- 再按一次 `=` 会重复上一步：`2 + 3 = =` 是 8
- 加号或减号之后的 `%` 是左边那个数的百分之几：`200 + 10 % =` 是 220。在其他位置则是百分之一
- 除以 0，或者小数点前超过 12 位时，数字的位置显示一条消息，之后只有 `C` 可以继续
- 每次按 `=` 时调用 `onResult`，得到结果的数值和文本。文本包含显示的全部位数，无论哪种语言，小数点都是 `.`

## 小数是精确的 {#tenths-are-exact}

计算机用二分之一、四分之一、八分之一来保存小数，所以在 JavaScript 里 `0.1 + 0.2` 是 `0.30000000000000004`。计算器像人一样按十进制的位来算，得到 `0.3`。加、减、乘不会丢失任何位。

除法保留的位数比显示的多：保留 30 位，显示其中 12 位，最后一位四舍五入。所以 `1 ÷ 3 × 3 =` 是 1，而不是 `0.999999999999`。

不会把文本当作算式来执行。没有 `eval`，也没有可以输入算式的地方：每个键改变一次状态，计算在位数不限的整数上进行。

## 键盘 {#the-keyboard}

焦点在计算器里（在显示区或某个键上）时，键盘才起作用。用鼠标或手指按键后，焦点留在显示区，可以接着用键盘输入。按住删除一位的键会连续删除。

| 键                        | 作用                                                            |
| ------------------------- | --------------------------------------------------------------- |
| `0` 到 `9`、`.` 或 `,`    | 输入数字                                                        |
| `+` `-` `*`（或 `x`）`/`  | 四则运算                                                        |
| `Enter` 或 `=`            | 得出结果                                                        |
| `%`                       | 百分比                                                          |
| `F9`                      | 改变正负号                                                      |
| `Backspace`               | 删除最后一位                                                    |
| `Escape`、`Delete` 或 `c` | 清除。没有可清除的内容时，`Escape` 会关闭外层的东西，例如弹出框 |

对屏幕阅读器来说，显示区是一个不能输入的输入框，带着它的数字。结果和消息出现时会被朗读。带符号的键有各自的名称，例如“除”“正负号”“删除最后一位”。

## 放在输入框旁边 {#beside-a-field}

传入 `onUse` 后，计算器会多一个把数交给应用的按钮。下面的例子里，计算器打开时带着输入框里的价格，并把结果放回输入框：

```tsx file=src/Price.tsx live=120
import { Calculator, FormField, NumberField, Popover, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Price() {
  const [price, setPrice] = useState('1200');
  return (
    <FormField label="Price">
      {(control) => (
        <Stack row gap="s">
          <NumberField
            {...control}
            value={price}
            onInput={(e) => setPrice(e.currentTarget.value)}
          />
          <Popover label="Calculator" title="Calculator">
            <Calculator
              key={price}
              defaultValue={price}
              onUse={(_value, text) => {
                setPrice(text);
                document.querySelector<HTMLElement>(':popover-open')?.hidePopover();
              }}
            />
          </Popover>
        </Stack>
      )}
    </FormField>
  );
}
```

- `defaultValue` 只读取一次。因为加了 `key`，输入框变化时计算器会带着新的价格重新开始
- 还在等 `=` 的计算会在交出数之前先算完。显示区里是消息时，按钮不能按
- 金额请用文本而不是数值：文本 `0.1` 正好是十分之一

## 语言 {#a-language}

显示区按应用的语言来写数字：小数点、分组、负号和数字的写法。小数点键上也是同一个符号。要用另一种语言，传入 `locale`。

```tsx file=src/German.tsx
import { Calculator } from '@soroe/ui/react';

export default function German() {
  return <Calculator locale="de-DE" defaultValue="1234567.5" />;
}
```

这里显示 `1.234.567,5`。`onResult` 和 `onUse` 得到的仍然是 `"1234567.5"`。

## 它不做的事 {#what-it-does-not-do}

没有括号和运算优先级，没有存储键，没有开方和乘方，没有计算历史，也不能粘贴数字。一个数最多 12 位。

<!-- props: Calculator -->

<!-- translated from: 371e80f8f293 -->
