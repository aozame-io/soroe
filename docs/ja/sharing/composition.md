# コンポジション

コンポジションはほかのカタログを自分のカタログの中に表示します。ほかのカタログのストーリーは、専用の見出しの下で
サイドバーに並び、検索でき、自分のキャンバスで開きます。デザインシステムをそれを使うアプリと並べて見たり、複数のチームの
カタログを 1 か所で見たりするのに使います。Soroe のビルドと、Storybook のビルド（バージョン 6 以降）に対応しています。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  refs: {
    design: { title: 'Design system', url: 'https://design.example.com' },
    legacy: { title: 'Legacy', url: 'https://legacy.example.com/storybook', expanded: false },
    // Temporarily turned off
    experiments: false,
  },
});
```

- キー（`design`）は短い id です。ref のストーリーの id は、Storybook と同じ形の `design_button--primary` になるので、
  `?path=/story/design_button--primary` へのリンクが使えます。
- `expanded: false` にすると、ref をサイドバーで閉じた状態から始めます。
- 相手のカタログは、`index.json`（Storybook 6 なら `stories.json`）へのクロスオリジンのリクエストを許可している必要があります。
  Soroe の開発サーバーと `soroe preview` は最初から許可しています。
- キャンバスは ref 自身の `iframe.html` を読み込みます。コントロールなどのパネルは相手のカタログのものなので、パネルには、
  そちらでストーリーを開くリンクが出ます。
- 読み込めない ref はサイドバーに出ず、ブラウザーのコンソールに警告が出ます。

- `title` が無ければ、キーからラベルを作ります（`design-system` は「Design System」）。
- `build --test` と `soroe test` は合成したカタログを対象にしません。
- **開発サーバー**を合成できるのは、同じマシンのカタログだけです。
  [`security.insecureRemoteIframeEmbed`](../api/main-config.md#security) を設定すれば、ほかからも合成できます。

## 依存パッケージのカタログ {#catalogs-of-your-dependencies}

_0.0.2 より後に追加（[新着情報](../whats-new.md)）。_

パッケージは、自分のカタログが公開されている場所を `package.json` に書けます。

```json
{
  "name": "@acme/design-system",
  "storybook": { "title": "Acme design system", "url": "https://design.example.com" }
}
```

そのパッケージを `dependencies` か `devDependencies` に持つプロジェクトでは、設定しなくてもそのカタログが表示されます。
表示しないようにしたり、別の場所を指したりするには、パッケージ名をキーに使います。

```ts file=soroe.config.ts project=dependencies
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  refs: {
    '@acme/design-system': { disable: true },
    '@acme/icons': { title: 'Icons (local)', url: 'http://localhost:7007' },
  },
});
```

<!-- translated from: a4bcaecbfd2c -->
