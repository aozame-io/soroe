# Lit

使用 `renderer: 'lit'` 时，故事的 `render` 返回 Lit 的 `html` 模板。也可以把 `component` 设为自定义元素的标签名：args 会成为元素的属性，名称形如 `onSomething` 的回调 args 监听
`something` 事件。只会写入发生变化的 args，因此更改控件后，元素自身保持的状态不会丢失。

与 Storybook 一样，模板会绘制在 `<div id="root-inner">` 中。`render` 也可以返回 HTML 字符串或 DOM 节点，这两种会直接放入故事的根元素，外面不再包一层元素。没有 `render` 的故事的元素也是如此。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'lit' });
```

```json file=package.json
{
  "name": "lit-catalog",
  "private": true,
  "type": "module",
  "devDependencies": { "lit": "*", "@soroe/soroe": "*" }
}
```

```ts file=src/components/greeting-card.ts
import { css, html, LitElement } from 'lit';

export class GreetingCard extends LitElement {
  static override properties = { name: { type: String } };
  static override styles = css`
    p {
      padding: 12px;
      border: 1px solid #ccd;
      border-radius: 8px;
    }
  `;

  declare name: string;

  constructor() {
    super();
    this.name = 'World';
  }

  override render() {
    return html`<p>Hello, ${this.name}!</p>`;
  }
}

customElements.define('greeting-card', GreetingCard);
```

```ts file=src/components/GreetingCard.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';
import { html } from 'lit';

import './greeting-card';

type Args = { name: string };

const meta: Meta<Args> = {
  title: 'Components/GreetingCard',
  component: 'greeting-card',
  args: { name: 'Ada' },
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};

export const Twice: Story = {
  render: ({ name }) => html`
    <greeting-card .name=${name}></greeting-card>
    <greeting-card .name=${`${name} again`}></greeting-card>
  `,
};
```

## Args {#args}

arg 会设置元素上同名的 property；如果该类只监听 attribute（如 `max-count`），则设置 attribute。与 Storybook 11 一样，元素的其他部分有各自的 arg 名称：

| Arg             | 设置的内容                                            |
| --------------- | ----------------------------------------------------- |
| `--card-gap`    | 元素的 CSS 自定义属性                                 |
| `header-slot`   | `header` 插槽的 HTML（`default-slot` 为未命名的插槽） |
| `card-part`     | `::part(card)` 的 CSS 声明                            |
| `loading-state` | `:state(loading)` 的 CSS 声明                         |
| `close-event`   | 监听 `close` 的函数（与 `onClose` 相同）              |
| `label-attr`    | attribute `label`，用于 property 也有相同名称的情况   |

[args 表](../../writing-docs/autodocs.md#docgen)和控件会根据元素的源代码及其 JSDoc 列出它们：

```ts file=src/components/info-card.ts
import { html, LitElement } from 'lit';

/**
 * A card with a title.
 *
 * @slot - The text
 * @slot header - Replaces the title
 * @csspart card - The box
 * @cssprop {<length>} [--card-gap=8px] - Space inside
 */
export class InfoCard extends LitElement {
  static override properties = { heading: { type: String } };

  /** Shown above the text. */
  declare heading: string;

  constructor() {
    super();
    this.heading = '';
  }

  override render() {
    return html`<div part="card" style="padding: var(--card-gap, 8px)">
      <slot name="header"><strong>${this.heading}</strong></slot>
      <slot></slot>
    </div>`;
  }
}

customElements.define('info-card', InfoCard);
```

```ts file=src/components/InfoCard.stories.ts
import './info-card';

export default { title: 'Components/InfoCard', component: 'info-card', tags: ['autodocs'] };

export const Default = {
  args: {
    heading: 'Shipping',
    'default-slot': 'Arrives in <b>two days</b>.',
    '--card-gap': '16px',
    'card-part': 'border: 1px solid #ccd; border-radius: 8px',
  },
};
```

## 保存组件 {#saving-a-component}

保存 Lit 组件时画布会重新加载：自定义元素不能重复定义，因此无法就地替换。

<!-- translated from: efb8df40ff43 -->
