# 音楽 {#music}

音楽プレイヤーの部品です。`usePlayer` は曲の並びを持ち、曲を順に再生します。`PlayerBar` はアプリの下に置いたままにするバーで、`NowPlaying` はバーから開く大きな画面です。`TrackList` はアルバムやプレイリストの曲を並べます。`Cover` は曲の四角いジャケットです。どれも [`useMedia`](./playback.md) の上に作っています。

## 止まらないプレイヤー {#a-player-that-stays}

`<audio>` 1 つとバーを、アプリの根元のページの外に置きます。こうすると、ページが替わっても音が続きます。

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

`usePlayer` は何も描きません。`useMedia` の `state` と `controls` に加えて、曲のリストのための値を返します。

- `track` は再生中の曲か選ばれた曲で、`upcoming` はそのあとに再生する曲です
- `playTrack(id)`、`next()`、`previous()` のほかに `playNext(id)` があります。`playNext(id)` は、再生中の曲のすぐあとに曲を入れます
- `shuffle` と `setShuffle`、`repeat` と `setRepeat`、`hasNext` があります

ブラウザーはページがひとりでに音を出すことを許さないので、ページを開いたときは `startAt` の曲を用意し、使う人が頼むまで何も再生しません。`onTrackChange` は別の曲が始まったときに呼ばれます。次に開いたときのために曲を覚えておくのに使えます。

`Track` には `id` と `title` が要ります。`artist`、`album`、`artwork`、`duration`（秒）、`src`、`disabled` も持てます。`disabled` の曲はリストに表示され、再生のときは飛ばされます。まだ公開されていない曲に使います。

## シャッフルとリピート {#shuffle-and-repeat}

- シャッフルを入れると、再生中の曲はそのまま続き、ほかの曲が混ざった順で 1 回ずつ続きます。切ると、リストの順に戻ります
- リピートは `'off'`、`'all'`、`'one'` のどれかです。曲が終わったとき、`'one'` は同じ曲をもう一度再生し、`'all'` は最後の曲のあとで最初に戻ります。
  次の曲のボタンはどの設定でも別の曲へ進みます
- 前の曲のボタンは曲の頭に戻します。曲が始まって 3 秒以内に押すと、1 つ前の曲へ移ります

## バー {#the-bar}

`PlayerBar` は、ジャケットと曲名、ボタン、再生位置の線、音量を表示します。幅が 640px より狭い所では、曲名、再生、次の曲だけになり、上の細い線で進み具合を示します。狭い所で使うときは `onOpen` を渡してください。ジャケットと曲名がボタンになり、残りの操作があるアプリの大きな画面を開けます。

- 曲がデータを待つ間は、少し待ってから再生ボタンの縁で輪が回り、読み上げソフトには「読み込み中…」と伝わります
- 再生できない曲にはその旨の文とやり直すボタンが出ます。`error` を渡すと、文をアプリのものに替えられます
- `actions` は音量の手前にアプリのボタンを置きます。`noVolume` は音量を出しません。スマートフォン向けです
- シャッフルとリピートは、入っている間アクセントの色と点が付き、読み上げソフトにも状態が伝わります

<!-- props: PlayerBar -->

## 曲のリスト {#a-list-of-tracks}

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

- 曲を押すか Enter キーを押すと再生します。プレイヤーにある曲には印が付きます。`playing` を渡すと印の棒が動き、読み上げソフトには「再生中」と伝わります
- `covers` は番号の代わりに小さなジャケットを出します。いろいろなアルバムの曲が並ぶプレイリストに向きます
- `actions` は行ごとにアプリのボタンを置きます。メニューなどに使います
- `loading`、`error` と `onRetry`、`empty` は、ほかのリストと同じ状態を表します。続きを取得している間も、すでにある曲は残ります

<!-- props: TrackList -->

## ジャケット {#covers}

`Cover` は四角い枠で、画像を読んでいる間も場所を取っておきます。画像が無いときや読めないときは音符を描きます。読み上げソフトには何も伝えないので、横に題名を書いてください。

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

