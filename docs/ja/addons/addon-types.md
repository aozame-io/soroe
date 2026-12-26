# アドオンの種類

マネージャーアドオンは、`addons.register()` の中で `addons.add(id, { type, … })` を呼んで登録する UI 要素です。

| 種類                      | 表示される場所                         | 必須フィールド           |
| ------------------------- | -------------------------------------- | ------------------------ |
| `types.PANEL`             | アドオンパネルのタブ                   | `title`、`render`        |
| `types.TOOL`              | ツールバーの左側                       | `title`、`render`        |
| `types.TOOLEXTRA`         | ツールバーの右側                       | `title`、`render`        |
| `types.experimental_PAGE` | UI のページ全体。`?path=/<url>` で開く | `url`、`title`、`render` |

どの種類でも、次のフィールドを使えます。

- `match({ storyId, viewMode, path })`: true を返したときだけ要素を表示します。
- `paramKey`: `parameters[paramKey].disable` が true のストーリーでは要素を隠します。
- `disabled`: 真偽値、またはストーリーの parameters を受け取る関数。

パネルの `title` には DOM を返す関数も渡せます。件数やバッジを出すときに使います。

```ts file=addons/inspector/manager.ts
import { addons, h, toolButton, types, useStorybookApi } from '@soroe/soroe/manager';

function CopyIdTool(): HTMLElement {
  const api = useStorybookApi();
  return toolButton({
    icon: 'copy',
    label: 'Copy the story id',
    onClick: () => {
      void navigator.clipboard.writeText(api.getCurrentStoryData()?.id ?? '');
    },
  });
}

addons.register('acme/inspector', () => {
  addons.add('acme/inspector/tool', {
    type: types.TOOLEXTRA,
    title: 'Copy the story id',
    render: () => CopyIdTool(),
  });
  addons.add('acme/inspector/page', {
    type: types.experimental_PAGE,
    url: '/inspector',
    title: 'Inspector',
    render: () => h('main', { style: 'padding: 24px' }, h('h1', null, 'Inspector')),
  });
});
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['./addons/inspector'] });
```

**非対応**: `types.TAB`（ストーリーごとにキャンバスの隣に出るタブ）。`experimental_PAGE` を代わりに使ってください。

<!-- translated from: 3e52327518b6 -->
