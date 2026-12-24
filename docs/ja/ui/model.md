# 3D モデルビューアー {#3d-model-viewer}

`@soroe/model` は 3D モデルを Soroe UI の見た目で表示します。手でも、キーボードでも、ボタンでも、モデルを回し、動かし、近くから見られます。
Soroe UI とは別のパッケージなので、3D を使わないアプリには何も入りません。

> `@soroe/model` はまだ npm にありません。名前を登録したあとの最初の版から入ります。それまではリポジトリの
> `packages/model` にあります。

```sh
bun add @soroe/model @soroe/ui three
```

```tsx file=src/Chair.tsx
import { ModelViewer } from '@soroe/model/react';

export default function Chair() {
  return <ModelViewer src="/models/chair.glb" label="A wooden chair" />;
}
```

モデルを読んで描くのは [three.js](https://threejs.org/)（`three`、MIT）です。three.js は `@soroe/model` の中には入っていません。`@soroe/model` と並べてインストールし、好きなときに更新できます。
three.js が読み込まれるのは、アプリの起動時ではなく最初のモデルが現れたときです。大きさは圧縮後のスクリプトで約 170 kB です。

ビューアーの高さは 480 ピクセルで、`className` で変えられます。[カタログ](https://aozame-io.github.io/soroe/demo/ui/)では、羽根が回る風車、印刷用の部品、点の集まりを試せます。

## 形式 {#formats}

| 形式           | 表示するもの                                                                            |
| -------------- | --------------------------------------------------------------------------------------- |
| `.glb` `.gltf` | glTF 2.0 の素材、テクスチャ、アニメーション。Web で使うならこの形式が最適です           |
| `.vrm`         | アバターの人物。VRM 1.0 と 0.x に対応しています。詳しくは[アバター](#avatars)にあります |
| `.stl`         | 形だけを灰色で表示します                                                                |
| `.obj`         | 形だけを灰色で表示します。色は別のファイル（`.mtl`）にあり、読みません                  |
| `.ply`         | 形、または点の集まり。点に付いた色も表示します                                          |
| `.3mf`         | 形と色                                                                                  |

形式は名前ではなくファイルの中身で見分けます。`src` にはアドレスか、ファイルのバイト列を渡します。バイト列は `Blob`（利用者が選んだ `File` など）、`ArrayBuffer`、`Uint8Array` のどれかです。
ファイルが同じあいだは同じオブジェクトを渡してください。新しいオブジェクトを渡すと、ファイルを開き直します。作り直してもよいのは同じアドレスの `URL` と、同じメモリーを見る `Uint8Array` だけです。

STL と 3MF は z が上、ほかの形式は y が上です。書き出すソフトの習慣に合わせています。横倒しになるモデルには `up` を渡してください。

## 手とキーボードでの操作 {#with-a-hand-with-the-keyboard}

| すること             | 手                                           | キー                       | ボタン             |
| -------------------- | -------------------------------------------- | -------------------------- | ------------------ |
| 回す                 | ドラッグ、または 1 本の指                    | 矢印キー                   | 左へ回す、右へ回す |
| 近づける、離す       | ホイール、ピンチ、2 本の指                   | `+` と `-`                 | 拡大、縮小         |
| 動かす               | Shift を押しながら、または右ボタンでドラッグ | Shift を押しながら矢印キー |                    |
| ある場所を中心に見る | その場所を 2 回押す                          |                            |                    |
| 決まった向きから見る |                                              | Home で最初の向き          | 見る向きの一覧     |

モデルは画像と同じようにページのスクロールを妨げません。ホイールと、上下に動く指は、モデルを一度押すか Tab で選ぶまではページを動かします。

ファイルの中のアニメーションはボタンで始まり、ボタンで止まります。自分から動くのは VRM の人物だけで、一時停止のボタンで止まります。端末で動きを減らす設定にしている人には、再生のボタンを押すまで人物を動かさず、別の向きへ滑らかに移る動きも出しません。

## 絵が見えない人のために {#for-those-who-do-not-see-the-picture}

モデルの絵は読み上げソフトに何も伝えません。そのため `label` には、3D モデルであることではなく、何のモデルかを書いてください。モデルを回すたびに、ビューアーは今どこから見ているかを伝えます（「右前、やや上から」）。
バーの最後のボタンで出る詳細は文字です。形式、大きさ、三角形と点の数がわかります。

店の商品のように形そのものが大事なときは、ページの文章でも説明してください。

## アバター {#avatars}

VRM は人物のための glTF で、配信、ゲーム、会議などのキャラクターに使われます。ファイルはそのままでも開けますが、人物は両腕を横に広げて立ったままです。
人物を動かすには、[`@pixiv/three-vrm`](https://github.com/pixiv/three-vrm)（MIT）をインストールして `vrm` に渡します。

```sh
bun add @pixiv/three-vrm
```

```tsx file=src/Avatar.tsx
import { ModelViewer } from '@soroe/model/react';

export default function Avatar() {
  return (
    <ModelViewer
      src="/models/mina.vrm"
      label="Mina, a girl with purple hair"
      vrm={() => import('@pixiv/three-vrm')}
    />
  );
}
```

- 人物は腕を下ろし、呼吸とまばたきをします。髪や服も揺れます。一時停止のボタンを押すと全部止まります。スクロールしてビューアーが見えなくなったあいだも止まります
- バーの表情の一覧で、喜びや驚きなど、ファイルに入っている表情を選べます
- 詳細には、アバターの作者と利用条件が出ます。使える人、商用利用、改変、再配布などです。ファイルに書かれた内容を表示するだけで、守られているかをビューアーは調べません。ほかの人のアバターを見せる前に読んでください

`vrm` の関数は、最初の VRM を開くときに呼ばれます。VRM の無いページではライブラリを読み込みません。大きさは圧縮後のスクリプトで約 38 kB です。
関数は上の例のとおりに書いてください。そう書くと、バンドラーがライブラリを別のファイルに分けます。

モーション（`.vrma`）と、カメラを追う視線にはまだ対応していません。

## コメント {#comments}

`comments` を渡すと、モデルの上の場所にコメントを付けられます。コメントを保存するのはアプリです。詳しくは[ファイルへのコメント](./components/comments.md)にあります。
一覧のプラスのボタンを押してから、モデルの上の場所を押します。キーボードなら、Enter で画面の中央に付けられます。場所を決めずに、今見ている向きにコメントするボタンもあります。

```tsx file=src/Reviewed.tsx
import { ModelViewer, type ModelPlace } from '@soroe/model/react';
import type { CommentThread } from '@soroe/ui/react';
import { useState } from 'react';

export default function Reviewed() {
  const [threads, setThreads] = useState<CommentThread<ModelPlace>[]>([]);
  return (
    <ModelViewer
      src="/models/bracket.stl"
      label="A bracket"
      comments={{
        threads,
        onAdd: (text, place) => {
          const id = crypto.randomUUID();
          setThreads((all) => [...all, { id, place, entries: [{ id, name: 'You', text }] }]);
        },
      }}
    />
  );
}
```

- モデルを回しても、印は付けた場所から動きません。モデルの裏側に回った印は薄くなります
- `place` はただのデータです。ファイルの中の座標 `point` と、付けたときのカメラ `camera` が入ります。一覧でコメントを選ぶと、そのカメラに戻ります
- 新しいファイルに替えても、座標は変わりません。そこにモデルの面が無くなったときは、コメントを一覧に残し、付けた部分が今のファイルに無いことを表示します。アニメーションのあるファイルとアバターでは面の有無を判定できないので、印は元の座標に残ります
- アニメーションで部品が動いても、印は付いていきません

## 自分で決めるカメラ {#a-camera-of-your-own}

`view` には向きの名前か、カメラを渡します。名前は `corner`（最初の向き。アバターでは `front`）、`front`、`back`、`left`、`right`、`top`、`bottom` です。`view` が変わると、ビューアーはそこへ移ります。

```tsx file=src/Views.tsx
import { ModelViewer, type ModelCamera } from '@soroe/model/react';
import { Button } from '@soroe/ui/react';
import { useState } from 'react';

const HINGE: ModelCamera = { turn: 60, tilt: 10, distance: 0.3, target: [0.4, 0.2, 0] };

export default function Views() {
  const [view, setView] = useState<ModelCamera | 'front'>('front');
  return (
    <>
      <Button onClick={() => setView(HINGE)}>Show the hinge</Button>
      <ModelViewer src="/models/door.glb" label="A door" view={view} />
    </>
  );
}
```

- `turn` はモデルのまわりの角度です。0 が正面、90 が右側です
- `tilt` は上下の角度です。90 で真上から見下ろします
- `distance` はモデル全体がちょうど収まるときに 1 で、近づくほど小さくなります。範囲は 0.05 から 6 です
- `target` はカメラが見る場所です。モデルの中心から測り、対角線の半分が 1 です

どの数もモデルや画面の大きさに左右されないので、保存しておけます。−90 度より下や、モデルから遠く離れた場所のようにありえないカメラは、一番近いありえるカメラに直します。

## 圧縮したモデル {#compressed-models}

meshopt で圧縮した glTF はそのまま開けます。Draco で圧縮した glTF には three.js の展開用のファイルをアプリから配ります。

```sh
mkdir -p public/three
cp -r node_modules/three/examples/jsm/libs/draco public/three/
```

```tsx file=src/Packed.tsx
import { ModelViewer } from '@soroe/model/react';

export default function Packed() {
  return <ModelViewer src="/models/house.glb" label="A house" assets="/three/" />;
}
```

`three` を更新したら、もう一度コピーしてください。KTX2 のテクスチャは表示できません。

## ほかの人が作ったモデル {#models-from-other-people}

モデルの中身は形と絵と数で、実行されるものはありません。それでも、知っておくとよいことが 3 つあります。

- glTF はテクスチャなどほかのファイルを名指しできます。ビューアーがそれを取りに行くのは、モデルと同じサイトだけです。誰かが送ってきたモデルが、ブラウザーに別のサイトを呼ばせることはできません。バイト列で渡す `.gltf` は、必要なものが全部中に入っている必要があります。`.glb` はふつう全部入っています
- 小さなファイルでも、同じ部品を 100 万回描くような重い処理を求められます。三角形が 2,000 万個、部品が 10 万個、絵が 2 GB のどれかを超えるモデルは開かず、`large` と伝えます
- モデルはページの上で読みます。とても大きなモデルを開くあいだは、ページが止まります。ほかの人がアップロードするファイルは、大きさを確かめてください

## ファイルのプレビューで開く {#in-a-file-preview}

`modelFiles` を使うと、[`FilePreview`](./components/files.md#with-viewers) で 50 MB までのモデルを開けます。

```tsx file=src/Files.tsx
import { modelFiles } from '@soroe/model/react';
import { FilePreview, fontFiles, type FileItem } from '@soroe/ui/react';

type Props = { files: FileItem[]; open: string | undefined; onOpen: (id?: string) => void };

export default function Files({ files, open, onOpen }: Props) {
  return (
    <FilePreview
      items={files}
      current={open}
      onCurrent={onOpen}
      viewers={[modelFiles, fontFiles]}
      source={(file) => `/files/${file.id}`}
    />
  );
}
```

## 読み込みと失敗 {#loading-and-failures}

`onLoad` には、モデルの大きさ、三角形の数、アニメーションが渡されます。モデルを表示できないとき、ビューアーは理由を表示し、`onError` でアプリに知らせます。`error.kind` は次のどれかです。

| `kind`       | 理由                                                                                      |
| ------------ | ----------------------------------------------------------------------------------------- |
| `missing`    | アドレスが 404 か 410 を返した                                                            |
| `network`    | ファイルを取れなかった                                                                    |
| `invalid`    | どの形式のモデルでもない、または壊れている                                                |
| `parts`      | 必要なほかのファイルが無い、または別のサイトにある                                        |
| `compressed` | `assets` なしの Draco、または KTX2                                                        |
| `large`      | ページで扱える量を超えている                                                              |
| `engine`     | three.js か `vrm` で渡すライブラリを読み込めなかった、またはブラウザーで WebGL が使えない |
| `unknown`    | そのほか                                                                                  |

## 言葉と言語 {#words-and-language}

言葉は `UiProvider` に合わせて英語、日本語、中国語になります。`locale` は 1 つのビューアーの言語を決め、`words` は言葉を 1 つずつ置き換えます。例: `words={{ details: 'About it' }}`

## サーバーで描くとき {#on-a-server}

バンドラーでアプリを作る場合、スタイルはビューアーと一緒に入ります。CSS を扱うバンドラーなしで hono/jsx がサーバーで描くページには、`<ModelStyles />` を 1 つ置いてください。
ビルドをしないページでは、`@soroe/ui/styles.css` のあとに `@soroe/model/styles.css` を読み込みます。

## まだ無いもの {#not-here-yet}

長さの計測、断面の表示、影、AR、FBX と USDZ には対応していません。

## Props {#props}

<!-- props: ModelViewerProps -->

<!-- translated from: c282f4e0c8ed -->
