# 図のエディター {#diagram-editor}

`@soroe/diagram` は、Soroe UI の見た目の図のエディターです。図形を線でつないだ図を 1 ページか複数のページに描き、`.drawio` ファイルとして開いたり保存したりできます。独立したパッケージなので、図を使わないアプリには何も入りません。

> `@soroe/diagram` はまだ npm にありません。名前も変わるかもしれません。最初の版が出るまでは、リポジトリの `packages/diagram` にあります。

```sh
bun add @soroe/diagram @soroe/ui
```

```tsx file=src/Plan.tsx
import { DiagramEditor, newDiagram, writeDrawio } from '@soroe/diagram/react';

export default function Plan() {
  return (
    <DiagramEditor
      label="Sign-in flow"
      defaultDiagram={newDiagram('Sign in')}
      onSave={(diagram) => {
        void fetch('/plan.drawio', { method: 'PUT', body: writeDrawio(diagram) });
      }}
    />
  );
}
```

[カタログ](https://aozame-io.github.io/soroe/demo/ui/)では小さな流れ図を開いたもの、空のもの、表示だけのものを見られます。

## 開くと保存 {#opening-and-saving}

`readDrawio` でファイルを読み、`writeDrawio` でファイルの中身を作ります。その間、図は変化しない値です。編集すると新しい値ができ、`onChange` に渡ります。`onChange` が呼ばれるのは元に戻せる操作 1 つにつき 1 回で、ドラッグしている途中には呼ばれません。

```tsx file=src/OpenPlan.tsx
import { DiagramEditor, readDrawio, writeDrawio, type Diagram } from '@soroe/diagram/react';
import { useEffect, useState } from 'react';

export default function OpenPlan() {
  const [diagram, setDiagram] = useState<Diagram>();
  useEffect(() => {
    const open = async () => {
      const answer = await fetch('/plan.drawio');
      setDiagram(await readDrawio(await answer.text()));
    };
    void open();
  }, []);
  if (diagram === undefined) return <p>Loading…</p>;
  return (
    <DiagramEditor
      label="Sign-in flow"
      diagram={diagram}
      onChange={setDiagram}
      onSave={(now) => {
        void fetch('/plan.drawio', { method: 'PUT', body: writeDrawio(now) });
      }}
    />
  );
}
```

`onSave` は、図の上での Ctrl+S（⌘S）と「ファイル」メニューの「保存」で呼ばれます。同じメニューから、端末のファイルを開いたり、図を `.drawio` で、ページを SVG でダウンロードしたりできます。ダウンロードするファイルの名前は `name` で決めます。

`readDrawio` が読めるのは、`.drawio` ファイル（ページが圧縮されていてもよい）、1 ページだけのもの（`<mxGraphModel>`）、図のデータを含む SVG です。それ以外を渡すと `DiagramError` を投げます。

## ファイルに残るもの {#what-is-kept-in-a-file}

このエディターが知らないものは、ファイルにそのまま残ります。編集せずに保存すると同じ要素と属性に戻り、編集するとその対象だけが変わります。

次のものは、元のソフトとは見た目が変わります。

- クラウドサービスのアイコンのようなライブラリの図形は、文字の入った長方形で描く
- 画像はファイルの中に入っていれば表示する。リンクだけの画像は取りに行かない
- 1 語だけ太字にするなど、途中で見た目が変わる文字は、ここで編集すると 1 つの見た目になる
- 手書き風の図形と数式は、ふつうの図形と文字で描く

## マウス {#with-a-mouse}

| したいこと           | 操作                                                                 |
| -------------------- | -------------------------------------------------------------------- |
| 図形を足す           | 一覧の図形を押すか、置きたい場所までドラッグする                     |
| 図形をつなぐ         | 片方を選び、横に出る矢印からもう片方までドラッグする                 |
| つながった図形を足す | 図形の横に出る矢印を押す                                             |
| 図形や線に文字を書く | ダブルクリックする。Esc か、ほかの場所を押すと終わる                 |
| テキストを足す       | 何もない場所をダブルクリックする                                     |
| いくつか選ぶ         | 囲むようにドラッグするか、Shift を押しながら選ぶ                     |
| コピーを動かす       | Alt を押しながらドラッグする                                         |
| 縦か横だけに動かす   | Shift を押しながらドラッグする                                       |
| 自由な位置に動かす   | Ctrl か ⌘ を押しながらドラッグする。グリッドにもガイド線にも合わない |
| 縦横の比を保つ       | Shift を押しながら角をドラッグする。Alt も押すと中心の位置が保たれる |
| 表示位置を動かす     | ホイール、中ボタン、または Space を押しながらドラッグする            |
| 拡大・縮小する       | Ctrl か ⌘ とホイール、またはピンチ。ポインターの下の場所は動かない   |

図形につないだ線は図形について動き、つないだ 2 つの図形をよけて通ります。辺の中央の近くで離すと、線の端はそこに固定されます。図形のない場所で離すと、そこが線の端になります。

ドラッグしている図形は、端や中央がほかの図形とそろう所で止まります。どの図形とそろったかはガイド線で分かります。

タッチ画面ではタップで選び、選んだものをドラッグで動かします。それ以外の場所を 1 本の指で動かすと表示位置が動き、2 本の指で拡大・縮小できます。

## 図形の一覧 {#the-list-of-shapes}

図形の一覧は基本、コンテナー、フローチャート、UML、矢印の 5 種類に分かれています。上の「図形を探す」では、すべての種類から名前で探せます。「判断」や「データベース」のような用途の言葉でも、英語の名前でも見つかります。

クラスは見出し、フィールドの行、メソッドの行を入れたコンテナーとして置かれます。行はどれも普通の文字なので、ダブルクリックで書き換えられます。フィールドを増やすときは行をコピーします。

シーケンス図を描くときは、ライフラインを横に並べ、点線どうしを線でつなぎます。線の端は離した高さに固定され、ライフラインを動かすと一緒に動きます。

## 線を曲げる {#bending-a-line}

線を選ぶと、つかめる点が線の上に出ます。直角の線では、途中の点をドラッグするとその部分が横や縦にずれます。直線では、途中の点をドラッグした所に角ができます。角をまっすぐな位置まで戻すと、その角は消えます。文字の下の点をドラッグすると、文字を線に沿って動かしたり、線の横に離したりできます。

書式のパネルの「線の通り道」では、マウスを使わずに同じことができます。角の位置を数字で変えられ、角を足すボタン、線の向きを逆にするボタン、通り道を自動に戻すボタンもあります。

## 整列とグループとレイヤー {#lining-up-groups-and-layers}

2 つ以上選ぶと、書式のパネルの上に並ぶボタンで端や中央の位置と大きさをそろえられます。3 つ以上なら間隔も等しくできます。位置は選んだもの全体の外側の端を基準にそろえ、大きさは一番大きいものに合わせます。

「順番とグループ」のメニューで、グループにしたり解除したりできます。グループの中の図形を押すとグループ全体が選ばれ、もう 1 回押すとその図形が選ばれます。同じメニューで、選んだものをロックできます。ロックしたものは見えたままで、「すべてのロックを解除」を選ぶまで選ぶことも動かすこともできません。

何も選んでいないときは、書式のパネルにページのレイヤーが並びます。新しく足したものは、印の付いたレイヤーに入ります。レイヤーは隠したり、ロックしたり、名前を付けたり、前後を入れ替えたりできます。削除すると、そのレイヤーにあるものもすべて消えます。何か選んでいるときは、同じパネルで別のレイヤーに移せます。

## コンテナー {#containers}

コンテナーは見出しの下に図形を入れておく枠です。たとえば、業務の流れを担当ごとに分けるレーンや、システムの部品をまとめる枠に使えます。図形の一覧には、見出しが上にあるものと左にあるものがあります。ほかの図形も書式のパネルの「図形を入れられる」でコンテナーになります。

図形をコンテナーの上までドラッグすると、中に入ることを示す枠線が出ます。コンテナーの外で離すと、図形は外に出ます。コンテナーに入れた図形はコンテナーと一緒に移動、コピー、削除されます。コンテナーを動かすときは見出しをつかみます。見出し以外の部分は中の図形を操作するための場所です。

見出しにある印を押すと、コンテナーを見出しだけに折りたたんだり、元に戻したりできます。折りたたんでいる間、中の図形につながる線はコンテナーにつながって見えます。

マウスを使わないときは、図形を選び、書式のパネルの「入っている所」でコンテナーを選びます。このパネルではコンテナーを折りたたむほか、見出しの位置と大きさ、見出し以外の部分の色を変えられます。コンテナーの大きさは中の図形に合わせて変わらないので、場所が足りないときは自分で広げてください。

## 画像 {#pictures}

画像を入れるには、画像を貼り付けるか、ファイルを図の上にドロップするか、図形の一覧の「ファイルの画像」から選びます。表示できる形式は PNG、JPEG、GIF、WebP、AVIF、SVG です。400 ピクセルより大きい画像はページの上では縮めて表示します。ファイルには元の画像がそのまま入るので、大きい画像を入れるとファイルも大きくなります。画像に書いた文字は画像の下に出ます。

## 自分で作った図形 {#shapes-of-your-own}

図形の一覧の下にある「マイ図形」に、よく使うものを登録できます。ページの上で選んでから、プラスのボタンを押します。複数の図形をまとめて選べば、間の線も一緒に登録されます。登録したものはほかの図形と同じように、押すかドラッグしてページに置きます。隣のメニューではライブラリのファイルを開いたりダウンロードしたりできます。diagrams.net が図形を保存する `.xml` ファイルと同じ形式です。

登録した図形は、アプリが保存しなければページを閉じたときに消えます。保存するには次のように書きます。

```tsx file=src/OwnShapes.tsx
import { DiagramEditor, type OwnShape } from '@soroe/diagram/react';
import { useState } from 'react';

const KEY = 'my-shapes';
const saved = (): OwnShape[] => JSON.parse(localStorage.getItem(KEY) ?? '[]') as OwnShape[];

export default function OwnShapes() {
  const [shapes, setShapes] = useState<readonly OwnShape[]>(saved);
  return (
    <DiagramEditor
      label="Sign-in flow"
      ownShapes={shapes}
      onOwnShapesChange={(next) => {
        localStorage.setItem(KEY, JSON.stringify(next));
        setShapes(next);
      }}
    />
  );
}
```

アプリやスクリプトでライブラリのファイルを読み書きするときは、`readLibrary` と `writeLibrary` を使います。

## 探すと見渡す {#finding-your-way}

図の上で Ctrl+F を押すか「文字を探す」を押すと、すべてのページの文字を、大文字と小文字を区別せずに探せます。Enter で次へ、Shift+Enter で前へ移り、Esc で検索を閉じます。隠したものとロックしたものは見つかりません。

「全体図」を押すと、ページ全体が隅に小さく出て、いま見えている範囲が枠で示されます。全体図の中を押すかドラッグすると、表示位置が動きます。

## キーボード {#the-keyboard}

ページにあるものはすべてキーボードで選べ、動かせます。Tab で図に移れます。

| キー                       | 動作                                                             |
| -------------------------- | ---------------------------------------------------------------- |
| Enter                      | 最初の図形を選ぶ。選んだあとは、その図形に文字を書く             |
| Tab、Shift+Tab             | 次へ、前へ。最後の次は、図の外へ移る                             |
| 矢印キー                   | グリッド 1 つ分動かす。Shift を押すと 1 ずつ                     |
| Alt+Shift+矢印キー         | その向きに、線でつながった図形を足す                             |
| F2、または文字のキー       | 選んだ図形に文字を書く                                           |
| Ctrl+Enter、Esc            | 文字を書き終える。Esc はドラッグの取り消しと、選択の解除にも使う |
| Delete、Backspace          | 選んだものと、そこにつながる線を消す                             |
| Ctrl+Z、Ctrl+Shift+Z       | 元に戻す、やり直す                                               |
| Ctrl+C、Ctrl+X、Ctrl+V     | コピー、切り取り、貼り付け                                       |
| Ctrl+D、Ctrl+A             | 複製、すべて選択                                                 |
| Ctrl+Shift+F、Ctrl+Shift+B | 最前面へ、最背面へ                                               |
| Ctrl+G、Ctrl+Shift+U       | グループにする、グループを解除                                   |
| Ctrl+L                     | 選んだものをロック                                               |
| Ctrl+F                     | 文字を探す                                                       |
| Shift+1                    | 全体を表示                                                       |

Mac では Ctrl の代わりに ⌘ を使います。Ctrl と組み合わせるキーはエディターのボタンにフォーカスがあるときも使えます。日本語や中国語の入力では、Enter か F2 で書き始めてください。文字のキーで書き始めると、最初の 1 文字は入力ソフトを通りません。コピーしたものは `.drawio` ファイルの文字列としてクリップボードに入ります。

スクリーンリーダーは選んだものの種類と文字、全体の何番目かを読み上げます。

## 表示だけにする {#to-look-at-only}

`readOnly` を付けると、拡大・縮小、全体図、検索、ページの切り替え、ダウンロードだけができます。

```tsx file=src/Shown.tsx
import { DiagramEditor, type Diagram } from '@soroe/diagram/react';

export default function Shown({ diagram }: { diagram: Diagram }) {
  return <DiagramEditor label="Sign-in flow" diagram={diagram} readOnly />;
}
```

## エディターなしで絵にする {#a-picture-without-the-editor}

`drawSvg` はページを SVG ファイルの文字列にします。サーバーでも動きます。サーバーには文字の幅を測るフォントがないので、幅は見積もりになります。自分の関数で測るときは `measure` に渡します。

```ts file=picture.ts
import { drawSvg, readDrawio } from '@soroe/diagram/react';

const drawing = await readDrawio(await Bun.file('plan.drawio').text());
await Bun.write('plan.svg', drawSvg(drawing, { page: 0, margin: 20 }));
```

## 大きさと言葉とテーマ {#size-words-and-theme}

エディターの高さは 640 ピクセルで、`className` で変えられます。幅が 720 ピクセルより狭いと、図形の一覧と書式のパネルは図の上に重なり、最初は閉じています。

言葉は `UiProvider` に合わせて、英語、日本語、中国語になります。エディター 1 つだけの言語は `locale` で決め、言葉を 1 つずつ変えるときは `words={{ save: 'Publish' }}` のように書きます。パネルはテーマに合わせて変わります。図の色はファイルの色なので、ページはダークテーマでも白のままです。

## 大きな図 {#large-drawings}

図形と線が合わせて 300 個以上あると、見えている所とそのまわりのものだけをページに置きます。残りは表示がそこに近づくと置かれます。全体図、検索、保存したファイルには、いつもすべてが入っています。自分のテストで図形の要素を探すときは、先にその図形が見える所まで表示を動かしてください。

## サーバーで描くとき {#on-a-server}

バンドラーでアプリを作ると、スタイルはエディターと一緒に入ります。CSS をまとめるバンドラーを使わず、hono/jsx がサーバーで描くページには、`<DiagramStyles />` を 1 回置きます。ビルドしないページでは `@soroe/ui/styles.css` のあとに `@soroe/diagram/styles.css` を読み込みます。

## まだないもの {#not-here-yet}

ほかの図形をよける線、クラウドサービスのアイコン、PNG と PDF、共同編集はまだありません。

## Props {#props}

<!-- props: DiagramEditorProps -->

<!-- translated from: 4e1611cc095d -->
