# 再生 {#playback}

音と動画のプレイヤーに共通する部品です。`useMedia` は `<audio>` や `<video>` の今の状態を伝え、操作もします。`MediaSeek` は再生位置を示す線で、`MediaVolume` は音量です。

## プレイヤー {#a-player}

`<audio>` はアプリが自分で置く要素です。その ref を `useMedia` に渡すと、`state` と `controls` が返ります。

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

`useMedia` は何も描かず、キーも受け取りません。`state` の値はすべて要素から読むので、イヤホンのボタンのようにほかの所から変えられたときも伝わります。

- `playing`、`time`、`duration`、`buffered`、`volume`、`muted`、`rate`: 要素の値です。`duration` は長さが分かるまで 0 です
- `waiting`: 再生を頼まれたのに、続けるためのデータがまだ足りません。`Spinner` に文を添えて見せます
- `seeking`、`ready`、`ended`: それぞれ、別の時刻へ移っている途中、今の時刻に見せるものがある、最後まで来た、を表します
- `error`: `'aborted'`、`'network'`、`'decode'`、`'unsupported'` のどれかです。使う人に見せる文はアプリで書き、`controls.retry` を
  押せるようにします。`controls.retry` はファイルを読み直し、止まった所から続けます

`controls` には `play`、`pause`、`toggle`、`seek(seconds)`、`skip(seconds)`、`setVolume(0 to 1)`、`setMuted`、`setRate`、`retry` があります。
時間は秒で、音量は 0 から 1 で渡します。
描き直しても同じ関数のままです。

ページがひとりでに再生を始めることをブラウザーが許さないときは、`controls.play()` を呼んでも何も起きず、`playing` は false のままです。これは
`error` にはなりません。使う人が再生を押します。

ページが替わっても音を止めたくないときは、`<audio>` をアプリの根元に置きます。描き直される所の外に置き、ref を下へ渡してください。同じ要素を、いくつもの部品が `useMedia` に渡せます。

## 再生位置の線 {#the-line-of-a-player}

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

- つかんで引いている間は、線と横の時間だけが動きます。`onTimeChange` は離したときに 1 回だけ呼ばれるので、途中で音が途切れません。
  矢印キーは 1 回押すごとに `step` 秒（5 秒）動かし、そのつど `onTimeChange` を呼びます
- 読み上げソフトには時間を言葉で伝えます。例: 「3 分 20 秒 のうち 1 分 5 秒」
- 長さが分かるまでと、終わりのない配信では、線は動かせず、時間は `-:--` と出ます。場所は同じだけ取るので、ファイルを読んだときに
  周りが動きません
- `times="remaining"` は右の端に残りの時間を出し、`times="none"` は線だけにします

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

ミュートの間は線が 0 になり、戻すときの音量は残ります。`useMedia` の `controls.setVolume` は 0 より大きい音量を受けるとミュートも解きます。
iPhone の音量は本体のボタンでしか変えられず、ページからは変えられません。iPhone では `MediaVolume` を出さないでください。

<!-- props: MediaVolume -->

## 時間の書き方 {#times}

`formatTime` は秒をプレイヤーの書き方にします。2 つ目の値に全体の長さを渡すと、その長さと同じ桁で書きます。1 時間を越えたときに
時間の幅が変わりません。

```tsx file=src/times.ts
import { formatTime } from '@soroe/ui/react';

formatTime(65); // '1:05'
formatTime(3725); // '1:02:05'
formatTime(65, 3725); // '0:01:05'
formatTime(-30); // '-0:30', what is left
formatTime(NaN); // '-:--', not known
```

<!-- translated from: ac826f2d0ec0 -->
