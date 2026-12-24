# 街道地图

`@soroe/street-map` 用 Soroe UI 的外观显示可以一直放大到街道的地图：带气泡的图钉、靠得很近时合并的图钉、使用者的当前位置，以及询问地点的字段。它是一个独立的包，不用这种地图的应用不会包含它。要给各国着色的世界地图，请用 [`@soroe/maps`](./maps.md)。

> `@soroe/street-map` 还不在 npm 上。它的名称注册之后，会随下一个版本发布；在那之前，它在仓库的 `packages/street-map` 中。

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

地图由 [MapLibre GL JS](https://maplibre.org/)（`maplibre-gl`，BSD-3-Clause）绘制。它不在 `@soroe/street-map` 里面：你把它装在旁边，想更新时就更新。它在第一张地图出现时才加载，而不是随应用一起加载。

[组件目录](https://aozame-io.github.io/soroe/demo/ui/)用一个虚构的小镇展示这个地图。

## 地图从哪里来 {#where-the-map-comes-from}

`map` 指定地图的来源。没有默认来源：不会从你没有写明的地方加载任何内容。提供地图的服务器会得知浏览者的 IP 地址和浏览器。

| `map`                                    | 内容                                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------------------ |
| `{ tiles: 'https://…/{z}/{x}/{y}.png' }` | 并排显示的图片。不需要其他设置                                                       |
| `{ style: 'https://…/style.json' }`      | 在设备上绘制的线、面和文字。任何缩放级别都清晰。需要 [`worker`](#a-map-with-a-style) |

以下四个来源的说明以 2026 年 12 月它们各自页面的内容为准。条款会变，上线前请再读一遍。

| 来源                                                  | 密钥   | 适合                       | 注意                             |
| ----------------------------------------------------- | ------ | -------------------------- | -------------------------------- |
| [OpenStreetMap 自己的瓦片](#openstreetmaps-own-tiles) | 不需要 | 试用、小型应用             | 大量使用可能会在没有通知时被封禁 |
| [OpenFreeMap](#openfreemap)                           | 不需要 | 可以接受没有保证的上线应用 | 不保证一直可用                   |
| [地理院瓦片](#gsi-tiles-japan)                        | 不需要 | 日本的地图                 | 只有日本细到街道                 |
| [自己存放的 PMTiles](#your-own-pmtiles)               | 不需要 | 不依赖任何人的应用         | 需要存放文件，全世界约 120 GB    |

出售地图的公司会给你同样两种形式、带密钥的地址。任何人都能读到这个密钥，所以请设置为只对你的网站有效。

### OpenStreetMap 自己的瓦片 {#openstreetmaps-own-tiles}

`https://tile.openstreetmap.org/{z}/{x}/{y}.png` 由 OpenStreetMap Foundation 依靠捐赠和志愿者运营。它的[政策](https://operations.osmfoundation.org/policies/tiles/)没有禁止盈利的应用，但不作任何保证：大量使用的应用可能会在没有通知时被封禁。它还要求：

- 来源写在地图上看得见的地方。地图会自动做到。
- 浏览器要说明请求来自哪个网站。带有 `Referrer-Policy: no-referrer` 的页面会隐藏它，因此会被拒绝。
- 不预先批量加载瓦片，也不为离线使用而保存。

### OpenFreeMap {#openfreemap}

[OpenFreeMap](https://openfreemap.org/) 以样式的形式提供 OpenStreetMap 的数据，不需要密钥，不限制请求数量，盈利的应用也可以使用。它的[条款](https://openfreemap.org/tos/)写明服务随时可能停止。也可以在自己的服务器上运行它。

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

### 地理院瓦片（日本） {#gsi-tiles-japan}

日本国土地理院以瓦片形式提供日本的地图。实时加载它们的网站或应用[不需要申请](https://www.gsi.go.jp/LAW/2930-qa.html)，只需写明来源并链接到[瓦片一览](https://maps.gsi.go.jp/development/ichiran.html)。`credit` 会代替 OpenStreetMap 显示：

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

### 自己存放的 PMTiles {#your-own-pmtiles}

[Protomaps](https://docs.protomaps.com/basemaps/downloads) 把 OpenStreetMap 的数据做成一个文件（`.pmtiles`），任何能响应范围请求的存储都可以提供它，不需要瓦片服务器。全世界约 120 GB，可以用它的工具截取你需要的区域。请把文件复制到自己的存储：不建议直接链接到他们的文件。

MapLibre 通过 `pmtiles` 包读取这种文件，在应用启动的地方设置一次即可：

```ts nocheck
import { addProtocol } from 'maplibre-gl';
import { Protocol } from 'pmtiles';

addProtocol('pmtiles', new Protocol().tile);
```

这样，样式中来源的地址就写成 `pmtiles://https://example.com/japan.pmtiles`。Protomaps 为它的文件准备了[现成的样式](https://docs.protomaps.com/basemaps/maplibre)。

### 边界和地名 {#borders-and-names-of-places}

边界画在哪里、是否画出、地名怎么写，都由你加载的地图的制作者决定。不同来源的做法不同，几个国家都主张的地区也是如此。Soroe UI 原样绘制得到的内容，不持任何立场。选择来源之前，请先查看对你的读者重要的地区。

## 地图来源的显示 {#whom-the-map-is-from}

来源始终带着链接显示在地图的角落。它不能关闭，在小屏幕上也不会被隐藏，因为地图数据的许可证这样要求，[OpenStreetMap](https://osmfoundation.org/wiki/Attribution) 也在其中。

- 使用 `tiles` 时，显示 `© OpenStreetMap`，或你在 `credit` 中写的名称。
- 使用 `style` 时，先显示你在 `credit` 中写的名称，再显示样式中写明的来源。两者都没有时，显示 `© OpenStreetMap`。

`credit` 可以写一个或多个：`credit: [{ text: 'City of Kyoto' }, { text: '© OpenStreetMap', href: '…' }]`。

## 使用样式的地图 {#a-map-with-a-style}

MapLibre 在 worker 中读取样式的数据，worker 是由你的应用提供的脚本。没有它，使用 `tiles` 的地图可以工作，使用 `style` 的则不行。

```sh
mkdir -p public/maplibre
cp node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs public/maplibre/
```

然后传入它的地址：`worker="/maplibre/maplibre-gl-worker.mjs"`。更新 `maplibre-gl` 后请重新复制，两者的版本必须相同。MapLibre 在一个页面中只有一个这样的地址，所以如果你的应用自己也使用 MapLibre，两者会使用同一个 worker。

会倾斜地图或把它画成地球仪的样式会被展平，这样图钉才会在正确的位置。

## 深色主题 {#the-dark-theme}

`darkMap` 是深色主题使用的另一个 `map`。它和 Soroe UI 的其他部分一样，跟随页面的主题。省略时地图保持不变，只有图钉和按钮变暗。许多样式来源都有深色样式，图片瓦片则很少有。

## 地图打开时的位置 {#where-the-map-opens}

没有 `center` 时，所有图钉都在视野内。有 `center` 和 `zoom` 时，地图从那里打开；`zoom` 为 `0` 是整个世界，`10` 左右是一座城市，`16` 是几条街道。应用之后改变它们时，地图会移动过去。之后到来的图钉也会进入视野，直到使用者移动地图为止。

`onMove` 告诉你地图停在哪里以及它的边界：可以向服务器查询这个范围内的地点。

地图高 400 像素，除非 `className` 指定了其他高度。

## 图钉 {#pins}

图钉有 `id`、`title`、`latitude` 和 `longitude`。按下会打开气泡，显示它的 `title` 和 `text`。`details` 可以在标题下方绘制其他内容，例如图片和按钮：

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

`color` 给图钉指定颜色。请在 `title` 或 `text` 中也用文字说明颜色的含义：不是每个人都能分辨颜色。

打开哪个气泡由地图保存。要由应用打开，请把图钉的 `id` 传给 `selected`，并监听 `onSelect`。

纬度或经度不是地球上的地点的图钉不会显示。

### 大量图钉 {#many-pins}

彼此距离小于 48 像素的图钉会合并成一个并显示数量。按下后地图会放大到能够区分它们；位置完全相同的会以列表打开。`group={false}` 让它们全部分开，视野内最多 500 个；超过时会重新合并，以免页面变慢。

十万个图钉也能工作，但它们都要先传到浏览器。超过几千个时，请用 `onMove` 只加载视野内的。

## 使用者的位置 {#where-the-person-is}

`location` 标出使用者所在的地点。带有 `accuracy`（米）时，圆圈表示误差范围，地点列表会写出到每个地点的距离。`location` 改变时，地图会移动过去。

地图不会向浏览器询问使用者的位置。浏览器会请求使用者许可，所以请在使用者按下按钮时再询问。`actions` 可以把这样的按钮放在地图上：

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

## 询问地点 {#asking-for-a-place}

`PlaceField` 询问地点：送货地址、会合地点、拍照的地方。按下地图，图钉就放在那里。也可以写入纬度和经度，或通过搜索查找。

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

`onChange` 传入选中的地点，地点被移除时传入 `null`。有 `name` 时，表单以 `35.6812, 139.7671` 的形式发送它，最多六位小数（约 10 厘米）。

### 按地址查找地点 {#finding-a-place-by-its-address}

本包不含任何地址，也不向任何服务查询。`search` 是你的应用中进行查询的函数：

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

它返回带有 `title`、`latitude` 和 `longitude` 的地点，显示前 20 个。它在使用者按 Enter 键或按钮时调用，输入过程中不调用：许多服务按查询次数计费，而 [OpenStreetMap 的 Nominatim](https://operations.osmfoundation.org/policies/nominatim/) 禁止每输入一个字就查询，并且整个应用每秒只允许一次查询。

## 键盘和屏幕阅读器 {#keyboard-and-screen-readers}

| 操作                  | 结果                                                                  |
| --------------------- | --------------------------------------------------------------------- |
| 在地图上按方向键      | 地图移动                                                              |
| 在地图上按 `+` 和 `-` | 缩放                                                                  |
| 在地图上按 Enter      | 有 `onPress` 时，与按下地图中央相同；在 `PlaceField` 中，图钉放在中央 |
| Tab                   | 从地图到图钉（只停一次），再到按钮                                    |
| 在图钉上按方向键      | 移动到下一个图钉                                                      |
| 在图钉上按 Enter      | 打开气泡；Escape 关闭它并回到图钉                                     |

地图的画面无法朗读，所以重要的内容也用文字提供：上方的按钮打开所有地点的列表，`list="open"` 从一开始就显示它，`PlaceField` 可以用数字输入地点。`label` 是地图的名称。

## 在长页面中 {#in-a-long-page}

和人们熟悉的一样，滚轮和单指会移动地图。在长页面中间，这会让只想继续往下读的人停住。加上 `polite` 后，它们移动的是页面，地图则用 Ctrl 或 ⌘ 加滚轮，或双指来移动。有人尝试移动地图时，会显示这个方法。

## 没有地图时 {#when-there-is-no-map}

地图加载期间会稍等片刻再提示，因此很快就能显示的地图不会闪烁。有一部分没有到达时，其余部分保留，并显示重试按钮。完全没有地图时，会说明原因，并用地点列表代替地图。`onError` 会通知应用；`error.kind` 是以下之一：

| `kind`   | 原因                                                                        |
| -------- | --------------------------------------------------------------------------- |
| `webgl`  | 浏览器无法绘制：MapLibre 需要 WebGL 2，一些旧设备或受限制的设备没有它       |
| `engine` | 无法加载 MapLibre 或它的 worker（装了 `maplibre-gl` 吗？`worker` 正确吗？） |
| `map`    | 无法读取样式                                                                |

## 文字和语言 {#words-and-language}

文字跟随 `UiProvider`：英文、日文或中文。`locale` 设置单个地图的语言，`words` 替换个别文字：`words={{ here: 'Your van' }}`。地图里的地名由来源决定。

## 在服务器上 {#on-a-server}

服务器绘制地图的外框，地图本身在浏览器中出现。用打包工具构建应用时，样式随组件一起提供。hono/jsx 在没有 CSS 打包工具的服务器上绘制的页面，需要放一个 `<StreetMapStyles />`。不经构建的页面，在 `@soroe/ui/styles.css` 之后链接 `@soroe/street-map/styles.css`。

## 尚未提供 {#not-here-yet}

你自己的线和面（路线、配送区域）、地图的旋转和倾斜，以及离线使用的地图。

## Props {#props}

### StreetMap {#streetmap}

<!-- props: StreetMapProps -->

图钉：

<!-- props: MapPin -->

使用瓦片的 `map`：

<!-- props: MapTiles -->

使用样式的 `map`：

<!-- props: MapStyle -->

### PlaceField {#placefield}

<!-- props: PlaceFieldProps -->

<!-- translated from: a7ffe10ff86d -->
