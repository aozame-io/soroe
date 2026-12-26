# アドオンを書く

このガイドでは、ストーリーのすべての要素を枠で囲むツールバーのボタンと、要素の数を表示するパネルを持つアドオンを
作ります。アドオンは、次の 2 つの部分を持てます。

- **マネージャー**側はカタログの UI で動き、ボタンとパネルを追加します。
- **プレビュー**側はキャンバスの中でストーリーと一緒に動き、枠を描きます。

2 つの部分は、**globals**（ボタンの状態）と**イベント**（要素の数）でやり取りします。

同じひな形は次のコマンドで作れます。

```sh
bunx soroe init addon element-count
```

`addons/element-count/` に、以下とほぼ同じ 3 つのファイルができます。これらのファイルは、そのままで lint（フックのルールを含む）と
型チェックを通ります。

## 定数 {#constants}

両方の部分で、id・キー・イベント名を共有します。

```ts file=addons/element-count/constants.ts
export const ADDON_ID = 'element-count';
export const TOOL_ID = `${ADDON_ID}/tool`;
export const PANEL_ID = `${ADDON_ID}/panel`;
/** `parameters.elementCount`: a note shown in the panel. */
export const PARAM_KEY = 'elementCount';
/** Global toggled by the toolbar button. */
export const GLOBAL_KEY = 'elementCountOutline';
export const EVENTS = { RESULT: `${ADDON_ID}/result` };
```

## マネージャー {#manager}

`render` 関数は DOM を返します。`h(tag, attributes, ...children)` で組み立てます。`toolButton` などのヘルパーを使うと、
組み込みのツールと見た目が揃います。フックは React のルールに従います。大文字で始まる関数から、毎回同じ順序で
呼んでください。

```ts file=addons/element-count/manager.ts
import {
  addons,
  h,
  toolButton,
  types,
  useAddonState,
  useChannel,
  useGlobals,
  useParameter,
} from '@soroe/soroe/manager';

import { ADDON_ID, EVENTS, GLOBAL_KEY, PANEL_ID, PARAM_KEY, TOOL_ID } from './constants';

function Tool(): HTMLElement {
  const [globals, updateGlobals] = useGlobals();
  const active = globals[GLOBAL_KEY] === true;
  return toolButton({
    icon: 'outline',
    label: 'Outline elements',
    onClick: () => updateGlobals({ [GLOBAL_KEY]: !active }),
    pressed: active,
  });
}

function Panel(): HTMLElement {
  const note = useParameter<string>(PARAM_KEY, 'No note for this story.');
  const [count, setCount] = useAddonState<number>(ADDON_ID, 0);
  useChannel({ [EVENTS.RESULT]: (n: number) => setCount(n) });
  return h(
    'div',
    { style: 'padding: 12px' },
    h('p', null, String(note)),
    h('p', null, `Elements in the canvas: ${String(count)}`),
  );
}

addons.register(ADDON_ID, () => {
  addons.add(TOOL_ID, {
    type: types.TOOL,
    title: 'Outline elements',
    match: ({ viewMode }) => viewMode === 'story',
    render: () => Tool(),
  });
  addons.add(PANEL_ID, {
    type: types.PANEL,
    title: 'Element count',
    paramKey: PARAM_KEY,
    render: () => Panel(),
  });
});
```

`render` は、依存する状態（選択中のストーリー、args、globals など）が変わるたびに実行されます。前と同じ要素を返せば
そのまま残り、新しい要素を返せば置き換わります。入力中のテキスト欄のように自分で状態を持つ要素は、`render` の外で
1 回だけ作り、毎回それを返してください。

## プレビュー {#preview}

プレビュー側はプレビューファイルと同じものをエクスポートします。デコレーターが globals の変化に反応し、要素の数をマネージャーに
送ります。

```ts file=addons/element-count/preview.ts
import type { Decorator } from '@soroe/soroe';
import { addons, useEffect, useGlobals } from '@soroe/soroe/preview-api';

import { EVENTS, GLOBAL_KEY } from './constants';

const CLASS = 'element-count-outline';
const style = document.createElement('style');
style.textContent = `.${CLASS} * { outline: 1px solid rgb(0 120 212 / 60%); }`;
document.head.append(style);

const channel = addons.getChannel();

const WithOutline: Decorator = (Story, { canvasElement }) => {
  const [globals] = useGlobals();
  const active = globals[GLOBAL_KEY] === true;
  useEffect(() => {
    canvasElement.classList.toggle(CLASS, active);
    channel.emit(EVENTS.RESULT, canvasElement.querySelectorAll('*').length);
    return () => canvasElement.classList.remove(CLASS);
  }, [active, canvasElement]);
  return Story();
};

export const decorators = [WithOutline];
export const initialGlobals = { [GLOBAL_KEY]: false };
```

## 登録して使う {#register-and-use-it}

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['./addons/element-count'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: { elementCount: 'A button is a single element.' },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

## パッケージとして公開する {#publishing-it-as-a-package}

`exports` で 2 つの部分を公開します。Soroe が Bun でバンドルするので、TypeScript のまま公開できます。

```json
{
  "name": "acme-addon-element-count",
  "type": "module",
  "exports": { "./manager": "./src/manager.ts", "./preview": "./src/preview.ts" },
  "peerDependencies": { "@soroe/soroe": "*" }
}
```

アドオンがオプションを受け取るなら、`./preset` もエクスポートに足します（[プリセットを書く](./writing-presets.md)）。

## Storybook にも対応する {#supporting-storybook-too}

プレビュー側は Storybook 版のアドオンと共有できます。デコレーター・parameters・globals・フック・イベント名は同じで、
違うのはインポート元だけです（`storybook/preview-api` と `@soroe/soroe/preview-api`）。マネージャー側も、登録・フック・
API は同じで、描画だけが違います（Storybook では React 要素、Soroe では DOM を返します）。id とキーは共有の定数ファイルに置き、
`render` だけをそれぞれ別に書いてください。

<!-- translated from: d13c1af65fec -->
