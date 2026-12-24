# 地图

`@soroe/maps` 以 Soroe UI 的外观绘制世界地图。国家可以按数值、按类别着色，也可以逐个指定颜色。地图可以显示整个世界、世界的一部分或单个国家，
任何一条经线都可以放在正中。它是一个独立的包，不用地图的应用不会带上它。

> `@soroe/maps` 还没有发布到 npm。名称注册之后的第一个版本会包含它；在那之前，它在仓库的 `packages/maps` 中。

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

Preact 从 `@soroe/maps/preact` 导入，hono/jsx 从 `@soroe/maps/hono` 导入。地图从应用的 [`UiProvider`](./install.md)
读取语言和主题。

- **不用地图服务。** 轮廓随包提供，地图就是一个 SVG。不从其他网站加载任何东西，也不需要密钥。
- **HTML 里就是完整的。** 服务器写出整张地图，地图跟随所在位置的宽度。悬停、键盘操作和缩放在页面脚本运行后开始工作。
- **看不见也能读。** 每个国家都把名称和数值告诉屏幕阅读器，各行在地图下方的表格里。

## 数据 {#data}

`data` 中，每个有数据的国家一行。行用 [ISO 3166-1](https://www.iso.org/iso-3166-country-codes.html) 的两个字母（`JP`、`FR`）
指明国家，放在 `country` 键下，或放在你在 `country` 中指定的键下。没有行的国家以中性色绘制，并显示“无数据”。代码不在地图上的行不会画在地图上，但仍在表格里。

国家名称不在包里。浏览器有这些名称（`Intl.DisplayNames`），并按 `UiProvider` 的语言给出：“Japan”“日本”“Japon”。
要为某个代码指定自己的名称，请传入 `names`。

<!-- props: WorldMapProps -->

## 颜色 {#colors}

三个 props 之一决定国家按什么着色。一行里有多个时，`color` 先于 `category`，`category` 先于 `value`。

### 按数值 {#by-a-number}

`value` 是数值所在的键。国家分级着色，图例写出每一级的起止。`steps` 是级数（省略时为 5），或各级起止的数值：
`steps={[0, 100, 1000, 10000]}`。`tone` 是深浅所用的颜色，`format` 指定数字的写法，和[图表](./charts.md#the-value-axis)一样。

### 按类别 {#by-a-kind}

`category` 是类别所在的键，例如套餐或状态。每个类别按 `categories` 的顺序取八种[图表颜色](./charts.md#colors)之一。
有了 `patterns`，颜色上叠加线条和圆点，不靠颜色也能区分类别。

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

`categories` 的一项：

<!-- props: MapCategory -->

### 逐个指定 {#one-by-one}

`color` 是行为自己的国家单独指定的颜色所在的键：用编号写图表颜色（`3`），或写任意 CSS 颜色。适合少数需要突出的国家，例如设有办公室的国家。

## 世界的一部分 {#a-part-of-the-world}

`focus` 指定画面里显示什么。

| `focus`                                          | 画面里的内容   |
| ------------------------------------------------ | -------------- |
| `"europe"`                                       | 世界的一部分   |
| `"JP"`                                           | 一个国家       |
| `['FR', 'DE', 'NL']`                             | 多个国家       |
| `{ west: 120, south: 20, east: 150, north: 50 }` | 用度数写的范围 |

世界的各部分是 `africa`、`antarctica`、`asia`、`europe`、`north-america`、`oceania` 和 `south-america`。
地图采用画面内容的形状，高度不会超过宽度；`aspect` 可以给它另一种形状。

`only` 只绘制 `focus` 中的内容：列出的国家，或该地区的国家。

### 单个国家 {#one-country}

有远处岛屿或领地的国家会让画面变得很宽：法国延伸到南美洲和太平洋，美国延伸到阿拉斯加和夏威夷。设置 `fit="main"` 后，
画面是该国最大的一块及其附近。其余部分在画面能到达的地方仍会绘制。

单个国家占满画面时，轻量地图显得粗糙。请传入精细地图，应用只在需要它的地方加载它：

```tsx file=src/Japan.tsx live=420
import { detailed } from '@soroe/maps/detailed';
import { WorldMap } from '@soroe/maps/react';

export default function Japan() {
  return <WorldMap label="Japan" map={detailed} focus="JP" only aspect={4 / 3} />;
}
```

## 把某个国家放在正中 {#a-country-in-the-middle}

`center` 指定哪条经线在地图正中：可以是经度（`150`），也可以是国家代码（`"JP"`），后者把该国放在正中；
还可以是一个地点（`[139.7, 35.7]`），平面地图取其中的经度。地图在地球的另一侧切开。
跨过图纸边缘的国家会画在两侧，既不拉伸也不截断：以格林尼治为中心时是俄罗斯和斐济，以日本为中心时是巴西和格陵兰。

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

没有 `center` 时，正中是 `focus` 的中央，所以环绕太平洋的画面也是完整的。

## 把地球展平的方式 {#how-the-globe-is-laid-flat}

平面地图无法保留地球的全部特征。用 `projection` 选择保留什么：

| `projection`            | 保持什么                                                                 |
| ----------------------- | ------------------------------------------------------------------------ |
| `equal-earth`           | 面积。国家在地图上和在地球上一样大。默认值                               |
| `mollweide`             | 同样是面积，画在椭圆上（摩尔魏德投影）                                   |
| `winkel-tripel`         | 没有哪一项完全准确，但都相差不大：地图集常见的样子                       |
| `equirectangular`       | 度数：经度和纬度是一张简单的网格                                         |
| `mercator`              | 角度，和网络地图一样。靠近两极的国家大得过分                             |
| `conic`                 | 面积，以及单个国家的大致形状。它按单个国家地图的纬度调整，不适合整个世界 |
| `orthographic`          | 从外面看地球的样子。地图上只有地球的一半                                 |
| `azimuthal-equidistant` | 到中心的距离和方向，整个世界画在一个圆里                                 |

按数值着色的地图请用 `equal-earth` 或 `mollweide`：用其他方式时，靠北的大国占的颜色比应有的多。

### 地球仪 {#the-globe}

表中最后两种是圆形的，正中是一个地点：在 `center` 中写经度和纬度，或国家的代码。
没有 `center` 时，正中是 `focus` 的中央；也没有 `focus` 时，是赤道与格林尼治经线的交点。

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

`orthographic` 不画地球背面的国家：指针和键盘都到不了它们，但它们的行在表格里。
跨过边缘的国家画到边缘为止。

有了 `zoom`，还可以用手转动地球仪：

- 用鼠标拖动会转动它，松手后还会再转一小段。在触摸屏上，手指横向移动会转动地球仪，纵向移动则滚动页面。放大之后，单指可以朝任何方向转动。
- 点击一个地点，地球仪会转到那里，这样无法拖动的人也能转动它。
- 用键盘移到一个国家时，该国会转到正中，所以只用方向键就能绕地球一圈。

`turn` 可以与 `zoom` 分开指定：只写 `turn` 时地球仪能转动但不能缩放，`turn={false}` 时能缩放但不能转动。
对于设置了“减弱动态效果”的人，地球仪会立即转到位，松手后也不会继续转。`detailed` 的点数是 `light` 的约八倍，转动起来不如 `light` 流畅。

`azimuthal-equidistant` 回答“离这里有多远”：使用 `center={[139.7, 35.7]}` 时，以东京为中心的同一个圆上的地点，离东京都一样远。
地球的另一侧沿着边缘被拉长，所以它不适合用来比较面积。

## 日本的都道府县 {#the-prefectures-of-japan}

`@soroe/maps/japan` 的 `japan` 是 47 个都道府县的地图。把它传给 `map`，用 ISO 3166-2 代码表示都道府县：`JP-` 加上日本统计中使用的两位编号，
从 `JP-01`（北海道）到 `JP-47`（冲绳县）。其他用法和世界地图相同。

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

- 名称以英语、日语和中文收在数据里。其他语言使用英语名称。
- 没有 `focus` 时，画面里是整个日本。北纬 30 度以南的岛屿（冲绳、奄美、吐噶喇）以相同比例画在日本海中的单独方框里；
  同样靠南的东京都岛屿（小笠原、硫磺岛、南鸟岛）在画面之外。有了 `focus`，或在圆形地图上，所有岛屿都画在实际位置。
- `focus` 也接受地方名称：`hokkaido`、`tohoku`、`kanto`、`chubu`、`kinki`、`chugoku`、`shikoku` 或 `kyushu`（含冲绳）。
  `fit="main"` 不把远处的岛屿放进画面；`kanto` 包含东京都的岛屿，所以需要它。
- 湖泊没有挖空：琵琶湖是滋贺县的一部分。

## 其他国家的州和省 {#the-states-and-provinces-of-other-countries}

还有五个国家有像日本那样的地图，每个国家各自导入，应用只会带上用到的那些。

| `map`                                           | 形状                                       | 代码                                | `focus` 还接受                                                                                              |
| ----------------------------------------------- | ------------------------------------------ | ----------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `@soroe/maps/united-states` 的 `unitedStates`   | 50 个州和华盛顿哥伦比亚特区                | ISO 3166-2：`US-CA`                 | `northeast`、`midwest`、`south`、`west`                                                                     |
| `@soroe/maps/china` 的 `china`                  | 31 个省、自治区、直辖市以及香港、澳门      | ISO 3166-2：`CN-GD`                 | `north-china`、`northeast-china`、`east-china`、`south-central-china`、`southwest-china`、`northwest-china` |
| `@soroe/maps/united-kingdom` 的 `unitedKingdom` | 苏格兰、威尔士、北爱尔兰和英格兰的九个地区 | 英国国家统计局：`E12000007`（伦敦） | `england`                                                                                                   |
| `@soroe/maps/france` 的 `france`                | 18 个大区                                  | ISO 3166-2：`FR-IDF`                | `metropolitan`（本土）、`overseas`（海外）                                                                  |
| `@soroe/maps/germany` 的 `germany`              | 16 个州                                    | ISO 3166-2：`DE-BY`                 |                                                                                                             |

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

- 名称有英语、日语和中文，法国和德国还有本国语言的名称。
- 这些地图用 `conic` 投影绘制，除了面积，也基本保持国家的形状。可以用 `projection` 更改。
- 在给出 `focus` 之前，相距很远的部分画在单独的框里：阿拉斯加（比例尺不到三分之一）和夏威夷，以及法国的五个海外大区，它们的比例尺各不相同。
  不要在不同的框之间比较面积。
- 波多黎各、关岛等美国领土，以及新喀里多尼亚和法属波利尼西亚有自己的国家代码，不在这些地图上。马恩岛和海峡群岛不是英国的一部分。
- 五大湖已从周围的州中挖空，较小的湖没有。

## 选择与缩放 {#choosing-and-zooming}

有了 `onSelect`，国家成为选项。点击、按 <kbd>Enter</kbd> 或 <kbd>Space</kbd> 会用国家的代码和行来调用它。
`selected` 是已选中的代码，也可以是多个；选中的国家轮廓变粗。

有了 `zoom`，地图上会出现放大、缩小和恢复全图的按钮。按住 <kbd>Ctrl</kbd> 或 <kbd>⌘</kbd> 时滚轮可以缩放，触控板上的双指捏合也是如此；
拖动可以移动地图。各种投影都一样，只是在圆形地图上，拖动会[转动地球仪](#the-globe)。在触摸屏上用双指缩放和移动。显示整张地图时，单指滚动页面；放大之后，单指移动地图。`maxZoom` 指定最多能放大多少倍（省略时为 8）。

小得看不见的国家在有数据时会有一个圆点：新加坡、马耳他和太平洋的大多数岛屿。`markers="all"` 给每个小国都加上圆点，
`markers="none"` 则都不加。

## 看不见地图时 {#without-seeing-the-map}

- 每张地图下方的“数据表”可以把各行展开为表格。`table={false}` 去掉这个链接，但保留给屏幕阅读器的表格。
- <kbd>Tab</kbd> 只在地图上停一次。方向键移到该方向上最近的国家，输入字母会移到下一个名称以该字母开头的国家。
  获得焦点的国家沿轮廓有一条线，并显示名称和数值。
- 在带 `zoom` 的地图上，<kbd>+</kbd>、<kbd>-</kbd> 和 <kbd>0</kbd> 可以缩放。
- <kbd>Esc</kbd> 可以在指针或焦点不动的情况下收起名称和数值。
- 颜色不是唯一的标志。图例写出各级或类别的名称，每个国家都说出自己的值，`patterns` 还会加上线条和圆点。

## 轮廓 {#the-outlines}

轮廓来自 [Natural Earth](https://www.naturalearthdata.com/) 5.1.1 的“Admin 0 – Countries”，单个国家的州和省来自
“Admin 1 – States, Provinces”。Natural Earth 属于公有领域：
不需要许可，也不需要署名。想写出它的名称时，`map.source` 里有。

| 导入                                            | 数据来源             | 形状数 | 大小   | Gzip 后 |
| ----------------------------------------------- | -------------------- | ------ | ------ | ------- |
| `@soroe/maps/light` 的 `light`                  | 1:110m，小国用 1:50m | 242    | 46 KB  | 30 KB   |
| `@soroe/maps/detailed` 的 `detailed`            | 1:50m                | 242    | 231 KB | 152 KB  |
| `@soroe/maps/japan` 的 `japan`                  | 1:10m                | 47     | 38 KB  | 26 KB   |
| `@soroe/maps/united-states` 的 `unitedStates`   | 1:10m                | 51     | 51 KB  | 36 KB   |
| `@soroe/maps/china` 的 `china`                  | 1:10m                | 33     | 45 KB  | 31 KB   |
| `@soroe/maps/united-kingdom` 的 `unitedKingdom` | 1:10m                | 12     | 17 KB  | 12 KB   |
| `@soroe/maps/france` 的 `france`                | 1:10m                | 18     | 18 KB  | 12 KB   |
| `@soroe/maps/germany` 的 `germany`              | 1:10m                | 16     | 15 KB  | 11 KB   |

不传 `map` 时，`WorldMap` 绘制 `light`。其他地图只有导入了才会进入应用。
要只在显示单个国家的页面加载它，请在那个页面用 `import()` 导入。

在 Natural Earth 的都道府县中，鹿儿岛县的八个岛（奄美大岛及其周围的岛、长岛、狮子岛）被算在冲绳县或熊本县。
`japan` 把它们放回了鹿儿岛县。

其他国家的地图比 Natural Earth 的点更少，相邻的州仍然共用同一条边界。各个形状的面积都与官方数字比较过。
没有韩国，是因为它没有通过这项检查：在 Natural Earth 中，釜山和光州的面积不到实际的一半。

### 边界有争议的地方 {#where-a-border-is-disputed}

Soroe 对任何边界都不持立场。轮廓原样使用 Natural Earth 的数据，而 Natural Earth 按事实上（_de facto_）控制一个地区的一方来画边界，
不按主张来画。由此得到的结果包括：

- 克里米亚画为俄罗斯的一部分。
- 台湾、科索沃、巴勒斯坦和西撒哈拉各是单独的形状（`TW`、`XK`、`PS`、`EH`）。北塞浦路斯和索马里兰也是；
  它们没有 ISO 代码，名为 `CYN` 和 `SOL`。
- 在克什米尔，控制线就是边界，锡亚琴冰川在两张地图中都是单独的形状（`KAS`）。
- 择捉岛、国后岛、色丹岛和齿舞群岛在 `light` 中没有绘制。在 `detailed` 中，它们画为俄罗斯的一部分；齿舞群岛只画了其中三个岛，
  其余的太小。下一节说明怎样把它们画为日本的一部分。
- 竹岛（独岛）和尖阁诸岛（钓鱼岛）太小，两张地图都没有绘制。
- 在都道府县地图上，`japan` 不绘制由俄罗斯控制、日本主张主权的择捉岛、国后岛、色丹岛和齿舞群岛。
  从同一处导入的 `japanWithNorthernTerritories` 像日本出版的地图那样，把它们画为北海道的一部分。
  尖阁诸岛（钓鱼岛）在两者中都属于冲绳县，竹岛（独岛）在两者中都没有。
- 在中国地图上，`china` 不绘制中华人民共和国主张主权但并未控制的台湾。从同一处导入的 `chinaWithTaiwan` 像中国出版的地图那样，
  把它画为 `CN-TW`。在两者中，阿克赛钦都属于中国，阿鲁纳恰尔邦都不属于；南海诸岛太小，都没有绘制。

如果你的应用需要另一种视角，请传入自己的地图。Natural Earth 按大约三十个国家各自的视角发布 1:10m 的国家数据，每个视角一个文件。

### 把北方领土画为日本的一部分 {#the-northern-territories-as-part-of-japan}

`withNorthernTerritories` 生成一张地图，像日本制作的地图那样，把择捉岛、国后岛、色丹岛和齿舞群岛画为日本的一部分。
它可以用于 `light` 或 `detailed`，地图的其他部分不变。请在组件之外调用一次：

```tsx file=src/JapanWithIslands.tsx live=420
import { detailed } from '@soroe/maps/detailed';
import { withNorthernTerritories, WorldMap } from '@soroe/maps/react';

const map = withNorthernTerritories(detailed);

export default function JapanWithIslands() {
  return <WorldMap label="Japan" map={map} focus="JP" only aspect={4 / 3} />;
}
```

轮廓是 Natural Earth 的 1:50m 数据，与 `detailed` 相同。在 Natural Earth 发布的日本视角的文件里，这些岛屿也是日本的一部分。
那个文件在克里米亚、西撒哈拉等地方的画法也不同，`withNorthernTerritories` 不改动这些地方。

### 自己的轮廓 {#your-own-outlines}

`map` 接受任何带代码的形状：以另一种方式绘制的国家，或一个国家的州或省。`mapFromGeoJson` 用经纬度的 GeoJSON
文件中的要素生成数据：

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

代码不是国家的形状，使用数据给出的名称，或你在 `names` 中写的名称。数据把每个角保留到一度的两位小数，约一公里，可以用 `precision` 更改；
`encodeRings` 和 `decodeRings` 写入和读取轮廓的文本，并把每个角保持在数据的精度上。
精细的文件请先简化再传入：地图会绘制它收到的每一个角。

## 样式 {#styles}

打包工具构建应用时，样式随地图一起加入，和 Soroe UI 的组件一样。有两种情况需要加一行：

- hono/jsx 在服务器上绘制、又没有 CSS 打包工具的页面，在 `UiProvider` 内放一次 `<MapStyles />`。它接受严格的 Content-Security-Policy 的 `nonce`。
- 完全没有构建的页面，在 `@soroe/ui/styles.css` 之后链接 `@soroe/maps/styles.css`。

<!-- props: MapStylesProps -->

## 这里没有的 {#what-is-not-here}

城市、道路、河流以及街道地图上的其他内容；在地图上放自己的点和线；上面没有列出的国家的州和省的数据（请传入自己的数据）。
要找路的地图，请使用地图服务。

<!-- translated from: 6bc45d1962e1 -->
