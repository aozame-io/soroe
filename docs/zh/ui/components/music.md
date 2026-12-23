# 音乐 {#music}

音乐播放器的各个部分：`usePlayer` 保管曲目并依次播放；`PlayerBar` 是一直留在应用底部的播放条；`NowPlaying` 是从播放条打开的大画面；`TrackList` 列出专辑或播放列表的曲目；`Cover` 是曲目的方形封面。它们都建立在 [`useMedia`](./playback.md) 之上。

## 不会停下的播放器 {#a-player-that-stays}

把一个 `<audio>` 和播放条放在应用的根部、页面之外。这样页面切换时声音不会中断：

```tsx file=src/App.tsx
import { PlayerBar, TrackList, usePlayer, type Track } from '@soroe/ui/react';
import { useRef, type ReactNode } from 'react';

const tracks: Track[] = [
  {
    id: '1',
    title: 'Paper Boats',
    artist: 'Mio and the Tide',
    artwork: '/covers/1.jpg',
    duration: 187,
    src: '/sound/1.mp3',
  },
  {
    id: '2',
    title: 'Slow Train North',
    artist: 'Mio and the Tide',
    artwork: '/covers/2.jpg',
    duration: 204,
    src: '/sound/2.mp3',
  },
];

export default function App({ children }: { children?: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const player = usePlayer(audioRef, { tracks, startAt: '1' });
  return (
    <>
      <audio ref={audioRef} preload="metadata" />
      <main>
        {children}
        <TrackList
          label="Small Hours"
          tracks={tracks}
          current={player.track?.id}
          playing={player.state.playing}
          onPlay={(track) => player.playTrack(track.id)}
        />
      </main>
      <PlayerBar player={player} />
    </>
  );
}
```

`usePlayer` 不绘制任何东西。它给出 `useMedia` 的 `state` 和 `controls`，以及曲目列表需要的值：

- `track`：正在播放或被选中的那首；`upcoming`：之后要播放的曲目
- `playTrack(id)`、`next()`、`previous()`，以及把一首曲子放到当前曲子之后的 `playNext(id)`
- `shuffle` 和 `setShuffle`、`repeat` 和 `setRepeat`，以及 `hasNext`

页面打开时 `startAt` 的曲子已准备好，在用户要求之前不会播放：浏览器不允许页面自行发出声音。另一首曲子开始时会调用 `onTrackChange`，可以用来记住它，供下次访问使用。

`Track` 有 `id` 和 `title`，还可以有 `artist`、`album`、`artwork`、`duration`（秒）、`src` 和 `disabled`。`disabled` 的曲子会显示在列表里，播放时会被跳过，例如尚未发布的曲子。

## 随机播放和循环 {#shuffle-and-repeat}

- 打开随机播放后，正在播放的曲子继续，其余曲子以打乱的顺序各播一次。关闭后，恢复列表的顺序
- 循环是 `'off'`、`'all'` 或 `'one'`。一首曲子播完时，`'one'` 再播一次，`'all'` 在最后一首之后从头开始。下一首按钮总是前往另一首曲子
- 上一首按钮回到曲子的开头。在曲子开始后的 3 秒内按下，则跳到上一首

## 播放条 {#the-bar}

`PlayerBar` 显示封面和曲名、按钮、播放位置的滑轨和音量。宽度小于 640px 时，只显示曲名、播放和下一首，上方的细线表示播放进度。在窄的地方请传入 `onOpen`：封面和曲名会成为按钮，用来打开你自己的、带有其余操作的大画面。

- 曲子等待数据时，稍等片刻后播放按钮的边缘有圆环转动，屏幕阅读器会读出“加载中…”
- 无法播放的曲子会显示说明和重试按钮。`error` 可以把文字换成你自己的
- `actions` 把你的按钮放在音量之前；`noVolume` 不显示音量，用于手机
- 打开的随机播放和循环带有强调色和一个点，并把状态告诉屏幕阅读器

<!-- props: PlayerBar -->

## 曲目列表 {#a-list-of-tracks}

```tsx file=src/Album.tsx live
import { TrackList, type Track } from '@soroe/ui/react';
import { useState } from 'react';

const tracks: Track[] = [
  { id: '1', title: 'Paper Boats', artist: 'Mio and the Tide', duration: 187 },
  { id: '2', title: 'Slow Train North', artist: 'Mio and the Tide', duration: 204 },
  { id: '3', title: 'Night Bus Lullaby', artist: 'Mio and the Tide', disabled: true },
];

export default function Album() {
  const [current, setCurrent] = useState('1');
  return (
    <TrackList
      label="Small Hours"
      tracks={tracks}
      current={current}
      playing
      onPlay={(track) => setCurrent(track.id)}
    />
  );
}
```

- 按一首曲子或按 Enter 键即可播放。播放器里的那首会被标出；传入 `playing` 后标记的竖条会动，屏幕阅读器会读出“正在播放”
- `covers` 用小封面代替序号，适合由多张专辑的曲子组成的播放列表
- `actions` 给每一行放上你自己的按钮，例如菜单
- `loading`、`error` 和 `onRetry`、`empty` 表示的状态与其他列表相同。继续获取时，已有的曲目会保留

