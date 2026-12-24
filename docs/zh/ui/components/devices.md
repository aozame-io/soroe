# 设备边框

`DeviceFrame` 用手机、平板、笔记本电脑或显示器的图形，把图片或应用的一部分框起来。可用于介绍应用的页面，或展示某个内容在手机上的样子。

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

- `device` 是 83 种机型之一的 id，从 `iphone18pro` 到 `monitor4k`。编辑器会列出它们
- `width` 是整个设备绘制的宽度。它不会超出所在位置的宽度，而且不需要脚本，所以由服务器生成的页面一开始就是正确的大小
- 设备是 Soroe 自己画的简单图形，不含厂商的标志或图片

## 屏幕上的内容 {#what-is-on-the-screen}

图片、视频和 `<iframe>` 会铺满屏幕，比屏幕长的部分在底部被裁掉。其他内容先在与真实屏幕一样大的屏幕上排版，再随设备一起缩小。手机的摄像头位于屏幕上方单独的
区域，不会挡住你的应用。`background` 是这两处的颜色。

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

- `landscape` 把手机或平板横放
- CSS 中的 `@media` 查询的仍是窗口的宽度。`@container` 查询的是设备屏幕的宽度；放在 `<iframe>`（例如 [`Frame`](./frames.md)）里的页面会把设备屏幕当作自己的窗口
- 比屏幕长的内容会被裁掉。要让它滚动，请放进带有 `height: 100%` 和 `overflow: auto` 的元素
- 画得小，按钮和文字也会变小。需要用户操作或阅读的内容，请给更大的 `width`

## 从其他角度看 {#from-another-side}

`angle` 转动设备：`left`、`right`、`above`、`below`、`corner`，或自己指定的角度。传入 `onAngle` 后，用户也可以拖动或用方向键转动它。双击或按 `Home` 键回到正面。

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

- 传入 `onAngle` 期间，按住会转动设备，无法点到屏幕上的内容。要让用户操作里面的应用，就不要传入它
- 在触摸屏上，横向滑动会转动设备，纵向滑动会滚动页面
- 对于设置了减少动态效果的用户，会直接变为新的 `angle`

## 机型菜单 {#a-menu-of-devices}

`devices` 包含全部机型的 `id`、`name`、`group`、`kind`、`width` 和 `height`。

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

对于不在列表中的设备，请以 CSS 像素传入屏幕的尺寸。`kind` 决定画成什么样子：手机为 `island`、`notch`、`punch` 或 `home`，其他为 `tablet`、`laptop` 或 `monitor`。省略时由尺寸决定。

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
