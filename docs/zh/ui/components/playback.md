# 播放 {#playback}

声音和视频播放器共用的部分：`useMedia` 告诉你 `<audio>` 或 `<video>` 现在的状态，并能控制它；`MediaSeek` 是显示播放位置的滑轨；`MediaVolume` 是音量。

## 播放器 {#a-player}

`<audio>` 是应用自己放置的元素。把它的 ref 交给 `useMedia`，就得到 `state` 和 `controls`：

```tsx file=src/Player.tsx
import { PauseIcon, PlayIcon } from '@soroe/icons/react';
import { IconButton, MediaSeek, MediaVolume, Stack, useMedia } from '@soroe/ui/react';
import { useRef } from 'react';

export default function Player({ src }: { src: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const { state, controls } = useMedia(audioRef);
  return (
    <Stack row gap="m">
      <audio ref={audioRef} src={src} preload="metadata" />
      <IconButton
        icon={state.playing ? <PauseIcon /> : <PlayIcon />}
        label={state.playing ? 'Pause' : 'Play'}
        onClick={controls.toggle}
      />
      <MediaSeek
        time={state.time}
        duration={state.duration}
        buffered={state.buffered}
        onTimeChange={controls.seek}
      />
      <MediaVolume
        volume={state.volume}
        muted={state.muted}
        onVolumeChange={controls.setVolume}
        onMutedChange={controls.setMuted}
      />
    </Stack>
  );
}
```

`useMedia` 不绘制任何东西，也不接收按键。`state` 的值全部从元素读取，所以从别处做的改变（例如耳机上的按钮）也能看到。

- `playing`、`time`、`duration`、`buffered`、`volume`、`muted`、`rate`：元素的值。长度未知时 `duration` 为 0
- `waiting`：已要求播放，但数据还不够继续。请显示带文字的 `Spinner`
- `seeking`、`ready`、`ended`：分别表示正在跳到另一个时间、当前时间有内容可以显示、已到结尾
- `error`：`'aborted'`、`'network'`、`'decode'` 或 `'unsupported'`。给用户看的文字由应用来写，并提供
  `controls.retry`：它会重新读取文件，并从原来的位置继续

`controls` 有 `play`、`pause`、`toggle`、`seek(seconds)`、`skip(seconds)`、`setVolume(0 to 1)`、`setMuted`、`setRate` 和 `retry`。
时间以秒为单位，音量为 0 到 1。每次绘制时它们都是同一组函数。

浏览器不允许页面自行开始播放时，`controls.play()` 什么也不做，`playing` 保持 false。这不算 `error`：由用户按下播放。

想在切换页面时不中断声音，请把 `<audio>` 放在应用的根部，放在会被重新绘制的部分之外，再把它的 ref 传下去。多个组件可以对同一个元素调用 `useMedia`。

## 播放位置的滑轨 {#the-line-of-a-player}

```tsx file=src/Position.tsx live
import { MediaSeek, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Position() {
  const [time, setTime] = useState(65);
  return (
    <Stack>
      <MediaSeek time={time} duration={200} buffered={120} onTimeChange={setTime} />
      <MediaSeek time={time} duration={200} times="remaining" onTimeChange={setTime} />
    </Stack>
  );
}
```

- 拖动时只有滑轨和旁边的时间在动。`onTimeChange` 只在松开时调用一次，所以途中声音不会卡顿。
  每按一次方向键移动 `step` 秒（5 秒），并立即调用
- 屏幕阅读器听到的是用文字表示的时间：“1分钟5秒钟，共 3分钟20秒钟”
- 在长度未知之前，以及没有结尾的直播中，滑轨不能移动，时间显示为 `-:--`。它占的位置不变，所以读取文件后
  周围不会移动
- `times="remaining"` 在右端倒数剩余时间，`times="none"` 只留下滑轨

<!-- props: MediaSeek -->

## 音量 {#volume}

```tsx file=src/Sound.tsx live
import { MediaVolume } from '@soroe/ui/react';
import { useState } from 'react';

export default function Sound() {
  const [volume, setVolume] = useState(0.6);
  const [muted, setMuted] = useState(false);
  return (
    <MediaVolume
      volume={volume}
      muted={muted}
      onVolumeChange={(next) => {
        setVolume(next);
        setMuted(false);
      }}
      onMutedChange={setMuted}
    />
  );
}
```

静音时滑轨在 0，并保留恢复时要用的音量。使用 `useMedia` 时，只要音量大于 0，`controls.setVolume` 就会同时取消静音。
iPhone 的音量只能用机身按键调节，页面无法改变：在 iPhone 上请不要显示 `MediaVolume`。

<!-- props: MediaVolume -->

## 时间的写法 {#times}

`formatTime` 按播放器的方式书写秒数。把总长度作为第二个值传入时，它会写成与总长度一样的位数，所以超过一小时时
时间的宽度不会变化：

```tsx file=src/times.ts
import { formatTime } from '@soroe/ui/react';

formatTime(65); // '1:05'
formatTime(3725); // '1:02:05'
formatTime(65, 3725); // '0:01:05'
formatTime(-30); // '-0:30', what is left
formatTime(NaN); // '-:--', not known
```

<!-- translated from: ac826f2d0ec0 -->
