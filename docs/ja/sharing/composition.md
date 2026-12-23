# コンポジション

コンポジションはほかのカタログを自分のカタログの中に表示します。ほかのカタログのストーリーは専用の見出しの下で
サイドバーに並び、検索でき、自分のカタログのキャンバスで開きます。デザインシステムをそれを使うアプリと並べて見たり、複数のチームの
カタログを 1 か所で見たりするのに使います。Soroe のビルドと Storybook のビルド（バージョン 6 以降）に対応しています。

![React のショーケースのサイドバーから開いた Vue カタログのストーリー。パネルに、どのカタログのものかと、そのカタログで開くリンクが出ている](../../images/ja/composition.webp)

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
  `?path=/story/design_button--primary` へのリンクがそのまま使えます。
- `expanded: false` にすると、サイドバーで ref が最初は閉じた状態になります。
- 相手のカタログは、`index.json`（Storybook 6 なら `stories.json`）へのクロスオリジンのリクエストを許可している必要があります。
  `soroe preview` は最初から許可しています。Soroe の開発サーバーは同じマシンのページと
  [許可したホスト](../api/main-config.md#security)のページに許可します。
- 相手が Soroe のビルドで、ログインなしで読める `soroe-search.json`（0.0.3 より後に追加）があれば、そのドキュメントと
  説明の中も検索できます。
- キャンバスは ref 自身の `iframe.html` を読み込みます。コントロールなどのパネルは相手のカタログの側にあるので、自分のカタログのパネルには
  相手のカタログでストーリーを開くリンクが出ます。
- 読み込めない ref の項目はサイドバーに並びません。Storybook と同じく、木の下にその ref の名前とアドレス、**もう一度試す**ボタンが出ます。
  ブラウザーのコンソールには警告が出ます。

- `title` が無ければ、キーからラベルを作ります（`design-system` は「Design System」）。
- `build --test` と `soroe test` は合成したカタログを対象にしません。
- **開発サーバー**を合成できるのは、同じマシンのカタログだけです。
  [`security.insecureRemoteIframeEmbed`](../api/main-config.md#security) を設定すれば、ほかからも合成できます。

## 非公開のカタログ {#private-catalogs}

相手のカタログはブラウザーが直接読み込むので、ログインが必要なカタログも、見る人のブラウザーで開けるなら使えます。

- **Cookie**: カタログにリクエストを拒否されると、そのサイトに対する閲覧者の Cookie を付けてもう一度リクエストします。このときサーバーは、
  `access-control-allow-origin` に自分のカタログのアドレス（`*` は不可）を、`access-control-allow-credentials` に `true` を
  付けて応答する必要があります。Cookie には `SameSite=None; Secure` が必要です。
- **サインインのページ**: `index.json` に対してステータス 401 と JSON `{ "loginUrl": "https://…" }` を返すカタログには、
  サイドバーに**サインイン**ボタンが付きます。押すと `loginUrl` のページが別のウィンドウで開き、ウィンドウを閉じるとカタログを読み直します。
  Storybook が求める応答もこれと同じです。
- **Basic 認証**: `https://user:password@design.example.com` のように、URL にユーザー名とパスワードを書きます。`index.json` へのリクエストに
  `Authorization` ヘッダーとして付きます。ストーリー自体は iframe に表示され、そこではブラウザーが自分でパスワードを尋ねます。
  カタログを開ける人は誰でもページからこのパスワードを読めるので、ほかの場所でも使えるパスワードは書かないでください。

## 依存パッケージのカタログ {#catalogs-of-your-dependencies}

パッケージの作者は、そのパッケージのカタログを公開している場所を `package.json` に書けます。

```json
{
  "name": "@acme/design-system",
  "storybook": { "title": "Acme design system", "url": "https://design.example.com" }
}
```

そのパッケージを `dependencies` か `devDependencies` に持つプロジェクトでは、設定しなくてもパッケージのカタログが表示されます。
カタログを表示しないようにしたり、別の場所を指定したりするには、`refs` のキーにパッケージ名を書きます。

```ts file=soroe.config.ts project=dependencies
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  refs: {
    '@acme/design-system': { disable: true },
    '@acme/icons': { title: 'Icons (local)', url: 'http://localhost:7007' },
  },
});
```

<!-- translated from: fc2ccc4216ba -->
