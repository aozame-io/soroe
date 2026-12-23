# チャート

`@soroe/charts` は数を Soroe UI の見た目で描きます。あるのは、棒グラフ（並べる形と積み上げる形）、折れ線グラフ、スパークラインです。
Soroe UI とは別のパッケージなので、チャートを使わないアプリには何も入りません。

> `@soroe/charts` はまだ npm にありません。名前を登録したあとの最初の版から入ります。それまではリポジトリの
> `packages/charts` にあります。

```sh
bun add @soroe/charts @soroe/ui
```

```tsx file=src/Orders.tsx live=330
import { BarChart } from '@soroe/charts/react';

const months = [
  { month: 'Jan', orders: 420, returns: 31 },
  { month: 'Feb', orders: 380, returns: 24 },
  { month: 'Mar', orders: 510, returns: 40 },
  { month: 'Apr', orders: 560, returns: 38 },
  { month: 'May', orders: 610, returns: 52 },
  { month: 'Jun', orders: 590, returns: 47 },
];

export default function Orders() {
  return (
    <BarChart
      label="Orders and returns by month"
      data={months}
      x="month"
      xLabel="Month"
      series={[
        { key: 'orders', label: 'Orders' },
        { key: 'returns', label: 'Returns' },
      ]}
    />
  );
}
```

Preact では `@soroe/charts/preact` から、hono/jsx では `@soroe/charts/hono` から読み込みます。チャートは言語とテーマを、アプリの
[`UiProvider`](./install.md) から読みます。

- **小さい。** 下にチャートのライブラリは無く、canvas も使いません。描く領域は HTML と CSS で、線 1 本につき SVG のパスが 1 つあるだけです。
- **HTML だけで出来上がる。** ブラウザーで何も測りません。サーバーがチャートを丸ごと書き、チャートは置かれた場所の幅に合わせて伸び縮みします。
  ポインターを重ねたときの数は CSS で出すので、レポートのような HTML だけのページでも、スクリプトなしで出ます。
- **見えなくても読める。** どのチャートにも数の表があり、系列の名前は凡例に出ます。

## データ {#data}

2 つのチャートは同じ形のデータを受け取ります。横軸の場所ごとにオブジェクトを 1 つ、順に並べます。`x` は場所の名前が入るキーで、
`series` の項目はそれぞれ、数の並び 1 本のキーを指します。ある系列の数が無い行や `null` の行では、棒は描かれず、線はそこで切れます。
無い数を作って埋めることはしません。

`BarChart` と `LineChart` が受け取る props は次のとおりです。

<!-- props: ChartProps -->

`series` の項目は次のとおりです。

<!-- props: ChartSeries -->

### 数が届くまで {#numbers-that-are-on-their-way}

数を取ってきている間は、チャートに `loading` を渡します。まだ行が無いときは、チャートが入る場所に同じ高さで言葉が出ます。数が届いても周りは
動きません。すでに出ている行はそのまま残り、言葉はその下に出ます。取ってこられなかったときは、`error` にその文を渡します。`onRetry` を渡すと、
やり直すボタンが出ます。見せるものが無いときの表示は `empty` に渡します。

## 棒 {#bars}

`BarChart` は量を比べます。系列が 2 つ以上あれば、グループごとに横に並びます。上の props のほかに `stacked` を受け取ります。

### 積み上げ棒 {#stacked-bars}

`stacked` を付けると、行の系列が 1 本の棒の部分になります。棒の高さは系列の合計で、0 より小さい数は 0 の線から下へ伸びます。
注文をどこから来たかで分けるときのように、合計に意味があるときに使います。

```tsx file=src/Sources.tsx live=330
import { BarChart } from '@soroe/charts/react';

const months = [
  { month: 'Jan', online: 240, store: 130, phone: 50 },
  { month: 'Feb', online: 230, store: 110, phone: 40 },
  { month: 'Mar', online: 320, store: 150, phone: 40 },
  { month: 'Apr', online: 370, store: 150, phone: 40 },
];

export default function Sources() {
  return (
    <BarChart
      label="Orders by month and by where they came from"
      data={months}
      x="month"
      stacked
      series={[
        { key: 'online', label: 'Online' },
        { key: 'store', label: 'Store' },
        { key: 'phone', label: 'Phone' },
      ]}
    />
  );
}
```

## 折れ線 {#lines}

`LineChart` は数が順番（多くは時間）に沿ってどう変わるかを見せます。ポインターのある場所について、すべての系列の数が出ます。
上の props のほかに `area` を受け取ります。`area` は 0 まで薄く塗るもので、系列が 1 つのときに向いています。

```tsx file=src/Visits.tsx live=330
import { LineChart } from '@soroe/charts/react';

const days = [
  { day: 'Mon', visits: 1240, signups: 96 },
  { day: 'Tue', visits: 1310, signups: 110 },
  { day: 'Wed', visits: 1180, signups: 92 },
  { day: 'Thu', visits: null, signups: null },
  { day: 'Fri', visits: 1420, signups: 131 },
  { day: 'Sat', visits: 980, signups: 70 },
  { day: 'Sun', visits: 1020, signups: 74 },
];

export default function Visits() {
  return (
    <LineChart
      label="Visits and sign-ups by day"
      data={days}
      x="day"
      series={[
        { key: 'visits', label: 'Visits' },
        { key: 'signups', label: 'Sign-ups' },
      ]}
    />
  );
}
```

訪問数とパーセントの率のように大きさの違う 2 つの量は、2 つのチャートに分けます。値の軸はわざと 1 本にしています。2 本にすると、
線がどこで交わるかは軸の取り方で決まり、数については何も表しません。

