# HTML と Web Components

UI ライブラリを使わない場合は、`renderer: 'vanilla'` を使います（ライブラリが見つからないときの既定です）。ストーリーの
`render` は次のものを返せます。

- HTML の文字列
- DOM ノード
- キャンバスの要素に自分でマウントする関数 `(element) => cleanup`

`component` には、関数 `(args) => string | Node` か、カスタム要素のタグ名を書けます。タグ名のときは要素が自動で作られ、
文字列・数値・真偽値の args は属性になり、`onSomething` のコールバックは `something` イベントを受け取ります。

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

HTML の文字列はそのまま挿入されます。ユーザーから受け取った値は文字列に入れる前にエスケープしてください。

<!-- translated from: c31ee3d71ad2 -->
