# 当前位置

`LocationButton` 获取设备的当前位置：用来查找附近的店铺，或填写地址。它只把位置交给应用，不会发送到任何地方。

```tsx file=src/Nearby.tsx
import { LocationButton, TextField, type CurrentLocation } from '@soroe/ui/react';
import { useState } from 'react';

export default function Nearby({ onSearch }: { onSearch: (query: string) => void }) {
  const [address, setAddress] = useState('');
  const near = ({ latitude, longitude }: CurrentLocation) => {
    setAddress('');
    onSearch(`${latitude.toFixed(3)},${longitude.toFixed(3)}`);
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(address);
      }}
    >
      <TextField
        aria-label="Address"
        value={address}
        onChange={(e) => setAddress(e.currentTarget.value)}
      />
      <LocationButton onLocate={near} errors={{ denied: 'Type an address instead.' }} />
    </form>
  );
}
```

- 只有按下按钮之后，浏览器才会询问用户；打开页面时不会询问。在按钮旁写明位置的用途，可以帮助用户决定
- 浏览器询问和测量期间，按钮会等待。找到位置时，屏幕阅读器会读出来
- 请始终留有别的办法，例如上面的输入框：很多人会拒绝，而电脑上的位置常常会差几公里

<!-- props: LocationButton -->

## 应用得到什么 {#what-the-app-gets}

`CurrentLocation` 包含：

- `latitude` 和 `longitude`：纬度和经度，单位是度
- `accuracy`：误差，单位是米。在往那个地方寄送东西之前，请显示误差，或请用户确认
- `altitude`：高度，单位是米；设备无法得知时为 `undefined`
- `time`：测量的时刻，计数方式与 `Date.now()` 相同

位置会透露一个人的很多信息。请不要发送超出需要的精度：小数点后两位大约是一公里，三位大约是一百米。

每按一次按钮，组件只获取一次位置，不会持续跟踪移动中的人。

## 没有得到位置时 {#when-there-is-no-location}

原因和接下来该做什么，会作为警告显示在按钮旁边。`onError` 会收到下面四个词之一：

- `denied`：用户、浏览器或设备的设置，或放置 `<iframe>` 的页面拒绝了
- `unavailable`：设备不知道自己在哪里
- `timeout`：用时超过了 `timeout`（默认 15 秒）。用户回答询问所用的时间在 2 分钟以内不计入
- `unsupported`：页面不是 `https`（或 `localhost`），或浏览器没有定位功能

被拒绝过的浏览器可能不会再次询问，需要用户自己更改设置。如果应用知道更好的下一步，可以用 `errors` 来说明。其他网站用 `<iframe>` 嵌入你的页面时，该 `<iframe>` 需要 `allow="geolocation"`。

## 自己的按钮 {#your-own-button}

`useCurrentLocation` 是不绘制任何内容的同一功能，用于地图上的按钮或自己制作的画面。它给出 `state`（`idle` 或 `locating`）、最后找到的 `location`、`error` 和 `locate`。请在按下按钮时调用 `locate`，这样用户才明白浏览器为什么询问。

```tsx file=src/WhereAmI.tsx
import { Button, useCurrentLocation } from '@soroe/ui/react';

export default function WhereAmI() {
  const { state, location, error, locate } = useCurrentLocation({ accurate: true });
  return (
    <div>
      <Button busy={state === 'locating'} onClick={locate}>
        Where am I?
      </Button>
      <p role="status">{location && `Within ${Math.round(location.accuracy)} m`}</p>
      <p role="alert">{error && 'Your location could not be found.'}</p>
    </div>
  );
}
```

`source` 可以用别的方式代替浏览器来获取位置：测试中的固定地点，或应用所在外壳提供的位置。

<!-- translated from: b3024136c0de -->
