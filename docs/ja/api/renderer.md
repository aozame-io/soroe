# レンダラー

レンダラーは、ストーリーが返したものをキャンバスにマウントします。Soroe にレンダラーが無い UI ライブラリに対応するには、
`RendererModule` を実装したモジュールを書き、設定の `renderer` にそのモジュールを指定します。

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

## インターフェース {#the-interface}

| メンバー                               | 必須   | 意味                                                                                                                                                                                                                                            |
| -------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `render(storyFn, el, context)`         | はい   | `el` にマウントする。`storyFn()` は、デコレーターを適用したストーリーを実行する。デコレーターがライブラリのフックを使うかもしれないなら、コンポーネントモデルの中で呼ぶ。再描画でも呼ばれるので、コンポーネントの状態を保つにはその場で更新する |
| `unmount(el)`                          | はい   | `el` にマウントしたものをすべて取り除く                                                                                                                                                                                                         |
| `defaultRender(component, args)`       | いいえ | `render` の無いストーリーで描画するもの                                                                                                                                                                                                         |
| `decorated(result, story)`             | いいえ | デコレーターが返したものを、次のデコレーターに渡す前に調整する（Vue は `<story />` のために使う）                                                                                                                                               |
| `sourceSnippet(component, args, name)` | いいえ | 今の args に対してコードパネルに出すマークアップ                                                                                                                                                                                                |
| `fastRefresh`                          | いいえ | ライブラリが Bun の Fast Refresh の更新を自分で適用するなら `true`（React が当てはまる）                                                                                                                                                        |

`src/story/renderers/` にある組み込みのレンダラーが完全な例になります。レンダラーのモジュールはキャンバスにバンドルされるので、
ブラウザーで動く必要があります。

<!-- translated from: ad8a8c93a6d7 -->
