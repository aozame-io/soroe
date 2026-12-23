# 単体テストでストーリーを使う

ポータブルストーリーを使うと、どのテストでもストーリーを再利用できます。`composeStories` は各ストーリーを meta とプロジェクトの
アノテーションにマージし、描画する関数を返します。返した関数は、普段使っているテストツールで描画してください。

```tsx file=src/components/Button.test.tsx
import { afterEach, expect, test } from 'bun:test';

import { composeStories, setProjectAnnotations } from '@soroe/soroe';
import { defaultRender } from '@soroe/soroe/react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import preview from '../../.soroe/preview';
import * as stories from './Button.stories';

// Tell React that this is a test environment, so act() works without warnings
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

setProjectAnnotations(preview);
const { Primary, Disabled } = composeStories(stories, { defaultRender });

let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  document.body.replaceChildren();
});

function mount(element: unknown): HTMLElement {
  const container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  act(() => root?.render(element as React.ReactNode));
  return container;
}

test('primary button shows its label', () => {
  const el = mount(Primary());
  expect(el.textContent).toBe('Save');
  expect(Primary.args['primary']).toBe(true);
});

test('args can be overridden', () => {
  const el = mount(Disabled({ label: 'Not now' }));
  expect(el.querySelector('button')?.disabled).toBe(true);
  expect(el.textContent).toBe('Not now');
});
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Save' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };
export const Disabled: Story = { args: { disabled: true } };
```

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = { parameters: { layout: 'centered' } };

export default preview;
```

合成済みのストーリーは追加の args を受け取り、レンダラーが描画するもの（ここでは React の要素）を返す関数で、`args`、
`argTypes`、`parameters`、`tags`、`id`、`storyName`、`play` のプロパティを持ちます。`composeStory(story, meta)` は 1 つだけ合成します。

- `defaultRender` は、`render` 関数の無いストーリーに必要です。レンダラーごとにエクスポートしています（`@soroe/soroe/react`、
  `@soroe/soroe/vue` など）。
- ストーリーがアドオンのプレビューモジュールに依存しているなら、
  `setProjectAnnotations([addonPreview, preview])` のように、それも渡します。
- `Primary.play({ canvasElement })` は、自分がマウントした要素に対して play 関数を実行します。

## ストーリー全体を実行する {#run-the-whole-story}

_0.1.0-alpha.1 より後に追加（[新着情報](../../whats-new.md)）。_

レンダラーを渡すと、合成済みのストーリーは自分で描画できます。`run()` は、ローダー、`beforeEach`、play 関数（`canvas`、
`userEvent`、`mount` なども使える）、`afterEach` を順に実行し、どれかが失敗すると reject します。

```tsx file=src/components/ButtonRun.test.tsx
import { expect, test } from 'bun:test';

import { composeStories, setProjectAnnotations } from '@soroe/soroe';
import * as renderer from '@soroe/soroe/react';

import preview from '../../.soroe/preview';
import * as stories from './Button.stories';

setProjectAnnotations(preview, { renderer });
const { Primary } = composeStories(stories);

test('primary button', async () => {
  await Primary.run();
  expect(document.querySelector('button')?.textContent).toBe('Save');
});
```

詳しくは[ポータブルストーリーのリファレンス](../../api/portable-stories.md#running-a-story)を見てください。テストを書かずに
プロジェクトのすべてのストーリーを実行するには、[Vitest か bun test](./vitest.md) を使います。

<!-- translated from: 44f279d85533 -->