## 大きな画面 {#the-large-view}

`NowPlaying` はバーから開く画面です。ジャケット、曲名、再生位置の線、すべてのボタンが並び、その横に歌詞と次に再生する曲が出ます。幅が狭い所では 1 列になります。何も再生していない間は、ジャケットが少し小さくなります。

```tsx file=src/Listening.tsx
import { NowPlaying, parseLyrics, useCoverBackdrop, type Player } from '@soroe/ui/react';

const lyrics = parseLyrics(`[00:05.00]Paper boats on a morning tide
[00:09.50]Fold the map and let it ride`);

export default function Listening({ player, onClose }: { player: Player; onClose: () => void }) {
  const backdrop = useCoverBackdrop(player.track?.artwork);
  return <NowPlaying player={player} lyrics={lyrics} backdrop={backdrop} onClose={onClose} />;
}
```

- `backdrop` は後ろに敷く暗い色で、下へ行くほど暗くなります。渡すと、明るいアプリの中でも画面がダークテーマになります
- `useCoverBackdrop` はその色をジャケットから作ります。ジャケットの主な色合いを、ダークテーマの文字が読める暗さにします。
  どんなジャケットでも、文字のコントラストは 7 以上、控えめな文字は 4.5 以上になります。画像はブラウザーで読むので、ほかのサイトにあるジャケットは CORS のヘッダー付きで配る必要があります。
  読めないときは色が無く、画面はアプリの色のままです。`backdrop` には、自分で選んだ暗い色も渡せます
- `lyrics`、`actions`、`error`、`noVolume`、`noQueue` で中に出すものを選びます。`onClose` を渡すと、上に戻るボタンが付きます
- 角は丸く、ページやダイアログの中に置く画面に向きます。画面いっぱいに出すときは `fill` を渡します。置いた場所と同じ高さになり、角は四角になります

<!-- props: NowPlaying -->

## 歌詞 {#lyrics}

`parseLyrics` は `.lrc` ファイルの文字を読みます。`.lrc` では、`[01:05.20]A line` のように行ごとに時間が付いています。`Lyrics` はその行を表示します。歌っている行が明るくなって枠の中央に来て、ほかの行は薄くなります。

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

- `onSeek` を渡すと、それぞれの行がその時間へ移るボタンになります
- ポインターかフォーカスが枠の中にある間は、ひとりでに動きません。歌詞を読んだりスクロールしたりできます
- 歌にかぶってしまうので、読み上げソフトには歌っている行をそのつど伝えません。行はふつうの文章と同じように読めます
- 枠には高さを付けてください。`NowPlaying` の中では `NowPlaying` が付けます

<!-- props: Lyrics -->

## アルバムのカード {#album-cards}

`AlbumCard` はアルバム、プレイリスト、アーティストのカードです。グリッドや横の列に並べて使います。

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

再生のボタンはジャケットの上にあります。カードにポインターを乗せたときとフォーカスがあるときに見えます。タッチの画面ではいつも見え、アルバムが `playing` の間も出たままです。

<!-- props: AlbumCard -->

## ロック画面とヘッドセット {#the-lock-screen-and-headsets}

`usePlayer` は Media Session API を使って、再生中の曲を端末に伝えます。伝えるのは、曲名、アーティスト、アルバム、ジャケット、再生中かどうか、どこまで進んだかです。これで、スマートフォンのロック画面、時計、キーボードのメディアキー、ヘッドセットのボタンから、再生、一時停止、次の曲と前の曲への移動、曲の中の移動ができます。設定は要りません。端末とのやり取りを自分で書くアプリは、`usePlayer(ref, { tracks, mediaSession: false })` で切れます。

## まだ無いもの {#not-there-yet}

- 曲と曲の間には、次のファイルを読む分の短い間が空きます。切れ目なく再生することと、曲を重ねながら次へ移ることは、まだできません
- `Lyrics` は行ごとに進みます。1 語ずつは追いません

<!-- translated from: f17566183a8a -->
