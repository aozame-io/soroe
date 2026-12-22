# HTML 与 Web Components

不使用 UI 库时，请使用 `renderer: 'vanilla'`（没有找到任何库时的默认值）。故事的 `render` 可以返回：

- HTML 字符串
- DOM 节点
- 自行挂载到画布元素的函数 `(element) => cleanup`

`component` 可以是函数 `(args) => string | Node`，也可以是自定义元素的标签名。后一种情况下会为你创建该元素，字符串、数值和布尔值的 args 成为属性，`onSomething` 形式的回调则监听
`something` 事件。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'vanilla' });
```

```ts file=src/components/Alert.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';

type Args = { message: string; kind: 'info' | 'error' };

const meta: Meta<Args> = {
  title: 'HTML/Alert',
  args: { message: 'Saved.', kind: 'info' },
  argTypes: { kind: { options: ['info', 'error'] } },
  render: ({ message, kind }) =>
    `<div role="${kind === 'error' ? 'alert' : 'status'}" class="alert alert-${kind}">${message}</div>`,
};

export default meta;
type Story = StoryObj<Args>;

export const Info: Story = {};
export const Failure: Story = { args: { kind: 'error', message: 'Could not save.' } };

export const AsDomNode: Story = {
  render: ({ message }) => {
    const p = document.createElement('p');
    p.textContent = message;
    return p;
  },
};
```

HTML 字符串会原样插入，因此在把来自用户的值放入字符串之前，请先进行转义。

<!-- translated from: c31ee3d71ad2 -->
