# Lit

`renderer: 'lit'` では、ストーリーの `render` が Lit の `html` テンプレートを返します。`component` にカスタム要素のタグ名を
書くこともできます。その場合、args は要素のプロパティになり、`onSomething` という名前のコールバックは `something`
イベントを受け取ります。変わった args だけを書き込むので、要素の内部の状態はコントロールを変えても残ります。

Storybook と同じく、テンプレートは `<div id="root-inner">` の中に描きます。`render` は HTML の文字列や DOM のノードも返せます。
どちらも包む要素なしでストーリーのルートにそのまま入ります。`render` の無いストーリーの要素も同じです。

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

arg は同じ名前の要素のプロパティを設定します。クラスが属性だけを監視している場合（`max-count` など）は、属性を設定します。
Storybook 11 と同じく、要素のほかの部分を設定する arg には、それぞれ決まった形の名前があります。

| arg             | 設定するもの                                                    |
| --------------- | --------------------------------------------------------------- |
| `--card-gap`    | 要素の CSS カスタムプロパティ                                   |
| `header-slot`   | `header` スロットの HTML（`default-slot` は名前の無いスロット） |
| `card-part`     | `::part(card)` の CSS 宣言                                      |
| `loading-state` | `:state(loading)` の CSS 宣言                                   |
| `close-event`   | `close` を受け取る関数（`onClose` と同じ）                      |
| `label-attr`    | 同じ名前のプロパティもある場合の、属性 `label`                  |

[args の表](../../writing-docs/autodocs.md#docgen)とコントロールには、要素のソースと JSDoc から読み取ったこれらの arg が並びます。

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

## コンポーネントを保存したとき {#saving-a-component}

Lit のコンポーネントを保存すると、キャンバス全体を再読み込みします。カスタム要素は 2 回定義できず、その場で入れ替えられない
ためです。

<!-- translated from: efb8df40ff43 -->
