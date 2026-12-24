# 端末の枠

`DeviceFrame` は、スマートフォン、タブレット、ノートパソコン、モニターの絵で、写真やアプリの一部を囲みます。アプリの紹介ページや、スマートフォンでの見え方を
示すときに使います。

```tsx file=src/Hero.tsx live=520
import { DeviceFrame } from '@soroe/ui/react';

// A screenshot of your app goes here: '/screens/home.png'
const SCREEN = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="402" height="874"><rect width="402" height="874" fill="#eef3ff"/>' +
    '<rect x="24" y="24" width="354" height="220" rx="16" fill="#5b7cfa"/><rect x="24" y="268" width="354" height="96" rx="16" fill="#fff"/>' +
    '<rect x="24" y="380" width="354" height="96" rx="16" fill="#fff"/><rect x="24" y="492" width="354" height="96" rx="16" fill="#fff"/></svg>',
)}`;

export default function Hero() {
  return (
    <DeviceFrame device="iphone18pro" width={220} background="#eef3ff">
      <img src={SCREEN} alt="The home screen: a banner and three orders" />
    </DeviceFrame>
  );
}
```

- `device` には、`iphone18pro` から `monitor4k` まで 83 機種の id を渡します。エディターの補完に一覧が出ます
- `width` は、端末全体を描く幅です。置いた場所の幅は超えません。スクリプトを使わずに縮むので、サーバーが書いたページでも最初から正しい大きさです
- 端末の絵は Soroe が描いた簡単な形です。メーカーのロゴや画像は使っていません

## 画面に映すもの {#what-is-on-the-screen}

写真、動画、`<iframe>` は画面いっぱいに広がり、画面より長い分は下が切れます。ほかのものは本物と同じ大きさの画面に並んでから、端末と一緒に縮みます。
スマートフォンのカメラは画面の上の帯にあるので、アプリに重なりません。`background` は画面と帯の両方の色です。

```tsx file=src/Preview.tsx live=420
import { DeviceFrame, Heading, Muted, Stack } from '@soroe/ui/react';

export default function Preview() {
  return (
    <DeviceFrame device="ipadair11" landscape width={480}>
      <Stack style={{ padding: 32 }}>
        <Heading level={2}>Orders</Heading>
        <Muted>Nothing to pack. All 12 orders are on their way.</Muted>
      </Stack>
    </DeviceFrame>
  );
}
```

- `landscape` はスマートフォンやタブレットを横にします
- CSS の `@media` が見るのは、これまでどおりウィンドウの幅です。`@container` なら端末の画面の幅が分かります。[`Frame`](./frames.md) などの
  `<iframe>` に入れたページは、端末の画面を自分のウィンドウとして扱います
- 画面より長いものは切れます。スクロールさせるには、`height: 100%` と `overflow: auto` を付けた要素に入れます
- 小さく描くと、ボタンも文字も小さくなります。操作したり読んだりするものには、`width` を大きめに渡します

## 斜めから見せる {#from-another-side}

`angle` は端末の向きを変えます。`left`、`right`、`above`、`below`、`corner` か、自分で決めた角度を渡します。`onAngle` を渡すと、使う人もドラッグか
矢印キーで向きを変えられます。ダブルクリックか `Home` で正面に戻ります。

```tsx file=src/Turn.tsx live=520
import { DeviceFrame, type DeviceAngle } from '@soroe/ui/react';
import { useState } from 'react';

export default function Turn() {
  const [angle, setAngle] = useState<DeviceAngle>({ x: 0, y: 30 });
  return (
    <DeviceFrame device="pixel11" width={220} background="#d8f3dc" angle={angle} onAngle={setAngle}>
      <p style={{ padding: 24 }}>Drag me</p>
    </DeviceFrame>
  );
}
```

- `onAngle` を渡している間は、押すと端末の向きが変わり、画面の中のものは押せません。中のアプリを操作してもらうときは外します
- タッチ画面では、横になぞると向きが変わり、縦になぞるとページがスクロールします
- 動きを減らす設定の人には、途中の動きを見せずに新しい `angle` にします

## 機種を選ぶメニュー {#a-menu-of-devices}

`devices` には全機種の `id`、`name`、`group`、`kind`、`width`、`height` が入っています。

```tsx file=src/Pick.tsx live=460
import { DeviceFrame, devices, Select, Stack } from '@soroe/ui/react';
import { useState } from 'react';

const phones = devices.filter(({ group }) => group === 'iPhone' || group === 'Android phones');

export default function Pick() {
  const [id, setId] = useState('iphone17');
  const device = phones.find((one) => one.id === id) ?? { width: 390, height: 844 };
  return (
    <Stack>
      <Select aria-label="Device" value={id} onChange={(e) => setId(e.currentTarget.value)}>
        {phones.map((one) => (
          <option key={one.id} value={one.id}>
            {one.name}
          </option>
        ))}
      </Select>
      <DeviceFrame device={device} width={160}>
        <p style={{ padding: 24 }}>Your app</p>
      </DeviceFrame>
    </Stack>
  );
}
```

一覧にない端末では、画面の大きさを CSS のピクセルで渡します。`kind` はどの形で描くかです。スマートフォンは `island`、`notch`、`punch`、`home`、
ほかは `tablet`、`laptop`、`monitor` から選びます。省くと大きさで決まります。

```tsx file=src/Own.tsx
import { DeviceFrame } from '@soroe/ui/react';

export default function Own() {
  return (
    <DeviceFrame device={{ width: 1280, height: 800, kind: 'tablet', name: 'Till' }}>
      <iframe src="/till" title="The till" />
    </DeviceFrame>
  );
}
```

<!-- props: DeviceFrame -->

<!-- translated from: c4805c0eda2e -->
