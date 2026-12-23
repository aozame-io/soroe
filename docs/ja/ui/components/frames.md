# フレーム {#frames}

## ページの中のページ {#a-page-inside-the-page}

`Frame` は自分のページの中に別のページを見せます。地図、動画、よそのサイトのフォーム、メール、利用者が書いたもののプレビューなどです。
中身は `<iframe>` で、sandbox に入った状態で始まり、頼んだ大きさになり、ページが遅いときや届かないときはそう伝えます。

```tsx file=src/Letter.tsx live
import { Frame } from '@soroe/ui/react';

const LETTER = `
  <body style="margin: 0; padding: 16px; font: 16px/1.6 system-ui, sans-serif; color: #1f2328; background: #fff">
    <h1 style="margin: 0 0 8px; font-size: 20px">Your order is on its way</h1>
    <p style="margin: 0">It left our warehouse this morning and should arrive on Friday.</p>
  </body>`;

export default function Letter() {
  return <Frame title="The letter about your order" html={LETTER} fit />;
}
```

- `title` はフレームの中身を読み上げソフトに伝える。必ず書く
- `src` はページのアドレス。`html` は文字列で持っている HTML で、独立したページになる。そのスタイルはアプリに届かず、スクリプトは動かず、
  アプリのページを読めない
- ページは画面に近づいたときに読み込まれる。`loading="eager"` にすると、アプリのページと一緒に読み込まれる

<!-- props: Frame -->

## フレームの大きさ {#the-size-of-a-frame}

フレームは中のページの大きさを知りません。次のどれかを書きます。

- `height`: ピクセルの数か、CSS の長さ
- `ratio`: 幅と高さの比率。動画や地図に使う。例: `ratio={16 / 9}`
- `fit`: 中のページと同じ高さにする。あとで高さが変わっても付いていく（文字の折り返し、遅れて届く画像や書体、開く部分など）。
  このとき `height` は、中のページが自分の高さを伝えるまでの高さになるので、アプリのページががたつかない。`minHeight` と
  `maxHeight` で範囲を決められる
- `pageWidth`: 中のページをレイアウトする幅。フレームのほうが狭い所では、ページを押し縮めずに小さく見せる。広いページの小さな写真の
  ようになる。上の 3 つのどれとも組み合わせられる