## スパークライン {#sparkline}

`Sparkline` は数の並びの形を、単語 1 つほどの大きさで見せます。[`Stat`](./components/data.md) や表のセルで、今の数の横に置きます。
軸も、ポインターを重ねたときの表示もありません。いちばん小さい値からいちばん大きい値までを使って描くので、分かるのは向きで、大きさは分かりません。
何を表すかは `label` に書きます。スクリーンリーダーに届くのはこれだけです。

```tsx file=src/Week.tsx live
import { Sparkline } from '@soroe/charts/react';
import { Card, Stat } from '@soroe/ui/react';

const weeks = [120, 132, 128, 141, 150, 147, 139, 158, 163, 160, 171, 176];

export default function Week() {
  return (
    <Card>
      <Stat
        label="Orders this week"
        value="176"
        change="5 more than last week"
        trend="up"
        tone="success"
        hint={<Sparkline label="Orders in the last 12 weeks: up from 120 to 176" values={weeks} />}
      />
    </Card>
  );
}
```

<!-- props: SparklineProps -->

## 値の軸 {#the-value-axis}

軸は線で始まって線で終わり、線の間隔は 10 の累乗の 1 倍・2 倍・5 倍のどれかです（0、200、400、600）。軸には 0 が入るので、棒の高さを比べられます。
`min` と `max` は軸の端を動かします。0 から遠い数の折れ線や、100% まで見せたい割合に使います。

`format` は数の書き方を決めます。`Intl.NumberFormat` のオプションを渡すと、チャートが `UiProvider` の言語に合わせて書きます。

```tsx file=src/Profit.tsx live=330
import { BarChart } from '@soroe/charts/react';

const quarters = [
  { quarter: 'Q1', profit: 12_400 },
  { quarter: 'Q2', profit: -3200 },
  { quarter: 'Q3', profit: 8100 },
  { quarter: 'Q4', profit: -900 },
];

export default function Profit() {
  return (
    <BarChart
      label="Profit by quarter"
      data={quarters}
      x="quarter"
      series={[{ key: 'profit', label: 'Profit', color: 3 }]}
      format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
    />
  );
}
```

軸の数は 1 万から短く書きます（`$15K`）。ポインターを重ねたときと表では省かずに書きます。行が多いと、軸の下の名前は一部だけになり、
狭い場所ではさらに減ります。

## 色 {#colors}

系列には 8 つのチャートの色が順に付きます。1 つ目の系列が 1、2 つ目が 2 です。この順は、色の見え方が違う人にも隣どうしを見分けられるように
選んであります。どの色もライトとダークのそれぞれの面の上で十分にはっきり見えます（3:1）。9 つ目の系列は 1 つ目の色に戻るので、
その前に小さい系列を「その他」にまとめます。

| Token             | Light     | Dark      |
| ----------------- | --------- | --------- |
| `--soroe-chart-1` | `#5b5bd6` | `#8f8ff0` |
| `--soroe-chart-2` | `#d9541e` | `#e76624` |
| `--soroe-chart-3` | `#00907a` | `#00a888` |
| `--soroe-chart-4` | `#a87400` | `#d28e05` |
| `--soroe-chart-5` | `#d6478a` | `#e24d8b` |
| `--soroe-chart-6` | `#008a17` | `#0aac23` |
| `--soroe-chart-7` | `#257de0` | `#338ced` |
| `--soroe-chart-8` | `#e03a3c` | `#eb6263` |

系列の色は指定すれば変わりません。`color: 3` は 3 つ目のチャートの色です。CSS の色も使え、`{ light, dark }` の形でも渡せます。
フィルターで系列が減ることがあるなら色を指定して、残った系列の色が変わらないようにします。色をどこでも同じように変えるには、
[ほかのトークン](./theming.md)と同じく、自分の CSS でトークンを設定します。

ここでの赤と緑は、悪いと良いを表しません。ほかと同じ、ただの 2 つの系列です。

## チャートが見えなくても {#without-seeing-the-chart}

- どのチャートの下にも「データの表」があり、開くと数が表で出ます。スクリーンリーダーが読むのはこの表で、描く領域はスクリーンリーダーから隠してあります。
  `table={false}` はこのリンクを消し、スクリーンリーダー向けの表は残します。
- `label` はチャートの名前で、表のキャプションにもなります。`xLabel` は表の最初の列の見出しです。
- ポインターを重ねたときの数は表と同じです。<kbd>Esc</kbd> を押すと、ポインターを動かさなくても消えます。
- スパークラインは 1 枚の絵です。何を表すかは `label` が伝えます。

## スタイル {#styles}

バンドラーがアプリをビルドするなら、Soroe UI の部品と同じく、スタイルはチャートと一緒に入ります。次の 2 つの場合は 1 行が要ります。

- CSS を扱うバンドラーを通さずに hono/jsx がサーバーで描くページでは、`UiProvider` の中に `<ChartStyles />` を 1 回置きます。
  厳しい Content-Security-Policy のための `nonce` を受け取ります。
- ビルドをまったくしないページでは `@soroe/ui/styles.css` のあとに `@soroe/charts/styles.css` をリンクします。

<!-- props: ChartStylesProps -->

## ここに無いもの {#what-is-not-here}

散布図、円グラフ、地図、ズーム、値の軸が 2 本あるものはありません。そういうものにはチャートのライブラリを使い、上のチャートの色を渡してください。

<!-- translated from: 714506c834da -->
