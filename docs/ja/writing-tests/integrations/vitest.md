# Vitest と bun test

すべてのストーリーを、単体テストと一緒にテストケースとして実行します。ストーリーごとに、描画し、play 関数と `.test()` を実行し、
`parameters.a11y.test: 'error'` ならアクセシビリティ検査もします。レンダラー、プレビューファイル、`stories` の glob は
`soroe.config.ts` のものを使うので、カタログと同じように描画されます。`!test` タグの付いたストーリーは対象外です。

## Vitest {#vitest}

`bun add -d vitest happy-dom` で Vitest と DOM を入れてから、`vitest.config.ts` にプラグインを足します。

```ts nocheck
import { soroeTest } from '@soroe/soroe/vitest';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [soroeTest({ tags: { skip: ['wip'] } })],
  test: { environment: 'happy-dom' },
});
```

Vitest は、Bun（`bunx --bun vitest`）でも Node（`npx vitest`）でも、いつもの方法で実行できます。Node で実行すると、
プラグインはカタログの設定を Bun に読ませます。Bun は `soroe` コマンドと同じ手順で探し、なければダウンロードします。
Vite を使うアプリでは、`vite.config.ts` のプラグインとエイリアスを Vitest の設定でも使ってください（1 つのファイルにまとめるか、
`mergeConfig` を使います）。

Vitest は既定では CSS を処理しません。play 関数で計算後のスタイルを確かめるときは、`test.css: true` を指定します。プラグインは `test.include` にストーリーを設定し、各ストーリーファイルの最後でテストを登録します。元のファイルは変更しません。
結果は `src/Button.stories.tsx > Components/Button > Primary` のように出ます。

### テーマ・ロケール・ビューポートごとに実行する {#once-per-theme-locale-or-viewport}

`initialGlobals` は、その実行のすべてのストーリーの [globals](../../essentials/toolbars-and-globals.md) を設定します。この値はプレビュー
ファイルのものより優先されます。すべてのストーリーをそれぞれの値でテストするには、値ごとに Vitest のプロジェクトを定義します。

```ts nocheck
import { soroeTest } from '@soroe/soroe/vitest';
import { defineConfig } from 'vitest/config';

const project = (name: string, initialGlobals: Record<string, unknown>) => ({
  plugins: [soroeTest({ initialGlobals })],
  test: { name, environment: 'happy-dom' },
});

export default defineConfig({
  test: {
    projects: [
      project('light', { theme: 'light' }),
      project('dark', { theme: 'dark' }),
      project('arabic', { locale: 'ar' }),
    ],
  },
});
```

`bunx --bun vitest --project dark` で、そのうちの 1 つを実行します。ストーリー自身の `globals` が最も優先されます。値は JSON として
テストファイルに書き込まれるので、単純な値にしてください。

### ブラウザーモード {#browser-mode}

Vitest のブラウザーモード（Vitest 4 以降）では、ストーリーごとに globals の `viewport` に合わせてページの大きさを変えます
（`initialGlobals: { viewport: { value: 'mobile1' } }` など）。`viewport` が無ければ 1200 × 900 です。happy-dom はレイアウトを計算しないので、
ビューポートを変えても描画結果は変わりません。

## bun test {#bun-test}

Vitest は要りません。`bun add -d @happy-dom/global-registrator` で happy-dom の登録用のパッケージを入れます。
テストの前に DOM を登録し、`testAllStories()` を呼びます。

```toml file=bunfig.toml
[test]
preload = ["./happydom.ts"]
```

```ts file=happydom.ts
import { GlobalRegistrator } from '@happy-dom/global-registrator';

// The URL makes relative fetch() calls work with request mocks
GlobalRegistrator.register({ url: 'http://localhost:6006/' });
```

```ts file=stories.test.ts
import { testAllStories } from '@soroe/soroe/bun-test';

await testAllStories({ tags: { exclude: ['experimental'] } });
```

1 つのファイルだけをテストするには、`testStories(await import('./src/components/Button.stories'))` を使います。

カタログと同じく、アドオンのプレビュー側はどちらでも適用されます。モジュールのモックは bun test で適用されます。MSW は
[ネットワークリクエストのモック](../../writing-stories/mocking-data-and-modules/mocking-network-requests.md#in-bun-test)を見て
ください。

## オプション {#options}

どちらも同じオプションを取ります。

| オプション       | 意味                                                             |
| ---------------- | ---------------------------------------------------------------- |
| `tags.include`   | これらのタグのうち少なくとも 1 つを持つストーリーだけ            |
| `tags.exclude`   | これらのタグのどれかを持つストーリーを除く                       |
| `tags.skip`      | これらのタグのどれかを持つストーリーを、スキップとして報告する   |
| `a11y`           | `false` でアクセシビリティ検査を無効にする                       |
| `initialGlobals` | その実行のすべてのストーリーの globals。プレビューのものより優先 |

<!-- translated from: 13e33958ca37 -->
