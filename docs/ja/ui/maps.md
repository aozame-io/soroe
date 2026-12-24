# 地図

`@soroe/maps` は世界地図を Soroe UI の見た目で描きます。国は、数、種類、または国ごとに決めた色で塗れます。世界の全体も、一部も、
1 つの国だけも見せられ、どの経線でも地図の真ん中に置けます。Soroe UI とは別のパッケージなので、地図を使わないアプリには何も入りません。

> `@soroe/maps` はまだ npm にありません。名前を登録したあとの最初の版から入ります。それまではリポジトリの
> `packages/maps` にあります。

```sh
bun add @soroe/maps @soroe/ui
```

```tsx file=src/Users.tsx live=420
import { WorldMap } from '@soroe/maps/react';

const users = [
  { country: 'US', users: 18_400 },
  { country: 'JP', users: 12_900 },
  { country: 'DE', users: 9600 },
  { country: 'FR', users: 7400 },
  { country: 'IN', users: 6900 },
  { country: 'BR', users: 5200 },
  { country: 'AU', users: 3900 },
  { country: 'ZA', users: 900 },
];

export default function Users() {
  return <WorldMap label="Users by country" data={users} value="users" valueLabel="Users" />;
}
```

Preact では `@soroe/maps/preact` から、hono/jsx では `@soroe/maps/hono` から読み込みます。地図は言語とテーマを、アプリの
[`UiProvider`](./install.md) から読みます。

- **地図のサービスは使わない。** 輪郭はパッケージに入っていて、地図は 1 つの SVG です。ほかのサイトからは何も読み込まず、キーも要りません。
- **HTML だけで出来上がる。** サーバーが地図を丸ごと書き、地図は置かれた場所の幅に合わせて伸び縮みします。ポインターを重ねたときの表示、
  キーボードの操作、拡大は、ページのスクリプトが動くと始まります。
- **見えなくても読める。** どの国もスクリーンリーダーに名前と数を伝え、行は地図の下の表にあります。

## データ {#data}

