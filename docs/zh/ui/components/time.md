# 时钟与计时器 {#clocks-and-timers}

显示会走动的时间的部件：`Clock` 是现在的时刻，`Countdown` 是距离某个时刻还剩多久，`Stopwatch` 向上计时，`Timer` 向下计时。在表单里选择时间，请看[日期和时间](./dates.md)里的 `TimeSelect`。

## 时钟 {#a-clock}

```tsx file=src/Clocks.tsx live=220
import { Clock, Stack } from '@soroe/ui/react';

export default function Clocks() {
  return (
    <Stack row gap="xl">
      <Clock variant="analog" seconds />
      <Clock seconds date />
      <Clock timeZone="Asia/Tokyo" date />
    </Stack>
  );
}
```

- `variant="analog"` 是带指针的表盘。屏幕阅读器得到的是文字形式的时间
- `timeZone` 接受 IANA 名称，例如 `Asia/Tokyo`。省略时，或传入浏览器不认识的名称时，使用设备的时区。加上 `date` 会在时间下方显示日期：在别的时区可能是另一天
- `hour12` 指定 12 小时制或 24 小时制。省略时，按该语言所在国家的习惯
- 每到整秒更新一次，没有 `seconds` 时每到整分更新一次，并与页面上其他时钟在同一瞬间更新
- 时间变化时不会朗读。屏幕阅读器读到时钟时才读出时间

服务器不知道读者的时间。所以在浏览器绘制一次之前，数字是 `--:--`，表盘没有指针，也不会出现两边内容不一致的警告。传入 `now` 后，时钟显示那个时刻并停住，在服务器上也一样：

```tsx file=src/Opened.tsx
import { Clock } from '@soroe/ui/react';

export default function Opened() {
  return <Clock now="2026-12-24T01:23:45Z" timeZone="Europe/Paris" hour12={false} />;
}
```

<!-- props: Clock -->

## 倒计时 {#countdown}

距离某个时刻（例如促销开始）还有多少天、小时、分钟和秒：

```tsx file=src/Sale.tsx live=140
import { Countdown } from '@soroe/ui/react';

const NEW_YEAR = new Date(new Date().getFullYear() + 1, 0, 1);

export default function Sale() {
  return <Countdown to={NEW_YEAR} label="Until the new year" />;
}
```

- 单位的名称来自浏览器，使用应用的语言。没有为此打包任何数据
- 剩余时间向上取整到秒，所以恰好在那个时刻到来时全部变成 0。之后一直是 0
- 页面打开期间那个时刻到来时，`onDone` 会被调用一次。打开时已经过去的时刻不会调用
- `noSeconds` 不显示秒。数字每分钟变化一次
- `label` 告诉屏幕阅读器将要到来的是什么。屏幕阅读器读到这里时用文字读出数字，变化时不会朗读
- 和时钟一样，在浏览器绘制一次之前数字是 `--`，除非用 `now` 给出开始计算的时刻

要在句子里写“3 天后”这样的文字，请用 `RelativeTime`。

<!-- props: Countdown -->

## 秒表 {#stopwatch}

```tsx file=src/Laps.tsx live=260
import { Stopwatch } from '@soroe/ui/react';

export default function Laps() {
  return <Stopwatch onLap={(lap, total) => console.log(lap, total)} />;
}
```

- `precision` 是显示的精度：`'second'`（`1:05`）、`'tenth'`（`1:05.3`）或 `'centisecond'`（`1:05.32`）。时间只截断，不向上取整，所以不会显示还没到的时间
- 最新的计次在最上面。每一行有这次计次用了多久，以及从开始算起的时间。`noLaps` 不显示计次
- 它带有 `role="timer"`。屏幕阅读器读到这里时读出时间；每次计次都会朗读，但不会每次跳动都朗读

<!-- props: Stopwatch -->

## 计时器 {#timer}

```tsx file=src/Tea.tsx live=260
import { Timer } from '@soroe/ui/react';

export default function Tea() {
  return <Timer duration={180} label="Tea" onDone={() => console.log('The tea is ready')} />;
}
```

- 圆环显示还剩多少。它每秒走一格；对要求减少动态效果的人，不做平滑移动
- 开始按钮旁边的按钮增加 `extendBy` 秒（省略时为一分钟）。时间已到的计时器会带着增加的时间继续走。`extendBy={0}` 不显示这个按钮
- 时间到时 `onDone` 被调用一次。计时器不发出声音，也不发送通知：这由应用在这里完成
- 它带有 `role="timer"`。屏幕阅读器会在还剩 10 分钟、5 分钟、1 分钟、30 秒和 10 秒时（只限比计时器总时间短的节点），以及时间到时听到提示
- 改变 `duration` 会让计时器回到开头

<!-- props: Timer -->

## 时间是怎样计算的 {#how-the-time-is-kept}

这里的部件都不数“滴答”的次数。秒表和计时器记住开始的时刻，每次绘制时重新读取设备的时钟，所以时间是两次读数之差。浏览器会把后台标签页的定时器放慢到每秒一次，之后放慢到每分钟一次。即便如此，显示的时间仍然正确，标签页一回到前台就会重新绘制。

计时器的结束也是一个时刻。在后台标签页里，`onDone` 最多可能晚一秒；标签页在后台很久之后，最多可能晚一分钟。如果无论标签页处于什么状态都必须准时告知结束，请从服务器或 worker 发出。

读取的是设备的时钟（`Date.now()`）。如果在秒表运行时时钟被往回调，那一段算作没有经过时间，不会倒扣。

## 自己的布局 {#a-layout-of-your-own}

`useStopwatch` 和 `useTimer` 以值的形式给出同样的内容，不绘制任何东西：

```tsx file=src/Round.tsx live=120
import { Button, Stack, formatElapsed, useStopwatch } from '@soroe/ui/react';

export default function Round() {
  const watch = useStopwatch({ precision: 'tenth' });
  return (
    <Stack row gap="m">
      <Button onClick={watch.running ? watch.pause : watch.start}>
        {watch.running ? 'Pause' : 'Start'}
      </Button>
      <span role="timer">{formatElapsed(watch.elapsed, 'tenth')}</span>
    </Stack>
  );
}
```

- `useStopwatch({ precision })` 给出 `elapsed`（毫秒）、`running`、`laps`（每次计次用了多久），以及 `start`、`pause`、`reset` 和 `lap`。`lap()` 返回这次计次用了多久和从开始算起的时间
- `useTimer({ duration, onDone })` 给出 `remaining` 和 `total`（毫秒）、`running`、`done`，以及 `start`、`pause`、`reset` 和 `extend(seconds)`
- `formatElapsed(milliseconds, precision)` 按秒表的写法写出时间。要像播放器那样只写到秒，可以用[播放](./playback.md#times)里的 `formatTime`

```tsx file=src/elapsed.ts
import { formatElapsed } from '@soroe/ui/react';

formatElapsed(65_320); // '1:05.32'
formatElapsed(65_320, 'tenth'); // '1:05.3'
formatElapsed(3_600_000, 'second'); // '1:00:00'
```

<!-- translated from: faf06568b05f -->
