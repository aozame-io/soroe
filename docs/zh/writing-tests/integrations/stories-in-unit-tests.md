# 在单元测试中使用故事

可移植故事让任何测试都能重用故事：`composeStories` 把每个故事与其 meta 和项目注解合并，并返回用于渲染它的函数。请配合你平时的测试工具使用。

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

每个合成后的故事都是一个函数，接受额外的 args，并返回渲染器要渲染的内容（这里是 React 元素），同时带有 `args`、`argTypes`、`parameters`、
`tags`、`id`、`storyName` 和 `play` 属性。`composeStory(story, meta)` 只合成一个故事。

- 没有 `render` 函数的故事需要 `defaultRender`。每个渲染器都会导出一个（`@soroe/soroe/react`、`@soroe/soroe/vue` 等）。
- 如果故事依赖插件的预览模块，也请一并传入：`setProjectAnnotations([addonPreview, preview])`。
- `Primary.play({ canvasElement })` 针对你挂载到的元素运行 play 函数。

## 运行整个故事 {#run-the-whole-story}

_0.1.0-alpha.1 之后新增（[更新内容](../../whats-new.md)）。_

有了渲染器，合成后的故事可以自行渲染：`run()` 依次执行加载器、`beforeEach`、play 函数（可使用 `canvas`、`userEvent`、`mount` 等）和
`afterEach`，其中任何一个失败都会 reject。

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

详细说明见[可移植故事参考](../../api/portable-stories.md#running-a-story)。要在不编写测试的情况下运行项目的所有故事，请使用
[Vitest 或 bun test](./vitest.md)。

<!-- translated from: 44f279d85533 -->
