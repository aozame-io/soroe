# 道まで見られる地図

`@soroe/street-map` は、道が見えるまで拡大できる地図を Soroe UI の見た目で表示します。ピンと吹き出し、近くにあるピンのまとめ、使っている人の現在地、場所を尋ねる欄があります。別のパッケージなので、地図を使わないアプリには入りません。国ごとに色を塗る世界地図には [`@soroe/maps`](./maps.md) を使います。

> `@soroe/street-map` はまだ npm にありません。名前を登録したあとの最初の版から入ります。それまではリポジトリの
> `packages/street-map` にあります。

```sh
bun add @soroe/street-map @soroe/ui maplibre-gl
```

```tsx file=src/Shops.tsx
import { StreetMap } from '@soroe/street-map/react';

const map = { tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' };
const shops = [
  {
    id: 'station',
    title: 'Station shop',
    text: 'Open until 9 pm',
    latitude: 35.6812,
    longitude: 139.7671,
  },
  {
    id: 'park',
    title: 'Park shop',
    text: 'Closed on Mondays',
    latitude: 35.6852,
    longitude: 139.7528,
  },
];

export default function Shops() {
  return <StreetMap label="Our shops" map={map} pins={shops} />;
}
```

地図を描くのは [MapLibre GL JS](https://maplibre.org/)（`maplibre-gl`、BSD-3-Clause）です。MapLibre は `@soroe/street-map` の中には入っていません。`@soroe/street-map` と並べてインストールし、好きなときに更新できます。MapLibre が読み込まれるのは、アプリの起動時ではなく最初の地図が現れたときです。

[カタログ](https://aozame-io.github.io/soroe/demo/ui/)では、架空の町の地図で動きを試せます。

## 地図の提供元 {#where-the-map-comes-from}

どこの地図を使うかは `map` で決めます。既定の提供元はありません。書いた場所のほかからは何も読み込みません。地図を配るサーバーには、見ている人の IP アドレスとブラウザーの種類が伝わります。

| `map`                                    | 中身                                                                                             |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `{ tiles: 'https://…/{z}/{x}/{y}.png' }` | 並べて表示する画像。ほかの設定は要らない                                                         |
| `{ style: 'https://…/style.json' }`      | 端末の上で描く線、面、文字。どの大きさでもくっきり見える。[`worker`](#a-map-with-a-style) が要る |

次の 4 つは、2026 年 12 月に提供元のページで確かめた内容です。条件は変わるので、公開する前にもう一度読んでください。

| 提供元                                              | キー | 向いている使い方                       | 注意                                     |
| --------------------------------------------------- | ---- | -------------------------------------- | ---------------------------------------- |
| [OpenStreetMap のタイル](#openstreetmaps-own-tiles) | 不要 | 試すとき、小さなアプリ                 | 大量に使うと予告なく止められることがある |
| [OpenFreeMap](#openfreemap)                         | 不要 | 稼働の保証がなくてもよい公開中のアプリ | 動き続ける保証はない                     |
| [地理院タイル](#gsi-tiles-japan)                    | 不要 | 日本の地図                             | 道の見える細かさは日本だけ               |
| [自分で置く PMTiles](#your-own-pmtiles)             | 不要 | ほかのサービスに頼らないアプリ         | ファイルを置く。世界全体で 120 GB        |

地図を売っている会社からも、同じ 2 種類のアドレスをキー付きでもらえます。このキーは誰でも読めるので、自分のサイトだけで使えるように設定してください。

### OpenStreetMap のタイル {#openstreetmaps-own-tiles}

`https://tile.openstreetmap.org/{z}/{x}/{y}.png` は、OpenStreetMap Foundation が寄付とボランティアで動かしています。[利用の決まり](https://operations.osmfoundation.org/policies/tiles/)は収益のあるアプリを禁じていませんが、何も保証していません。大量に使うアプリは予告なく止められることがあります。ほかに次のことも求めています。

- 提供元を地図の上の見える所に表示する。これは地図が自動で行う。
- どのサイトからの要求かをブラウザーが伝える。`Referrer-Policy: no-referrer` を付けたページは伝えないので、断られる。
- 先にまとめて読み込んだり、ネットワークなしで使うために保存したりしない。

### OpenFreeMap {#openfreemap}

[OpenFreeMap](https://openfreemap.org/) は OpenStreetMap のデータをスタイルの形で配っています。キーは要らず、要求の数に上限はなく、収益のあるアプリでも使えます。[利用規約](https://openfreemap.org/tos/)には、いつでも終わる可能性があると書かれています。自分のサーバーで動かすこともできます。

```tsx file=src/Open.tsx
import { StreetMap } from '@soroe/street-map/react';

const map = { style: 'https://tiles.openfreemap.org/styles/liberty' };

export default function Open() {
  return (
    <StreetMap
      label="Around the station"
      map={map}
      worker="/maplibre/maplibre-gl-worker.mjs"
      center={{ latitude: 35.6812, longitude: 139.7671 }}
      zoom={15}
    />
  );
}
```

### 地理院タイル（日本） {#gsi-tiles-japan}

国土地理院は日本の地図をタイルで配っています。サイトやアプリがその場で読み込んで表示するだけなら[申請は要りません](https://www.gsi.go.jp/LAW/2930-qa.html)。必要なのは出典の表示と、[タイルの一覧](https://maps.gsi.go.jp/development/ichiran.html)へのリンクです。`credit` に書くと、OpenStreetMap の代わりに表示されます。

```tsx file=src/Japan.tsx
import { StreetMap } from '@soroe/street-map/react';

const map = {
  tiles: 'https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png',
  maxZoom: 18,
  credit: { text: '地理院タイル', href: 'https://maps.gsi.go.jp/development/ichiran.html' },
};

export default function Japan() {
  return (
    <StreetMap label="Our office" map={map} center={{ latitude: 35.6812, longitude: 139.7671 }} />
  );
}
```

### 自分で置く PMTiles {#your-own-pmtiles}

[Protomaps](https://docs.protomaps.com/basemaps/downloads) は OpenStreetMap のデータを 1 つのファイル（`.pmtiles`）で配っています。範囲を指定した要求に答えられる置き場なら、どこからでも配れます。タイル用のサーバーは要りません。世界全体で約 120 GB あり、必要な地域だけを専用の道具で切り出せます。ファイルは自分の置き場にコピーしてください。Protomaps のファイルへ直接リンクすることは勧められていません。

MapLibre は `pmtiles` パッケージを使ってこのファイルを読みます。アプリが始まる所で 1 回だけ設定します。

```ts nocheck
import { addProtocol } from 'maplibre-gl';
import { Protocol } from 'pmtiles';

addProtocol('pmtiles', new Protocol().tile);
```

スタイルに書くアドレスは `pmtiles://https://example.com/japan.pmtiles` の形になります。このファイルに合う[スタイル](https://docs.protomaps.com/basemaps/maplibre)も Protomaps が用意しています。

### 国境と地名 {#borders-and-names-of-places}

国境をどこに引くか、線を描くか、地名をどう書くかは、読み込む地図の作り手が決めています。複数の国が領有を主張している地域も含めて、提供元によって違います。Soroe UI は渡された地図をそのまま描き、どの立場も取りません。提供元を選ぶ前に、読む人にとって大事な地域を確かめてください。

## 提供元の表示 {#whom-the-map-is-from}

提供元はいつも地図の隅にリンク付きで表示されます。消す設定はなく、小さい画面でも隠れません。[OpenStreetMap](https://osmfoundation.org/wiki/Attribution) をはじめ、地図データのライセンスが表示を求めているためです。

- `tiles` では `© OpenStreetMap` か、`credit` に書いた名前が出ます。
- `style` では、`credit` に書いた名前のあとに、スタイルに書かれた提供元が出ます。どちらにも無ければ `© OpenStreetMap` が出ます。

`credit` には 1 つでも複数でも書けます。書き方は `credit: [{ text: 'City of Kyoto' }, { text: '© OpenStreetMap', href: '…' }]` です。

## スタイルで描く地図 {#a-map-with-a-style}

MapLibre はスタイルのデータをワーカーで読みます。ワーカーはアプリが配るスクリプトです。無くても `tiles` の地図は動きますが、`style` の地図は動きません。

```sh
mkdir -p public/maplibre
cp node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs public/maplibre/
```

そのアドレスを `worker="/maplibre/maplibre-gl-worker.mjs"` のように渡します。`maplibre-gl` と同じ版でなければならないので、更新したらコピーし直してください。MapLibre が持つワーカーのアドレスは 1 ページに 1 つです。アプリが MapLibre を直接使っている場合も、同じワーカーを使います。

地図を傾けるスタイルや地球儀として描くスタイルも、平らにして描きます。ピンを正しい場所に立てるためです。

## ダークテーマ {#the-dark-theme}

`darkMap` には、ダークテーマのときに使う地図を `map` と同じ形で渡します。Soroe UI のほかの部品と同じく、ページのテーマに従って切り替わります。渡さないと地図はそのままで、ピンとボタンだけが暗くなります。スタイルの提供元の多くには暗いスタイルがあります。画像のタイルにはほとんどありません。

## 最初に見える範囲 {#where-the-map-opens}

`center` を渡さないと、すべてのピンが見える範囲になります。`center` と `zoom` を渡すと、そこから始まります。`zoom` は `0` で世界全体、`10` くらいで 1 つの都市、`16` で道が数本見えます。アプリがあとから変えると、地図がそこへ移動します。あとから届いたピンも、人が地図を動かすまでは見える範囲に入ります。

`onMove` は、地図が止まった場所と端の緯度と経度を伝えます。その範囲の場所をサーバーに問い合わせるときに使えます。

地図の高さは 400 ピクセルです。変えるときは `className` で指定します。

## ピン {#pins}

ピンには `id`、`title`、`latitude`、`longitude` があります。押すと吹き出しが開き、ピンの `title` と `text` が出ます。`details` を使うと、`title` の下に写真やボタンなど別のものを描けます。

```tsx file=src/Tables.tsx
import { StreetMap } from '@soroe/street-map/react';
import { Button } from '@soroe/ui/react';

const map = { tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' };
const cafes = [
  { id: 'park', title: 'Cafe by the park', latitude: 35.6852, longitude: 139.7528, seats: 4 },
];

export default function Tables() {
  return (
    <StreetMap
      label="Cafes with free tables"
      map={map}
      pins={cafes}
      details={({ id }) => {
        const cafe = cafes.find((one) => one.id === id);
        return (
          <>
            <p>{cafe?.seats} seats are free</p>
            <Button>Reserve a table</Button>
          </>
        );
      }}
    />
  );
}
```

`color` でピンの色を変えられます。色の意味は `title` か `text` の言葉でも伝えてください。色を見分けられない人もいるためです。

どの吹き出しを開いているかは地図が覚えます。アプリから開くには、ピンの `id` を `selected` に渡し、`onSelect` で変化を受け取ります。

緯度か経度が地球上の場所にならないピンは表示しません。

### たくさんのピン {#many-pins}

48 ピクセルより近いピンは 1 つにまとめ、本数を表示します。押すと、見分けられる大きさまで拡大します。まったく同じ場所にあるピンは一覧で開きます。`group={false}` にすると、見えている範囲で 500 本まではまとめません。それより多いときは、ページが重くならないようにまとめます。

10 万本のピンでも動きますが、すべてをブラウザーに送る必要があります。数千本を超えるときは、`onMove` を使って見えている範囲だけを読み込んでください。

## 現在地 {#where-the-person-is}

`location` を渡すと、使っている人の現在地に印が付きます。`accuracy`（メートル）を付けると誤差の幅が円で出て、場所の一覧にはそれぞれの場所までの距離が出ます。`location` が変わると、地図がそこへ移動します。

地図がブラウザーに現在地を尋ねることはありません。ブラウザーは使っている人に許可を求めるので、その人がボタンを押したときに尋ねてください。ボタンは `actions` で地図の上に置けます。

```tsx file=src/Near.tsx
import { StreetMap, type MapLocation } from '@soroe/street-map/react';
import { Button } from '@soroe/ui/react';
import { useState } from 'react';

const map = { tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' };

export default function Near() {
  const [location, setLocation] = useState<MapLocation>();
  const find = () => navigator.geolocation.getCurrentPosition(({ coords }) => setLocation(coords));
  return (
    <StreetMap
      label="Shops near you"
      map={map}
      location={location}
      actions={<Button onClick={find}>Where am I?</Button>}
    />
  );
}
```

## 場所を尋ねる {#asking-for-a-place}

`PlaceField` は、届け先、待ち合わせ、写真を撮った場所などを尋ねる欄です。地図を押すと、そこにピンが付きます。緯度と経度を書いて入れることも、検索で探すこともできます。

```tsx file=src/Meet.tsx
import { PlaceField, type GeoPoint } from '@soroe/street-map/react';
import { useState } from 'react';

const map = { tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' };

export default function Meet() {
  const [place, setPlace] = useState<GeoPoint | null>(null);
  return (
    <PlaceField
      label="Meeting point"
      name="place"
      map={map}
      center={{ latitude: 35.6812, longitude: 139.7671 }}
      zoom={14}
      value={place}
      onChange={setPlace}
    />
  );
}
```

`onChange` は選ばれた場所を渡します。場所が外されたときは `null` を渡します。`name` を付けると、フォームでは `35.6812, 139.7671` の形で送られます。小数は 6 桁（約 10 cm）までです。

### 住所から探す {#finding-a-place-by-its-address}

このパッケージは住所を知らず、どのサービスにも問い合わせません。`search` に、問い合わせを行うアプリの関数を渡します。

```tsx file=src/Find.tsx
import { PlaceField, type PlaceSearch } from '@soroe/street-map/react';

const map = { tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' };

// Your server asks the service you chose, and keeps its key
const search: PlaceSearch = async (query, { signal }) => {
  const answer = await fetch(`/api/places?q=${encodeURIComponent(query)}`, { signal });
  if (!answer.ok) throw new Error('The search failed');
  return answer.json();
};

export default function Find() {
  return <PlaceField label="Delivery address" map={map} search={search} />;
}
```

関数は `title`、`latitude`、`longitude` を持つ場所の配列を返します。表示するのは最初の 20 件です。関数が呼ばれるのは Enter キーかボタンを押したときで、入力の途中では呼ばれません。問い合わせの数で料金が決まるサービスが多いためです。[OpenStreetMap の Nominatim](https://operations.osmfoundation.org/policies/nominatim/) は 1 文字ごとの問い合わせを禁じていて、アプリ全体で 1 秒に 1 回までしか認めていません。

## キーボードとスクリーンリーダー {#keyboard-and-screen-readers}

| 操作                  | 動き                                                                              |
| --------------------- | --------------------------------------------------------------------------------- |
| 地図の上で矢印キー    | 地図が動く                                                                        |
| 地図の上で `+` と `-` | 拡大、縮小する                                                                    |
| 地図の上で Enter      | `onPress` があれば、地図の中央を押したのと同じ。`PlaceField` では中央にピンが付く |
| Tab                   | 地図からピンへ、続いてボタンへ動く。ピンには 1 回だけ止まる                       |
| ピンの上で矢印キー    | 次のピンへ動く                                                                    |
| ピンの上で Enter      | 吹き出しが開く。Escape で閉じて、ピンに戻る                                       |

地図の絵は読み上げられないので、大事なことは言葉でも伝えます。上のボタンですべての場所の一覧が開き、`list="open"` にすると最初から出ます。`PlaceField` には場所を数字で入れられます。`label` は地図の名前になります。

## 長いページの中の地図 {#in-a-long-page}

ふつうの地図と同じく、ホイールと 1 本の指で地図が動きます。長いページの途中にあると、先を読みたいだけの人のスクロールが地図の上で止まります。`polite` を付けると、ホイールと 1 本の指ではページが動きます。地図は Ctrl か ⌘ とホイール、または 2 本の指で動かします。地図を動かそうとした人には、その方法が表示されます。

## 地図を出せないとき {#when-there-is-no-map}

地図を読み込んでいる間は、少し待ってからそのことを表示します。すぐに出る地図では表示がちらつきません。一部が届かなかったときは、届いた部分を残して、もう一度試すボタンを出します。地図をまったく出せないときは、理由と、地図の代わりに場所の一覧を表示します。アプリには `onError` で伝わります。`error.kind` は次のどれかです。

| `kind`   | 理由                                                                                               |
| -------- | -------------------------------------------------------------------------------------------------- |
| `webgl`  | ブラウザーが描けない。MapLibre には WebGL 2 が要り、古い端末や機能を制限した端末には無いことがある |
| `engine` | MapLibre かワーカーを読み込めない（`maplibre-gl` は入っているか、`worker` は正しいか）             |
| `map`    | スタイルを読めない                                                                                 |

## 言葉と言語 {#words-and-language}

言葉は `UiProvider` に従い、英語、日本語、中国語のどれかになります。1 つの地図だけ言語を変えるには `locale` を、言葉を 1 つずつ変えるには `words={{ here: 'Your van' }}` のように `words` を渡します。地図の中の地名は提供元のものです。

## サーバーで描くとき {#on-a-server}

サーバーが描くのは地図の枠までで、地図そのものはブラウザーで現れます。スタイルはバンドラーでアプリをビルドすると部品と一緒に入ります。hono/jsx が CSS のバンドラーなしでサーバーで描くページには、`<StreetMapStyles />` を 1 つ置きます。ビルドをしないページでは `@soroe/ui/styles.css` のあとに `@soroe/street-map/styles.css` をリンクします。

## まだ無いもの {#not-here-yet}

経路や配達の範囲のような自分の線と面、地図の回転と傾き、ネットワークなしで使う地図。

## props {#props}

### StreetMap {#streetmap}

<!-- props: StreetMapProps -->

ピンの中身は次のとおりです。

<!-- props: MapPin -->

`map` にタイルを渡すときの中身は次のとおりです。

<!-- props: MapTiles -->

`map` にスタイルを渡すときの中身は次のとおりです。

<!-- props: MapStyle -->

### PlaceField {#placefield}

<!-- props: PlaceFieldProps -->

<!-- translated from: a7ffe10ff86d -->
