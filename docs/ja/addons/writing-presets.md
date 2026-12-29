# プリセットを書く

プリセットは、アドオンのどのファイルを読み込むかを決めます。プロジェクトが `{ name, options }` で渡したオプションも使えます。
`<addon>/preset` としてエクスポートします（`addons` にプリセットのファイルを直接書いても構いません）。

```ts file=addons/notes/preset.ts
type Options = { compact?: boolean };

/** Files added to the catalog UI. */
export const managerEntries = (entries: string[] = []) => [...entries, './manager.ts'];

/** Files added to the canvas, composed before the project's preview file. */
export const previewAnnotations = (entries: string[] = [], options: Options = {}) => [
  ...entries,
  options.compact === true ? './preview-compact.ts' : './preview.ts',
];
```

```ts file=addons/notes/manager.ts
import { addons, h, types, useParameter } from '@soroe/soroe/manager';

function Notes(): HTMLElement {
  return h('div', { style: 'padding: 12px' }, String(useParameter('notes', '')));
}

addons.register('acme/notes', () => {
  addons.add('acme/notes/panel', { type: types.PANEL, title: 'Notes', render: () => Notes() });
});
```

```ts file=addons/notes/preview.ts
export const parameters = { notes: '' };
```

```ts file=addons/notes/preview-compact.ts
export const parameters = { notes: '', layout: 'centered' };
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [{ name: './addons/notes', options: { compact: true } }],
});
```

プリセットが返すパスは、プリセットのファイルからの相対パスです。Storybook のほかのプリセット関数（`viteFinal`、
`webpackFinal`、`babel`、`managerHead` など）は呼ばれません。バンドルするのは Bun で、バンドラーのプラグインは
`bunfig.toml` に書きます。

## プロジェクトのフォルダ {#the-project-folder}

_0.1.0-alpha.9 より後に追加（[新着情報](../whats-new.md)）。_

プリセットのどの関数でも、オプションの `root` にプロジェクトの絶対パスが入っています。プロジェクトのファイルは、ここを起点に読んでください。
`soroe build --cwd <dir>` で動かすと、`process.cwd()` は別のフォルダになります。プロジェクトが `root` という名前のオプションを書いても、アドオンには届きません。

```ts file=addons/changelog/preset.ts
type Options = { root: string };

export const previewAnnotations = async (entries: string[], { root }: Options) => {
  const text = await Bun.file(`${root}/CHANGELOG.md`).text();
  const file = `${root}/node_modules/.cache/acme-changelog.js`;
  await Bun.write(file, `export const parameters = { changelog: ${JSON.stringify(text)} };`);
  return [...entries, file];
};
```

## 開発サーバーで動かす {#running-in-the-dev-server}

`experimental_serverChannel(channel, options)` は、Storybook と同じく、`soroe dev` の起動時に 1 回だけ実行されます。
`channel` には `on`、`once`、`off`、`emit` があります。アドオンがカタログの UI で送ったイベントは `channel` に届き、`channel` に
送ったイベントは UI とキャンバスに届きます。最後にチャンネルを返してください。ビルドしたカタログにはサーバーが無いので、
実行されません。

```ts file=addons/lint/preset.ts
import { experimental_getStatusStore, type ServerChannel } from '@soroe/soroe/core-server';

export const managerEntries = (entries: string[] = []) => [...entries, './manager.ts'];

export const experimental_serverChannel = (channel: ServerChannel) => {
  const statuses = experimental_getStatusStore('acme/lint');
  channel.on('acme/lint/run', (storyId: string) => {
    statuses.set([
      {
        storyId,
        typeId: 'acme/lint',
        value: 'status-value:success',
        title: 'Lint',
        description: '',
      },
    ]);
    channel.emit('acme/lint/done', storyId);
  });
  return channel;
};
```

```ts file=addons/lint/manager.ts
import { addons, h, types } from '@soroe/soroe/manager';

addons.register('acme/lint', (api) => {
  addons.add('acme/lint/tool', {
    type: types.TOOL,
    title: 'Lint',
    render: () =>
      h(
        'button',
        { onClick: () => api.emit('acme/lint/run', api.getCurrentStoryData()?.id) },
        'Lint this story',
      ),
  });
});
```