<!-- props: TrackList -->

## 封面 {#covers}

`Cover` 是一个方形，读取图片时也保留自己的位置。没有图片或无法读取时画一个音符。它不向屏幕阅读器说明任何内容，所以请在旁边写上标题。

```tsx file=src/Covers.tsx live
import { Cover, Stack } from '@soroe/ui/react';

export default function Covers() {
  return (
    <Stack row gap="m">
      <Cover size="96px" />
      <Cover size="96px" round />
    </Stack>
  );
}
```

<!-- props: Cover -->

## 大画面 {#the-large-view}

`NowPlaying` 是从播放条打开的画面：封面、曲名、播放位置的滑轨和全部按钮，旁边是歌词和接下来播放的曲目。宽度窄时只有一列。没有播放时，封面略微变小。

```tsx file=src/Listening.tsx
import { NowPlaying, parseLyrics, useCoverBackdrop, type Player } from '@soroe/ui/react';

const lyrics = parseLyrics(`[00:05.00]Paper boats on a morning tide
[00:09.50]Fold the map and let it ride`);

export default function Listening({ player, onClose }: { player: Player; onClose: () => void }) {
  const backdrop = useCoverBackdrop(player.track?.artwork);
  return <NowPlaying player={player} lyrics={lyrics} backdrop={backdrop} onClose={onClose} />;
}
```

- `backdrop` 是铺在后面的深色，越往下越深。传入后，即使在浅色的应用里，画面也使用深色主题
- `useCoverBackdrop` 从封面生成这种颜色：取封面的主色调，并压暗到深色主题的文字清晰可读的程度。无论封面是什么，文字的对比度都在 7 以上，次要文字在 4.5 以上。图片是在浏览器里读取的，所以来自其他网站的封面必须带 CORS 头。否则没有颜色，画面保持应用的颜色。你也可以把自己选的深色传给 `backdrop`
- `lyrics`、`actions`、`error`、`noVolume` 和 `noQueue` 决定里面显示什么。`onClose` 在顶部加一个返回的按钮
- 四角是圆角，适合放在页面或对话框里。占满整个屏幕时传入 `fill`：它与所在容器一样高，四角为直角

<!-- props: NowPlaying -->

## 歌词 {#lyrics}

`parseLyrics` 读取 `.lrc` 文件的文字，其中每一行都带有时间：`[01:05.20]A line`。`Lyrics` 显示这些行。正在唱的那一行变亮并停在框的中间，其余的行变暗。

```tsx file=src/Words.tsx live
import { Lyrics, parseLyrics } from '@soroe/ui/react';
import { useState } from 'react';

const lines = parseLyrics(`[00:00.00]Paper boats on a morning tide
[00:04.00]Fold the map and let it ride
[00:08.00]Every harbor has a light`);

export default function Words() {
  const [time, setTime] = useState(5);
  return <Lyrics lines={lines} time={time} onSeek={setTime} />;
}
```

- 传入 `onSeek` 后，每一行都是跳到其时间的按钮
- 指针或焦点在框内时，它不会自己移动，这样可以阅读和滚动歌词
- 屏幕阅读器不会逐行读出正在唱的歌词：那会盖过歌曲。这些行可以像普通文字一样阅读
- 请给框一个高度，或者由 `NowPlaying` 来设置

<!-- props: Lyrics -->

## 专辑卡片 {#album-cards}

`AlbumCard` 是专辑、播放列表或艺人的卡片，用于网格或横排。

```tsx file=src/Albums.tsx live
import { AlbumCard, Grid } from '@soroe/ui/react';
import { useState } from 'react';

export default function Albums() {
  const [playing, setPlaying] = useState(false);
  return (
    <Grid column="s">
      <AlbumCard
        title="Small Hours"
        subtitle="Mio and the Tide"
        href="#small-hours"
        playing={playing}
        onPlay={() => setPlaying(!playing)}
      />
      <AlbumCard title="Mio and the Tide" subtitle="Artist" round />
    </Grid>
  );
}
```

播放按钮在封面上。指针移到卡片上或卡片有焦点时可见，在触摸屏上始终可见，专辑 `playing` 时也一直显示。

<!-- props: AlbumCard -->

## 锁屏界面和耳机 {#the-lock-screen-and-headsets}

`usePlayer` 通过 Media Session API 把正在播放的内容告诉设备：曲名、艺人、专辑和封面，是否在播放，以及播放到哪里。这样手机的锁屏界面、手表、键盘的媒体键和耳机的按键就可以播放、暂停、切换到下一首和上一首，以及在曲子里移动。无需任何设置。自己与设备通信的应用可以用 `usePlayer(ref, { tracks, mediaSession: false })` 关闭它。

## 尚未提供 {#not-there-yet}

- 曲子之间有读取下一个文件所需的短暂停顿。无缝播放和曲子之间的交叉淡化尚未实现
- `Lyrics` 按行前进，不是按单个词

<!-- translated from: f17566183a8a -->
