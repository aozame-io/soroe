# 渲染器

渲染器把故事返回的内容挂载到画布中。如果 Soroe 没有为某个 UI 库提供渲染器，请编写一个实现 `RendererModule` 的模块，并让 `renderer` 指向它。

```ts file=renderer.ts
import type { RendererModule } from '@soroe/soroe';

type Template = { html: string; onMount?: (root: HTMLElement) => void };

const isTemplate = (value: unknown): value is Template =>
  typeof value === 'object' && value !== null && 'html' in value && typeof value.html === 'string';

/** Called on first render and again when args or globals change. */
export const render: RendererModule['render'] = async (storyFn, el) => {
  const result: unknown = await storyFn();
  if (!isTemplate(result)) throw new TypeError('Stories must return a { html } template');
  el.innerHTML = result.html;
  result.onMount?.(el);
};

/** Called when another story is selected. */
export const unmount: RendererModule['unmount'] = (el) => {
  el.replaceChildren();
};

/** Used for stories without a render function: `component` gets the args. */
export const defaultRender: RendererModule['defaultRender'] = (component, args) =>
  typeof component === 'function' ? component(args) : undefined;
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: './renderer.ts' });
```

```ts file=src/components/Greeting.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';

type Args = { name: string };

const greeting = ({ name }: Args) => ({ html: `<p class="greeting">Hello, ${name}</p>` });

const meta: Meta<Args> = { title: 'Custom/Greeting', component: greeting, args: { name: 'Ada' } };
export default meta;

export const Default: StoryObj<Args> = {};
export const Bob: StoryObj<Args> = { args: { name: 'Bob' } };
```

## 接口 {#the-interface}

| 成员                                   | 必需 | 含义                                                                                                                                                     |
| -------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `render(storyFn, el, context)`         | 是   | 挂载到 `el`。`storyFn()` 运行带装饰器的故事；如果装饰器可能使用该库的 hook，请在库的组件模型内部调用它。重新渲染时会再次调用：请就地更新，以保留组件状态 |
| `unmount(el)`                          | 是   | 移除挂载到 `el` 中的所有内容                                                                                                                             |
| `defaultRender(component, args)`       | 否   | 没有 `render` 的故事所渲染的内容                                                                                                                         |
| `decorated(result, story)`             | 否   | 在装饰器的返回值到达下一个装饰器之前进行调整（Vue 用它处理 `<story />`）                                                                                 |
| `sourceSnippet(component, args, name)` | 否   | 在“代码”面板中针对当前 args 显示的标记                                                                                                                   |
| `fastRefresh`                          | 否   | 如果该库自行应用 Bun 的 Fast Refresh 更新，则为 `true`（React 如此）                                                                                     |

`src/story/renderers/` 中的内置渲染器是完整的示例。渲染器模块会打包到画布中，因此必须能在浏览器中运行。

<!-- translated from: ad8a8c93a6d7 -->
