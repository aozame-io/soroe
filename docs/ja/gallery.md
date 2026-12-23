# ギャラリー

Soroe でビルドしたカタログを、実際に開いて試せます。前半はよく知られたオープンソースプロジェクトが Storybook 向けに
書いたストーリーです。後半は [`examples/`](../../examples) フォルダのカタログで、すべての一覧は[実際に動く例](./examples.md)にあります。

::: info 非公式のビルドです
オープンソースのカタログは、ストーリーが Soroe で動くことを見せるために、公開リポジトリから私たちがビルドしたものです。
各プロジェクトが Soroe を使っているわけでも、このビルドを確認したり Soroe を推奨したりしているわけでもありません。名前と商標は、それぞれの持ち主のものです。
カタログごとに、含まれるものすべてのライセンスと著作権などの表記を付けています。ほかのサイトから画像を読み込むストーリーもあります。

プロジェクトのメンテナーで、カタログの変更や取り下げを希望する方は、[issue](https://github.com/aozame-io/soroe/issues/new/choose) を立てるか、
GitHub の [aozame-io](https://github.com/aozame-io) までご連絡ください。
:::

<div class="soroe-github-only">

カードは[ウェブサイト](https://aozame-io.github.io/soroe/ja/gallery)で表示されます。GitHub 上のこのファイルには出ません。

</div>

<CatalogGallery />

## ビルドのしかた {#how-they-are-built}

オープンソースのカタログは、それぞれ決まったコミットからビルドしています。変えたのは、`.storybook/main` を、ストーリーとプレビューの
ファイルが同じ `soroe.config.ts` に置き換えたことだけで、ストーリーはそのままです。設定は [`bench/oss/overlays`](../../bench/oss/overlays) に、
プロジェクト側に必要だった[小さな修正](../../bench/oss/README.md#project-patches-applied-for-both-tools)も一緒に置いています。
自分のプロジェクトで試すには、[Storybook からの移行](./migration.md)をご覧ください。

<!-- translated from: cf9c49975a48 -->
