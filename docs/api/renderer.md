# Renderer

A renderer mounts what a story returns into the canvas. To support a UI library web-catalog does not
ship a renderer for, write a module that implements `RendererModule` and point `renderer` at it.

```ts file=renderer.ts
import type { RendererModule } from 'web-catalog';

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

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({ renderer: './renderer.ts' });
```

```ts file=src/components/Greeting.stories.ts
import type { Meta, StoryObj } from 'web-catalog';

type Args = { name: string };

const greeting = ({ name }: Args) => ({ html: `<p class="greeting">Hello, ${name}</p>` });

const meta: Meta<Args> = { title: 'Custom/Greeting', component: greeting, args: { name: 'Ada' } };
export default meta;

export const Default: StoryObj<Args> = {};
export const Bob: StoryObj<Args> = { args: { name: 'Bob' } };
```

## The interface

| Member                                 | Required | Meaning                                                                                                                                                                                                  |
| -------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `render(storyFn, el, context)`         | yes      | Mount into `el`. `storyFn()` runs the decorated story; call it inside your library's component model if decorators may use its hooks. Called again on re-render: update in place to keep component state |
| `unmount(el)`                          | yes      | Remove everything mounted into `el`                                                                                                                                                                      |
| `defaultRender(component, args)`       | no       | What to render for a story without `render`                                                                                                                                                              |
| `decorated(result, story)`             | no       | Adapts what a decorator returned before it reaches the next decorator (Vue uses it for `<story />`)                                                                                                      |
| `sourceSnippet(component, args, name)` | no       | Markup shown in the Code panel for the current args                                                                                                                                                      |
| `fastRefresh`                          | no       | `true` if the library applies Bun's Fast Refresh updates itself (React does)                                                                                                                             |

The built-in renderers in `src/renderers/` are complete examples. A renderer module is bundled into the
canvas, so it must run in the browser.