`fit` は、`html` と、sandbox を外した（`sandbox={false}`）アプリと同じオリジンのページでは、そのまま働きます。ほかのページは自分の高さを伝える必要があり、
`connectParent` を 1 回呼びます（[下の節](#calling-the-page-inside)）。どちらもしないページは渡した `height` のままです。

`fit` にできないことは次のとおりです。

- 自分をウィンドウいっぱいに伸ばすページ（`body { min-height: 100vh }`）は、フレームより低くならない。フレームは一緒に伸びるが、
  縮まない
- いつもウィンドウより少し高いページ（`min-height: 100vh` に余白を足したもの）は、フレームを際限なく伸ばそうとする。フレームは
  数回でそれに気づき、元の高さに戻って、そこで止まる
- 幅は合わせない。フレームの幅は置いた場所の幅になる
- 中のページが開くダイアログやメニューは、フレームの端で切れる。フレームに余裕を持たせるか、中のページからアプリのページに
  表示を頼む（[互いに呼ぶ](#calling-the-page-inside)）

## 中のページにできること {#what-the-page-inside-may-do}

中のページは [sandbox](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe#sandbox) の中にあります。
`sandbox` に、できることを並べます。

- `sandbox` を書かないと、**別のオリジン**のページは、そのページ自身としてスクリプトとフォームを動かす。自分の Cookie とストレージも
  使える（`allow-scripts`、`allow-same-origin`、`allow-forms`）。アプリのページを別のアドレスへ移す、ウィンドウを開く、
  ダウンロードを始める、`alert` のダイアログを出す、はできない
- `sandbox` を書かないと、**アプリと同じオリジン**のページはスクリプトとフォームを動かすが、そのページ自身としては動かない
  （`allow-scripts`、`allow-forms`）。信頼するページには `sandbox={false}` と書く
- `sandbox` を書かないと、`html` は何もできない。スクリプトもフォームも、ウィンドウを開くリンクも動かない
- `sandbox={['allow-scripts', 'allow-popups']}` のように書くと、並べたものだけが許される。`sandbox={false}` は sandbox を外す

```tsx file=src/Video.tsx
import { Frame } from '@soroe/ui/react';

export default function Video() {
  return (
    <Frame
      title="How to brew coffee"
      src="https://videos.example/embed/42"
      ratio={16 / 9}
      sandbox={['allow-scripts', 'allow-same-origin', 'allow-presentation', 'allow-popups']}
      allow="fullscreen; picture-in-picture"
    />
  );
}
```

sandbox がしないことが 2 つあります。

- **アプリと同じオリジン**のページが、そのページ自身としてスクリプトを動かせる（`allow-scripts` と `allow-same-origin` の両方が
  ある）と、アプリのページに手が届き、sandbox を外せる。そのため `Frame` は、並べて書かない限り、
  自分のページに `allow-same-origin` を付けない。自分で書いていない HTML を、この 2 つを両方許したフレームに入れてはいけない。
  サーバーはアプリのアドレスを知らないので、サーバーではホストのあるアドレス（`https://…`）を、自分のものでも別のオリジンと
  して扱う。自分のページのアドレスはホストを付けずに書く（`/help`）
- `allow-same-origin` の無い `allow-scripts` では、ページのオリジンに名前が無くなる。多くのページはこれでは動かない。ブラウザーが
  そのページの Cookie とストレージを断り、サーバーがどのオリジンにも許していなければ、ページ自身のスクリプトも断るため

`allow` はカメラや全画面のような端末の機能を渡し、`referrerPolicy` は相手のサイトにアプリのページの何を伝えるかを決めます。
どちらも `<iframe>` の属性です。

## 遅いページと、届かないページ {#slow-pages-and-pages-that-do-not-come}

ページが届くまでの間、フレームは少し待ってから「読み込み中」と出します。`timeout`（15 秒）を過ぎても届かないと、フレームは
そう伝え、もう一度試すボタンと、アドレスを新しいタブで開くリンクを出します。`fallback` でその言葉を替えられ、`timeout={0}` に
すると、いつまでも待ちます。

ブラウザーは、フレームが空のままだった理由をアプリのページに教えません。埋め込みを断るサイト（`X-Frame-Options` や、
Content-Security-Policy の `frame-ancestors`）は、アプリのページからは読み込めたように見え、利用者にはブラウザーのメッセージが
見えるか、何も見えません。ページが本当にあるとフレームに分かるのは、ページ自身がそう伝えたときだけです。`awaitLink` を付けると、
フレームは中のページが `connectParent` を呼ぶまで待ち、何も言ってこなければ、届かなかったページとして扱います。これには、
自分で直せるページが要ります。

`poster` を付けると、利用者がボタンを押すまで何も読み込みません。それまで、相手のサイトは訪問について何も知りません。

```tsx file=src/Map.tsx live
import { Frame } from '@soroe/ui/react';

const MAP = `
  <body style="margin: 0; display: grid; place-items: center; height: 100vh; font: 16px system-ui, sans-serif; background: #d7ebdd">
    The map would be here.
  </body>`;

export default function Map() {
  return <Frame title="the map" html={MAP} height={160} poster />;
}
```

`poster` にはボタンの後ろに見せる絵を渡します。`true` を渡すと、ボタンだけになります。

## 中のページを呼ぶ {#calling-the-page-inside}

オリジンの違う 2 つのページは互いに触れません。メッセージは送れますが、メッセージはどこからでも届くので、どちらの側も誰の話を
聞くかを確かめる必要があります。`useFrameLink` と `connectParent` がそれをします。それぞれのページは、相手が並べた関数を、自分の
`async` 関数のように呼べます。

外側のページ（アプリ）は次のように書きます。

```tsx file=src/Editor.tsx
import { Button, Frame, useFrameLink } from '@soroe/ui/react';
import { useState } from 'react';

/** What the page inside lets this page call. */
type Inside = { setTheme: (theme: 'light' | 'dark') => void; text: () => string };

export default function Editor() {
  const [saved, setSaved] = useState('');
  const link = useFrameLink<Inside>({
    // What the page inside may call here
    methods: { save: (text: string) => setSaved(text) },
    // Types are gone when the app runs: look at what really came
    accepts: (name, args) => name === 'save' && typeof args[0] === 'string',
  });
  return (
    <>
      <Button onClick={() => void link.remote.setTheme('dark')}>Dark</Button>
      <Button onClick={async () => setSaved(await link.remote.text())}>Read the text</Button>
      <Frame title="Editor" src="https://editor.example/embed" link={link} fit />
      <p>{saved}</p>
    </>
  );
}
```

中のページ（相手のサイト）は次のように書きます。`@soroe/ui/frame` には、フレームワークもスタイルも入っていません。

```ts file=src/embed.ts
import { connectParent } from '@soroe/ui/frame';

/** What the page around lets this page call. */
type Around = { save: (text: string) => void };

const field = document.querySelector('textarea');

const parent = connectParent<Around>({
  // Which sites may frame this page and call it
  origin: 'https://app.example',
  methods: {
    setTheme: (theme: 'light' | 'dark') => {
      document.documentElement.dataset['theme'] = theme;
    },
    text: () => field?.value ?? '',
  },
  accepts: (name, args) => name === 'text' || args[0] === 'light' || args[0] === 'dark',
});

field?.addEventListener('change', () => void parent.remote.save(field.value));
```

仕組みと、確かめていることは次のとおりです。

- 中のページが親にあいさつを送る。アプリのページはこのフレームのウィンドウから、`src` のオリジン（か、渡した `origin`）で届いた
  あいさつにだけ答え、2 つのページだけのチャンネルを渡す。中のページは親から、自分が並べたオリジンで届いたチャンネルだけを
  受け取る。ほかのウィンドウはこのチャンネルを使うことも読むこともできない
- 呼べるのは `methods` に書いた関数だけで、その名前でしか呼べない。`accepts` は、呼び出しを動かす前に 1 つずつ見て、`false` を
  返すと断る。スキーマのライブラリを使うなら、ここに入れる
- 引数と結果はコピーされる（`structuredClone`）。普通のデータ、日付、Map、型付き配列は送れる。関数と DOM の要素は送れない
- 呼び出しは、中のページがつながるのを待つ。`timeout`（10 秒）の間に答えが無いと、`code` が `timeout` の `FrameError` で
  失敗する。ほかの `code` は `closed`（中のページが読み込み直された）、`unknown`（その関数が無い）、`refused`（`accepts` が
  断った）、`failed`（関数が例外を投げた。相手に渡るのはメッセージだけ）。`isFrameError(error)` で、
  ほかのエラーと見分けられる
- 読み込み直された中のページは自分でつなぎ直す
- `connectParent` は、`fit` のためにページの高さも伝える。`height: false` で止められる

しないことは次のとおりです。

- 自分で直せないページに答えさせることはできない。相手のページが `connectParent` を呼ぶ必要がある
- `allow-same-origin` の無い sandbox のフレームには、確かめるオリジンが無い。このときアプリのページに分かるのは、答えがこの
  フレームのウィンドウから来たことだけで、中にどのサイトがあるかは分からない。そういうフレームには秘密のものを送らない
- どちらの側でも、`origin: '*'` はオリジンの確認を止める。並べた関数を誰が呼んでもよいページでだけ使う

`Frame` を使わないときは、`@soroe/ui/frame` の `connectFrame(iframe, options)` で、すでにページにある `<iframe>` と同じように
つなげます。

<!-- translated from: c4e3ce0bbc6e -->
