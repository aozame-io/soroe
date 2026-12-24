# リンクのプレビュー

チャットや投稿、Wiki にリンクを貼ると、題名と画像の付いたカードが出ます。ここにあるのは、そのカードのための部品です。自分のページの情報をほかのサイトに伝える側と、自分のアプリでカードを見せる側の両方があります。

- `LinkCard` はアプリに貼られたリンクをカードで見せます
- `ShareTags` はページの情報を `<head>` に入れます
- `ShareImage` は共有用の画像のデザインです

```tsx file=src/Note.tsx live=130
import { LinkCard } from '@soroe/ui/react';

export default function Note() {
  return (
    <LinkCard
      href="https://www.example.com/beans"
      title="Coffee beans, roasted this morning"
      description="Two kinds from small farms, sent on the day they are roasted."
      siteName="Example Shop"
    />
  );
}
```

## ページの情報を伝える {#what-your-page-says}

`ShareTags` に、ページの題名と `https://` から始まるアドレスを渡します。タグは、**サーバーが送る** HTML の `<head>` に入っている必要があります。読みに来るサイトは JavaScript を動かさないので、アプリがブラウザーで足したタグは読まれません。React 19 では部品をページのどこに置いても、React がタグを `<head>` へ移します。

```tsx file=src/ProductPage.tsx
import { ShareTags } from '@soroe/ui/react';

export function ProductPage() {
  return (
    <main>
      <ShareTags
        title="Coffee beans, roasted this morning"
        description="Two kinds from small farms, sent on the day they are roasted."
        url="https://www.example.com/beans"
        image={{ src: '/beans.png', alt: 'A bag of coffee beans', width: 1200, height: 630 }}
        siteName="Example Shop"
        locale="en-US"
      />
      <h1>Coffee beans</h1>
    </main>
  );
}
```

- ページの `<title>` と `<meta name="description">` は別に要ります。検索エンジンが読むのはこちらです
- `image.src` と `embed` に書いたパスには、ページのアドレスのホストが付きます。`https://` の無い `url` のように、どのサイトからも読めないアドレスはエラーになります。カードが出ないことには気づきにくいためです
- Next.js では、同じタグを書く Next.js の `metadata` を使います
- 部品で描かないページには、要素をデータで返す `shareTags(info)` と、文字で返す `shareTagsHtml(info)` があります

何が出るかは、リンクを貼る場所によって変わります。

| 場所                                      | 出るもの                                                                                |
| ----------------------------------------- | --------------------------------------------------------------------------------------- |
| X、Facebook、Slack、Discord など          | このタグから作ったカード                                                                |
| Confluence Cloud                          | スマートリンク。ページが公開している情報から作られる。ログインが要るページは URL のまま |
| GitHub の Issue、プルリクエスト、コメント | ただのリンク。ほかのサイトのカードは出ない                                              |

GitHub 向けには `shareMarkdown` がカードを Markdown で書きます。画像と題名の両方が、ページへのリンクになります。`CopyButton` と一緒に使います。

```tsx file=src/ShareButton.tsx live
import { CopyButton, shareMarkdown } from '@soroe/ui/react';

const page = {
  title: 'Coffee beans, roasted this morning',
  url: 'https://www.example.com/beans',
  image: { src: '/beans.png', alt: 'A bag of coffee beans' },
};

export default function ShareButton() {
  return <CopyButton text={shareMarkdown(page)} label="Copy as Markdown" />;
}
```

カードはリンクを知っている人なら誰でも見られます。リンクが転送された先でも同じです。ログインした人だけに見せる内容は、題名、説明、画像に入れないでください。

<!-- props: ShareTags -->

## 共有用の画像 {#the-picture}

`ShareImage` は、ほとんどのサイトに合う 1200 × 630 ピクセルの画像を描きます。文字の大きさは長さに合わせて決まり、長すぎる分は省略します。サイトが読むのは PNG か JPEG なので、部品から画像ファイルを作る必要があります。Next.js では、ページの横にファイルを 1 つ置きます。

```tsx nocheck
// app/beans/opengraph-image.tsx
import { ShareImage } from '@soroe/ui/react';
import { ImageResponse } from 'next/og';

export const alt = 'Coffee beans, roasted this morning';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    <ShareImage title="Coffee beans, roasted this morning" siteName="Example Shop" />,
    size,
  );
}
```

- このファイルを置くときは、`ShareTags` に `image` を渡しません。画像のタグは Next.js が書きます
- Next.js 以外では、[satori](https://github.com/vercel/satori) で部品を SVG にし、resvg などで PNG にします。satori は書体を持っていないので、使う書体を `fonts` に渡します。日本語のように、渡した書体に無い文字には、その文字を含む書体も要ります
- ブラウザーで撮ることもできます。`ShareImage` だけのページを 1200 × 630 の窓で開きます。ビルドのときに Playwright で撮る、などの方法があります
- `picture` で写真やページの画面を右側に置けます。`logo`、`accent`、`theme` で自分のサイトの見た目に合わせます
- 各サイトは一度読んだ画像を保存しています。画像を替えたら、`/beans.2.png` のようにアドレスも変えてください

<!-- props: ShareImage -->

## アプリの中のカード {#the-card-in-your-app}

`LinkCard` は渡された情報を描くだけで、問い合わせはしません。ブラウザーからほかのサイトのページは読めないことが多いので、アプリがサーバーで取りに行きます。待っている間は `loading` でカードの場所を取っておけます。その間もリンクは開けます。

```tsx file=src/Attached.tsx live=320
import { CloseIcon } from '@soroe/icons/react';
import { IconButton, LinkCard, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Attached() {
  const [isAttached, setIsAttached] = useState(true);
  return (
    <Stack>
      <LinkCard href="https://www.example.com/beans" loading />
      {isAttached && (
        <LinkCard
          href="https://www.example.com/roastery"
          title="How we roast"
          description="A morning in the roastery, from the first bag to the last."
          siteName="Example Shop"
          target="_blank"
          rel="nofollow ugc"
          actions={
            <IconButton
              icon={<CloseIcon />}
              label="Remove the preview"
              onClick={() => setIsAttached(false)}
            />
          }
        />
      )}
    </Stack>
  );
}
```

- ページは好きな名前を名乗れるので、アドレスのホスト名をカードにいつも出します
- 開けるのは、Web のアドレスと自分のサイトのパスだけです。スクリプトの入ったアドレスはリンクになりません
- 画像は相手のサイトから読み込みます。相手には見ている人の IP アドレスは伝わりますが、どのページで見ているかは伝わりません。IP アドレスも伝えたくないときは、自分のサーバーを通して画像を読み込みます
- アドレスは利用者が書いたものです。サーバーで取りに行く前に、社内のネットワークにつながるアドレスを断ってください。リダイレクトの先も同じように調べ、時間と大きさにも上限を付けます
- メッセージの下に置くときは、文の中のリンクを見つける [`ChatText`](./messaging.md) と一緒に使います

<!-- props: LinkCard -->

<!-- translated from: 63c7f4ee60db -->