`data` には何か分かっている国ごとに行を 1 つ書きます。行は国を
[ISO 3166-1](https://www.iso.org/iso-3166-country-codes.html) の 2 文字（`JP`、`FR`）で指します。コードを入れるキーは `country` か、
`country` に書いた名前のキーです。行の無い国は目立たない色で描かれ、「データなし」と出ます。コードが地図に無い行は地図には出ず、表には残ります。

国の名前はパッケージに入っていません。ブラウザーが持っていて（`Intl.DisplayNames`）、`UiProvider` の言語で出します。「Japan」「日本」「Japon」のようになります。
コードに自分で決めた名前を付けるときは `names` を渡します。

<!-- props: WorldMapProps -->

## 色 {#colors}

国を何で塗るかは 3 つの props のどれかで決めます。1 つの行に 2 つ以上あるときは、`color` が `category` より先に、`category` が `value` より先に使われます。

### 数で塗る {#by-a-number}

`value` は数が入っているキーです。国は段に分けて塗られ、凡例は段ごとの始まりと終わりを示します。`steps` には段の数（省くと 5）か、
段の始まりと終わりの数を書きます。`steps={[0, 100, 1000, 10000]}` のように書きます。`tone` は濃淡の色、`format` は数の書き方で、
[チャート](./charts.md#the-value-axis)と同じです。

### 種類で塗る {#by-a-kind}

`category` は、プランや状態のような種類が入っているキーです。種類ごとに 8 色の[チャートの色](./charts.md#colors)の 1 つが、
`categories` の順に付きます。`patterns` を付けると色の上に線や点が重なり、色が無くても種類を見分けられます。

```tsx file=src/Plans.tsx live=420
import { WorldMap } from '@soroe/maps/react';

const plans = [
  { country: 'US', plan: 'pro' },
  { country: 'JP', plan: 'pro' },
  { country: 'DE', plan: 'team' },
  { country: 'FR', plan: 'team' },
  { country: 'IN', plan: 'free' },
  { country: 'BR', plan: 'free' },
];

export default function Plans() {
  return (
    <WorldMap
      label="Most used plan by country"
      data={plans}
      category="plan"
      categoryLabel="Plan"
      categories={[
        { key: 'free', label: 'Free' },
        { key: 'team', label: 'Team' },
        { key: 'pro', label: 'Pro' },
      ]}
      patterns
    />
  );
}
```

`categories` の項目は次のとおりです。

<!-- props: MapCategory -->

### 国ごとに色を決める {#one-by-one}

`color` は、行がその国だけの色を書いているキーです。チャートの色を番号（`3`）で書くか、CSS の色を書きます。オフィスのある国のように、
目立たせたい国がいくつかあるときに使います。

## 世界の一部 {#a-part-of-the-world}

`focus` で、枠に何を収めるかを決めます。

| `focus`                                          | 枠に収まるもの |
| ------------------------------------------------ | -------------- |
| `"europe"`                                       | 地域           |
| `"JP"`                                           | 1 つの国       |
| `['FR', 'DE', 'NL']`                             | いくつかの国   |
| `{ west: 120, south: 20, east: 150, north: 50 }` | 度で書いた枠   |

地域は `africa`、`antarctica`、`asia`、`europe`、`north-america`、`oceania`、`south-america` です。地図は枠に収めたものの形になり、
幅より高くはなりません。`aspect` で別の形にできます。

`only` を付けると、`focus` に書いたものだけを描きます。名前を挙げた国か、その地域の国です。

### 1 つの国 {#one-country}

遠い島や領土のある国は、枠が広くなります。フランスは南アメリカと太平洋まで、アメリカ合衆国はアラスカとハワイまで広がります。
`fit="main"` にすると、枠はその国のいちばん大きい部分とその近くになります。残りは、枠が届く所には描かれます。

1 つの国が枠いっぱいになると、軽い地図は粗く見えます。細かい地図を渡してください。細かい地図は、アプリが求めた所でだけ読み込まれます。

```tsx file=src/Japan.tsx live=420
import { detailed } from '@soroe/maps/detailed';
import { WorldMap } from '@soroe/maps/react';

export default function Japan() {
  return <WorldMap label="Japan" map={detailed} focus="JP" only aspect={4 / 3} />;
}
```

## 国を真ん中に置く {#a-country-in-the-middle}

`center` で、どの経線を地図の真ん中に置くかを決めます。経度（`150`）か国のコード（`"JP"`）を書き、コードならその国が真ん中に来ます。
場所（`[139.7, 35.7]`）も書けて、平らな地図はその経度を使います。
地図は地球の反対側で切り開かれます。紙の端をまたぐ国は両側に描かれ、引き伸ばされも途中で切れもしません。グリニッジが真ん中ならロシアとフィジー、
日本が真ん中ならブラジルとグリーンランドがそうです。

```tsx file=src/Pacific.tsx live=420
import { WorldMap } from '@soroe/maps/react';

const users = [
  { country: 'US', users: 18_400 },
  { country: 'JP', users: 12_900 },
  { country: 'BR', users: 5200 },
  { country: 'AU', users: 3900 },
  { country: 'FJ', users: 60 },
];

export default function Pacific() {
  return (
    <WorldMap label="Users by country" data={users} value="users" valueLabel="Users" center="JP" />
  );
}
```

`center` が無いと、真ん中は `focus` の真ん中になります。太平洋を囲む枠も切れずに描かれます。

## 地球を平らにする方法 {#how-the-globe-is-laid-flat}

平らな地図は、地球のすべてをそのまま写すことができません。何をそのままにするかを `projection` で選びます。

| `projection`            | 変わらないもの                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------- |
| `equal-earth`           | 面積。国は地図の上でも地球の上と同じ広さになる。既定                                     |
| `mollweide`             | これも面積。だ円の地図（モルワイデ図法）                                                 |
| `winkel-tripel`         | 正確なものは無いが、どれも大きくはずれない。地図帳でよく見る形                           |
| `equirectangular`       | 度。経度と緯度がそのまま格子になる                                                       |
| `mercator`              | 角度。ウェブの地図と同じ。極に近い国は大きくなりすぎる                                   |
| `conic`                 | 面積と、1 つの国のおおよその形。1 つの国の地図の緯度に合わせるので、世界全体には向かない |
| `orthographic`          | 地球を外から見た形。地図に出るのは地球の半分                                             |
| `azimuthal-equidistant` | 真ん中からの距離と方角。世界の全体が円に入る（正距方位図法）                             |

数で塗る地図では `equal-earth` か `mollweide` にしてください。ほかの方法では、北のほうにある大きい国が本来より多くの色を占めます。

### 地球儀 {#the-globe}

表の下の 2 つは丸い地図で、真ん中に 1 つの場所が来ます。`center` に経度と緯度か、国のコードを書きます。
`center` が無いと `focus` の真ん中、`focus` も無ければ赤道とグリニッジの経線が交わる所になります。

```tsx file=src/Globe.tsx live=480
import { WorldMap } from '@soroe/maps/react';

const users = [
  { country: 'JP', users: 12_900 },
  { country: 'IN', users: 6900 },
  { country: 'AU', users: 3900 },
];

export default function Globe() {
  return (
    <WorldMap
      label="Users by country"
      data={users}
      value="users"
      projection="orthographic"
      center={[140, 20]}
      zoom
      aspect={2}
    />
  );
}
```

`orthographic` では、地球の裏側にある国は描かれません。ポインターを載せることも、キーボードで選ぶこともできませんが、行は表に出ます。
縁にかかる国は、縁まで描かれます。

`zoom` を付けると、地球儀を手で回せます。

- マウスでドラッグすると回り、手を離したあとも少し回り続けます。タッチスクリーンでは、指を横に動かすと地球儀が回り、縦に動かすとページがスクロールします。
  拡大したあとは、1 本の指でどの向きにも回せます。
- クリックした場所が真ん中に来るように回ります。ドラッグができない人も、これで回せます。
- キーボードで国を選ぶと、その国が真ん中に来ます。矢印キーだけで地球を一周できます。

`turn` を書くと、`zoom` とは別に決められます。`turn` だけなら回るだけの地球儀、`turn={false}` なら拡大だけの地球儀になります。
「視差効果を減らす」を設定している人には、途中の動きを見せずに向きだけを変え、手を離したあとも回し続けません。
`detailed` は `light` の約 8 倍の点があり、回す動きは `light` ほどなめらかではありません。

`azimuthal-equidistant` は、ここからどれだけ遠いかを見る地図です。`center={[139.7, 35.7]}` なら、東京を中心にした同じ円の上にある場所は、
どれも東京から同じ距離にあります。地球の反対側は縁に沿って引き伸ばされるので、広さを比べるのには向きません。

## 日本の都道府県 {#the-prefectures-of-japan}

`@soroe/maps/japan` の `japan` は 47 都道府県の地図です。`map` に渡し、都道府県を ISO 3166-2 のコードで指します。コードは `JP-` のあとに、
日本の統計でも使う 2 桁の番号を付けたもので、`JP-01`（北海道）から `JP-47`（沖縄県）まであります。ほかの使い方は世界地図と同じです。

```tsx file=src/Shops.tsx live=460
import { japan } from '@soroe/maps/japan';
import { WorldMap } from '@soroe/maps/react';

const shops = [
  { prefecture: 'JP-01', shops: 31 },
  { prefecture: 'JP-13', shops: 96 },
  { prefecture: 'JP-14', shops: 57 },
  { prefecture: 'JP-23', shops: 46 },
  { prefecture: 'JP-27', shops: 62 },
  { prefecture: 'JP-40', shops: 33 },
  { prefecture: 'JP-47', shops: 12 },
];

export default function Shops() {
  return (
    <WorldMap
      label="Shops by prefecture"
      map={japan}
      data={shops}
      country="prefecture"
      value="shops"
      valueLabel="Shops"
    />
  );
}
```

- 都道府県の名前は英語、日本語、中国語でデータに入っています。ほかの言語では英語の名前が出ます。
- `focus` が無ければ、日本の全体が枠に収まります。北緯 30 度より南の島（沖縄、奄美、トカラ）は、日本海に置いた別の枠に同じ縮尺で描きます。
  同じくらい南にある東京都の島（小笠原、硫黄島、南鳥島）は枠の外です。`focus` を付けたときと丸い地図では、どの島も実際の場所に描きます。
- `focus` には地方の名前も書けます。`hokkaido`、`tohoku`、`kanto`、`chubu`、`kinki`、`chugoku`、`shikoku`、`kyushu`（沖縄を含む）の 8 つです。
  `fit="main"` を付けると、遠い島は枠に入りません。`kanto` には東京都の島があるので、付けないと枠が広くなります。
- 湖はくり抜いていません。琵琶湖は滋賀県の一部として塗られます。

## ほかの国の州や省 {#the-states-and-provinces-of-other-countries}

日本と同じような地図が、あと 5 つの国にあります。import は国ごとに分かれていて、アプリには使う国の地図だけが入ります。

| `map`                                           | 形                                                                  | コード                                      | `focus` に書ける地方の名前                                                                                  |
| ----------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `@soroe/maps/united-states` の `unitedStates`   | 50 州とワシントン D.C.                                              | ISO 3166-2。`US-CA`                         | `northeast`、`midwest`、`south`、`west`                                                                     |
| `@soroe/maps/china` の `china`                  | 31 の省、自治区、直轄市と、香港、マカオ                             | ISO 3166-2。`CN-GD`                         | `north-china`、`northeast-china`、`east-china`、`south-central-china`、`southwest-china`、`northwest-china` |
| `@soroe/maps/united-kingdom` の `unitedKingdom` | スコットランド、ウェールズ、北アイルランドと、イングランドの 9 地域 | イギリス国家統計局。`E12000007`（ロンドン） | `england`                                                                                                   |
| `@soroe/maps/france` の `france`                | 18 の地域圏                                                         | ISO 3166-2。`FR-IDF`                        | `metropolitan`（本土）、`overseas`（海外）                                                                  |
| `@soroe/maps/germany` の `germany`              | 16 州                                                               | ISO 3166-2。`DE-BY`                         |                                                                                                             |

```tsx file=src/States.tsx live=460
import { WorldMap } from '@soroe/maps/react';
import { unitedStates } from '@soroe/maps/united-states';

const customers = [
  { state: 'US-CA', customers: 3900 },
  { state: 'US-TX', customers: 3050 },
  { state: 'US-FL', customers: 2250 },
  { state: 'US-NY', customers: 1960 },
  { state: 'US-WA', customers: 780 },
  { state: 'US-HI', customers: 140 },
  { state: 'US-AK', customers: 70 },
];

export default function States() {
  return (
    <WorldMap
      label="Customers by state"
      map={unitedStates}
      data={customers}
      country="state"
      value="customers"
      valueLabel="Customers"
    />
  );
}
```

- 名前は英語、日本語、中国語でデータに入っています。フランスとドイツには、その国の言葉の名前もあります。
- どの地図も `conic` の図法で描きます。面積だけでなく、国の形もほぼそのまま保てる図法です。`projection` で変えられます。
- 遠く離れた所は、`focus` を付けるまで別の枠に描きます。アラスカ（縮尺は 3 分の 1 より小さい）とハワイ、フランスの海外の 5 地域圏です。
  フランスの枠は縮尺が 1 つずつ違うので、枠をまたいで広さを比べることはできません。
- プエルトリコやグアムなどのアメリカの領土、ニューカレドニア、フランス領ポリネシアには国としてのコードがあり、これらの地図には入っていません。
  マン島とチャンネル諸島は、イギリスの一部ではないので入っていません。
- 五大湖は、周りの州からくり抜いてあります。それより小さい湖はくり抜いていません。

## 選ぶ、拡大する {#choosing-and-zooming}

`onSelect` を付けると、国は選べる項目になります。クリックするか、<kbd>Enter</kbd> か <kbd>Space</kbd> を押すと、国のコードと行を渡して呼ばれます。
`selected` は選ばれているコードで、いくつか書くこともできます。選ばれた国は輪郭が太くなります。

`zoom` を付けると、拡大、縮小、全体に戻すボタンが地図に付きます。<kbd>Ctrl</kbd> か <kbd>⌘</kbd> を押しているあいだはホイールで拡大でき、
トラックパッドのピンチも同じ動きになります。ドラッグすると地図が動きます。どの図法でも同じですが、
丸い地図ではドラッグすると[地球儀が回ります](#the-globe)。タッチスクリーンでは 2 本の指で拡大し、動かします。
地図の全体が見えているあいだは 1 本の指でページがスクロールし、拡大したあとは 1 本の指で地図が動きます。`maxZoom` は何倍まで拡大できるかです（省くと 8）。

小さくて見えない国には、データがあれば点が付きます。シンガポール、マルタ、太平洋の島の多くがそうです。`markers="all"` にすると小さい国のすべてに点が付き、
`markers="none"` にすると付きません。

## 地図が見えなくても {#without-seeing-the-map}

- どの地図の下にも「データの表」があり、開くと行が表で出ます。`table={false}` にするとリンクは消えますが、スクリーンリーダー用の表は残ります。
- <kbd>Tab</kbd> は地図に 1 回だけ止まります。矢印キーを押すとその向きでいちばん近い国へ動き、文字を打つと名前がその文字で始まる次の国へ動きます。
  フォーカスのある国は輪郭に沿って線が出て、名前と数が出ます。
- `zoom` の付いた地図では、<kbd>+</kbd>、<kbd>-</kbd>、<kbd>0</kbd> で拡大と縮小ができます。
- <kbd>Esc</kbd> を押すと、ポインターやフォーカスを動かさなくても名前と数が消えます。
- 色だけに意味を持たせていません。凡例が段を示すか種類の名前を出し、どの国も自分の値を伝え、`patterns` を付けると線と点が加わります。

## 輪郭 {#the-outlines}

輪郭は [Natural Earth](https://www.naturalearthdata.com/) 5.1.1 の「Admin 0 – Countries」で、1 つの国の州や県は
「Admin 1 – States, Provinces」です。Natural Earth はパブリックドメインなので、
許可もクレジットも要りません。名前を出したいときは `map.source` に入っています。

| import                                          | 元のデータ               | 形の数 | 大きさ | gzip 後 |
| ----------------------------------------------- | ------------------------ | ------ | ------ | ------- |
| `@soroe/maps/light` の `light`                  | 1:110m。小さい国は 1:50m | 242    | 46 KB  | 30 KB   |
| `@soroe/maps/detailed` の `detailed`            | 1:50m                    | 242    | 231 KB | 152 KB  |
| `@soroe/maps/japan` の `japan`                  | 1:10m                    | 47     | 38 KB  | 26 KB   |
| `@soroe/maps/united-states` の `unitedStates`   | 1:10m                    | 51     | 51 KB  | 36 KB   |
| `@soroe/maps/china` の `china`                  | 1:10m                    | 33     | 45 KB  | 31 KB   |
| `@soroe/maps/united-kingdom` の `unitedKingdom` | 1:10m                    | 12     | 17 KB  | 12 KB   |
| `@soroe/maps/france` の `france`                | 1:10m                    | 18     | 18 KB  | 12 KB   |
| `@soroe/maps/germany` の `germany`              | 1:10m                    | 16     | 15 KB  | 11 KB   |

`map` を渡さなければ、`WorldMap` は `light` を描きます。ほかの地図は、import したものだけがアプリに入ります。
1 つの国を見せるページでだけ読み込むには、そのページで `import()` を使って読み込みます。

Natural Earth の都道府県では、鹿児島県の 8 つの島（奄美大島とその周りの島、長島、獅子島）が沖縄県か熊本県に入っています。
`japan` では鹿児島県に直してあります。

ほかの国の地図は、Natural Earth より点を減らしてあります。隣り合う州の境は、減らしたあとも同じ線です。それぞれの形の面積は、公式の面積と比べて確かめました。
韓国の地図が無いのは、この確認に通らなかったからです。Natural Earth では、釜山と光州の面積が実際の半分もありません。

### 国境に争いのある所 {#where-a-border-is-disputed}

Soroe はどの国境についても立場を取りません。輪郭は Natural Earth のものをそのまま使っています。Natural Earth は国境を、主張ではなく、
その地域を実際に治めている側（_de facto_）に合わせて引いています。そこから、たとえば次のようになります。

- クリミアはロシアの一部として描かれます。
- 台湾、コソボ、パレスチナ、西サハラは、それぞれ別の形です（`TW`、`XK`、`PS`、`EH`）。北キプロスとソマリランドも別の形です。
  この 2 つには ISO のコードが無く、`CYN` と `SOL` という名前になっています。
- カシミールでは管理ラインが国境になっていて、シアチェン氷河はどちらの地図でも別の形です（`KAS`）。
- 択捉島、国後島、色丹島、歯舞群島は `light` には描かれません。`detailed` ではロシアの一部として描かれます。歯舞群島のうち描かれるのは 3 つの島で、
  ほかの島は小さいため入っていません。日本の一部として描く方法は次の節にあります。
- 竹島（独島）と尖閣諸島（釣魚島）は小さく、どちらの地図にも描かれません。
- 都道府県の地図では、ロシアが治め、日本が領有を主張している択捉島、国後島、色丹島、歯舞群島を `japan` は描きません。
  同じ所から import できる `japanWithNorthernTerritories` は日本で作られる地図と同じように北海道の一部として描きます。
  尖閣諸島はどちらでも沖縄県に入っていて、竹島はどちらにもありません。
- 中国の地図では、中華人民共和国が領有を主張し、治めてはいない台湾を `china` は描きません。同じ所から import できる `chinaWithTaiwan` は、
  中国で作られる地図と同じように、台湾を `CN-TW` として描きます。どちらの地図でも、アクサイチンは中国に入り、アルナーチャル・プラデーシュは入りません。
  南シナ海の島は小さいので、どちらにも描かれません。

別の見方が要るアプリでは、自分の地図を渡してください。Natural Earth は 1:10m の国のデータを、およそ 30 の国それぞれの見方で、別々のファイルとして出しています。

### 北方領土を日本の一部として描く {#the-northern-territories-as-part-of-japan}

`withNorthernTerritories` は、日本で作られる地図と同じように、択捉島、国後島、色丹島、歯舞群島を日本の一部として描いた地図を作ります。
`light` にも `detailed` にも使えて、地図のほかの所は変わりません。コンポーネントの外で 1 回だけ呼んでください。

```tsx file=src/JapanWithIslands.tsx live=420
import { detailed } from '@soroe/maps/detailed';
import { withNorthernTerritories, WorldMap } from '@soroe/maps/react';

const map = withNorthernTerritories(detailed);

export default function JapanWithIslands() {
  return <WorldMap label="Japan" map={map} focus="JP" only aspect={4 / 3} />;
}
```

輪郭は Natural Earth の 1:50m のもので、`detailed` と同じです。Natural Earth が出している日本の見方のファイルでも、この島々は日本の一部です。
そのファイルではクリミアや西サハラなどの描き方も違いますが、`withNorthernTerritories` はそこを変えません。

### 自分の輪郭 {#your-own-outlines}

`map` にはコードの付いた形なら何でも渡せます。別の描き方の国でも、1 つの国の州や省でもかまいません。`mapFromGeoJson` は、
経度と緯度で書かれた GeoJSON ファイルのフィーチャーからデータを作ります。

```tsx nocheck
import { mapFromGeoJson, WorldMap } from '@soroe/maps/react';

import regions from './regions.json';

const map = mapFromGeoJson(regions.features, {
  source: 'Where the file comes from',
  id: (properties) => String(properties.code),
  name: (properties) => String(properties.name),
});

export function Regions({ rows }) {
  return (
    <WorldMap
      label="Sales by region"
      map={map}
      data={rows}
      country="code"
      value="sales"
      countryLabel="Region"
    />
  );
}
```

コードが国ではない形の名前は、データにある名前か、`names` に書いた名前になります。データは角を 1 度の小数第 2 位まで持ちます。およそ 1 キロメートルで、
`precision` で変えられます。`encodeRings` と `decodeRings` は輪郭のテキストを書いたり読んだりし、角をデータの精度まで保ちます。
細かいファイルは渡す前に間引いてください。地図は受け取った角をすべて描きます。

## スタイル {#styles}

スタイルは、バンドラーがアプリをビルドするときに地図と一緒に入ります。Soroe UI の部品と同じです。次の 2 つの場合は 1 行が要ります。

- hono/jsx がサーバーで描くページで、CSS のバンドラーが無いときは、`<MapStyles />` を `UiProvider` の中に 1 回置きます。厳しい Content-Security-Policy の `nonce` を渡せます。
- ビルドがまったく無いページでは、`@soroe/ui/styles.css` のあとに `@soroe/maps/styles.css` をリンクします。

<!-- props: MapStylesProps -->

## ここに無いもの {#what-is-not-here}

都市、道路、川など、街の地図にあるものはありません。地図の上に自分の点や線を置くこともできません。上に挙げていない国の州や省のデータも入っていません（自分のデータを渡します）。
道を調べるための地図には、地図のサービスを使ってください。

<!-- translated from: 6bc45d1962e1 -->
