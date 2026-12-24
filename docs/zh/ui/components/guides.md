# 屏幕上的引导

`Guide` 在实际的屏幕上带领用户完成一项操作：卡片依次指向各个位置，并且可以等到用户按下或填写之后再继续。`GuideTips` 逐个说明输入框和按钮。

两者都用 CSS 选择器查找要说明的位置，因此不必改动被说明的屏幕。

```tsx file=src/FirstExpense.tsx live=320
import {
  Button,
  Dialog,
  DialogActions,
  FormField,
  Guide,
  Stack,
  TextField,
  type GuideStep,
} from '@soroe/ui/react';
import { useState } from 'react';

const STEPS: GuideStep[] = [
  { title: 'Your first expense', text: 'It takes a minute. You do it yourself.' },
  { target: '#new-expense', title: 'Start here', text: 'Press this button.', action: 'press' },
  { target: '#amount', title: 'How much was it?', text: 'With tax.', action: 'fill' },
  { target: '#send', title: 'Send it', text: 'Your manager gets it.', action: 'press' },
];

export default function FirstExpense() {
  const [open, setOpen] = useState(false);
  return (
    <Stack row>
      <Button id="new-expense" opens="expense">
        New expense
      </Button>
      <Button onClick={() => setOpen(true)}>Show me how</Button>
      <Dialog id="expense" title="New expense">
        <form method="dialog">
          <FormField id="amount" label="Amount">
            {(control) => <TextField {...control} inputMode="numeric" />}
          </FormField>
          <DialogActions>
            <Button id="send" type="submit" tone="primary">
              Send
            </Button>
          </DialogActions>
        </form>
      </Dialog>
      <Guide steps={STEPS} open={open} onEnd={() => setOpen(false)} />
    </Stack>
  );
}
```

- 不会困住用户。引导打开时，整个页面照常可用，变暗的部分也一样。按 Escape 或关闭按钮即可结束，焦点会回到原来的位置
- 卡片显示在所说明位置的旁边，只要有空间就不会遮住它。用 `side` 指定希望显示在哪一侧
- 每一步开始时，焦点移到卡片上，屏幕阅读器会读出内容。按 Tab 前往所说明的位置，按 Shift+Tab 返回卡片。说明已打开菜单中的项目时，焦点留在该项目上
- 引导不能弥补难用的屏幕。如果每个人都需要引导，请改进屏幕本身

<!-- props: Guide -->

## 如何进入下一步 {#what-takes-the-person-on}

每一步用 `action` 指定：

- 省略：用户阅读后按“下一步”
- `press`：用户自己按下该位置后继续，不显示“下一步”
- `fill`：用户填写。按“下一步”时，会提示还缺什么，或浏览器发现的错误。`target` 可以是输入框本身，也可以是包含几个输入框的元素

没有 `target` 的步骤显示在窗口中央，用于开头的欢迎或结尾的一句话。

所说明的位置可以稍后才出现，例如在上一步打开的对话框里。引导会等待它出现。2 秒后仍未出现时，卡片会提示屏幕上没有找到，用户可以继续。

## 跨越多个页面 {#over-several-pages}

如果应用切换页面时不重新加载，把 `Guide` 放在所有页面的外层，它就会继续。如果浏览器每次都重新加载页面，请由应用自己保存当前步骤：

```tsx file=src/PageGuide.tsx
import { Guide, type GuideStep } from '@soroe/ui/react';
import { useEffect, useState } from 'react';

const KEY = 'guide-step';

export default function PageGuide({ steps }: { steps: GuideStep[] }) {
  const [step, setStep] = useState<number>();
  useEffect(() => {
    const kept = sessionStorage.getItem(KEY);
    if (kept !== null) setStep(Number(kept));
  }, []);
  const keep = (next: number) => {
    sessionStorage.setItem(KEY, String(next));
    setStep(next);
  };
  const end = () => {
    sessionStorage.removeItem(KEY);
    setStep(undefined);
  };
  return (
    <>
      <button type="button" onClick={() => keep(0)}>
        Show me how
      </button>
      <Guide steps={steps} open={step !== undefined} step={step} onStep={keep} onEnd={end} />
    </>
  );
}
```

按下链接时，会在离开页面之前通知 `onStep`。

## 把引导放在代码之外 {#keep-guides-out-of-the-code}

只含选择器和纯文本的步骤就是 JSON。因此可以从文件或服务器读取，不写代码的人也能修改：

```json
[
  {
    "target": "#new-expense",
    "title": "Start here",
    "text": "Press this button.",
    "action": "press"
  },
  { "title": "That was all" }
]
```

屏幕改变后，引导就会过时。以下三点会有帮助：

- 指向专为引导添加的 `id` 或 `data-` 属性，而不是类名或在页面中的位置
- 把 `onMissing` 的内容发送到日志：它会收到找不到位置的步骤
- `onEnd` 会告知用户是走完了全部步骤（`done`）还是中途关闭（`closed`），以及当时在哪一步

无效的选择器只会被当作找不到，不会让页面崩溃。

## 说明单个输入框 {#explain-single-fields}

`GuideTips` 在指针或焦点停留时显示简短的说明。每个页面放一个就够了：

```tsx file=src/CostCenter.tsx live=140
import { FormField, GuideTips, TextField } from '@soroe/ui/react';

const TIPS = [{ target: '#cost-center', text: 'Four digits. It is on the back of your badge.' }];

export default function CostCenter() {
  return (
    <>
      <FormField id="cost-center" label="Cost center">
        {(control) => <TextField {...control} inputMode="numeric" />}
      </FormField>
      <GuideTips tips={TIPS} />
    </>
  );
}
```

- 屏幕阅读器会把说明和输入框的名称一起读出。按 Escape 即可关闭
- 在触摸屏上，输入框的说明在开始填写时显示。按钮的说明可能不会显示，因此不要把所有人都必须知道的内容写在那里
- `Guide` 打开时不显示这些说明
- 如果输入框由你自己编写，始终可见的 [`FormField`](../forms.md) 的 `hint` 更合适

<!-- props: GuideTips -->

<!-- translated from: 4da8a4af2748 -->