開発サーバー自身が配信したページだけが、イベントを送れます。

## ほかの形式のストーリーをインデックスする {#indexing-other-story-formats}

`experimental_indexers(existing, options)` は、Storybook と同じく、インデクサーのリストを返します。アドオンのインデクサーは、プロジェクトの設定の
ものより先に実行されます。[ストーリーインデクサー](../api/main-config.md#story-indexers)を見てください。

```ts file=addons/labels/preset.ts
import type { Indexer } from '@soroe/soroe';

const labels: Indexer = {
  test: /\.labels\.json$/,
  createIndex: async (_fileName, { makeTitle }) => [
    { type: 'story', exportName: 'Default', title: makeTitle() },
  ],
};

export const experimental_indexers = (existing: Indexer[]) => [...existing, labels];
```

`stories(entries, options)` は、プロジェクトの `stories` にファイルを足します。アドオンを使う人が設定に書く必要はありません。この動作も Storybook と同じです。glob はプロジェクトのルートからのパスで書きます。

```ts nocheck
export const stories = (entries: string[]) => [...entries, 'src/**/*.labels.json'];
```

## マニフェストを足す {#adding-manifests}

_0.1.0-alpha.4 より後に追加（[新着情報](../whats-new.md)）。_

`experimental_manifests(existing, options)` は、Storybook と同じく、ビルドにマニフェストのデータを足します。それまでの
[マニフェスト](../ai/manifests.md)を名前ごとに受け取り、足したものと合わせてすべて返します。それぞれが `manifests/<name>.json` に
書き出され、開発サーバーではリクエストのたびに作り直します。`options` には、`manifestEntries`（`manifest` タグの付いた
ストーリーとページ）、ストーリーの `index`、プロジェクトの `root` が入っています。

```ts file=addons/owners/preset.ts
type Options = { root: string };

export const experimental_manifests = async (
  existing: Record<string, unknown>,
  { root }: Options,
) => ({ ...existing, owners: { v: 1, files: await Bun.file(`${root}/owners.json`).json() } });
```

足したデータは、アドオンのパネルやプレビューのファイルから `fetch` で読めます。関数が例外を投げると、エラーをログに出してビルドを続けます。

## 検索で使うファイルを足す {#adding-files-for-the-search}

_0.1.0-beta.2 より後に追加（[新着情報](../whats-new.md)）。_

`experimental_searchFiles(existing, options)` は、アドオン独自の検索で読むファイルを作ります。Storybook にはない関数です。それまでの
ファイルを名前ごとに受け取り、足したものと合わせてすべて返します。中身は文字列、`Uint8Array`、`Blob` のどれかです。それぞれが
`soroe-search/<name>` に書き出され、開発サーバーではリクエストがあったときに作ります。`options` には、`parts`（検索の対象になる名前、説明、
ドキュメントの文章）、ストーリーの `index`、プロジェクトの `root` が入っています。

```ts file=addons/synonyms/preset.ts
type Options = {
  parts: { kind: string; id: string; name: string; text: string }[];
};

export const experimental_searchFiles = (
  existing: Record<string, unknown>,
  { parts }: Options,
) => ({
  ...existing,
  'synonyms.json': JSON.stringify(parts.filter(({ kind }) => kind === 'component')),
});
```

書き出したファイルはアドオンのマネージャーのファイルで読み込み、[結果を検索に足します](./addons-api.md#search)。関数が例外を投げると、
エラーをログに出してビルドを続けます。`soroe test` と `--preview-only` のビルドでは呼ばれません。

## MDX をコンパイルする {#compiling-mdx}

プリセットは `mdxCompiler(options)` もエクスポートできます。`mdxCompiler` は、`.mdx` のページを JS モジュールに変える関数
`(source, { file, jsxImportSource }) => Promise<string>`（またはその Promise）を返します。変換後のコードでは、相対パスのインポートを絶対パスに
してください。Soroe が `mdxCompiler` を呼ぶのは、プロジェクトに `.mdx` ファイルがあるときだけです。`@soroe/addon-mdx` も、
この仕組みを使ったプリセットです。

<!-- translated from: d74c226ec668 -->
