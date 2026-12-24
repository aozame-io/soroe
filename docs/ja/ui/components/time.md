# 時計とタイマー {#clocks-and-timers}

動いていく時間を見せる部品です。`Clock` は今の時刻を、`Countdown` はある時点までの残りを見せます。`Stopwatch` は時間を数え上げ、`Timer` は数え下ろします。フォームで時刻を選ぶ部品は[日付と時刻](./dates.md)の `TimeSelect` です。

## 時計 {#a-clock}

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

- `variant="analog"` は針のある文字盤です。読み上げソフトには時刻を文字で伝えます
- `timeZone` には `Asia/Tokyo` のような IANA の名前を渡します。省いたときと、ブラウザーの知らない名前を渡したときは、端末のタイムゾーンになります。`date` を付けると時刻の下に日付が出ます。タイムゾーンが違うと日付も違うことがあります
- `hour12` で 12 時間制か 24 時間制かを選びます。省くと、言語の国の書き方に従います
- 秒が変わるたびに描き直します。`seconds` が無いときは分が変わるたびです。ページにあるほかの時計と同じ瞬間に変わります
- 時刻が変わっても読み上げません。読み上げソフトは時計に来たときに時刻を読みます

サーバーは読む人の時刻を知りません。そのため、ブラウザーが 1 回描くまでは数字が `--:--` になり、文字盤には針が出ません。サーバーとブラウザーの描いたものが食い違うという警告も出ません。`now` を渡すと、時計はその時点を見せて止まります。サーバーでも同じです。

```tsx file=src/Opened.tsx
import { Clock } from '@soroe/ui/react';

export default function Opened() {
  return <Clock now="2026-12-24T01:23:45Z" timeZone="Europe/Paris" hour12={false} />;
}
```

<!-- props: Clock -->

## カウントダウン {#countdown}

セールの開始のような、ある時点までの日数、時間、分、秒を見せます。

```tsx file=src/Sale.tsx live=140
import { Countdown } from '@soroe/ui/react';

const NEW_YEAR = new Date(new Date().getFullYear() + 1, 0, 1);

export default function Sale() {
  return <Countdown to={NEW_YEAR} label="Until the new year" />;
}
```

- 単位の名前はブラウザーから取り、アプリの言語で出します。単位のためのデータは同梱していません
- 残りは秒に切り上げます。そのため、全部が 0 になるのは、ちょうどその時点が来たときです。過ぎたあとは 0 のままです
- `onDone` は、ページを開いている間にその時点が来たときに 1 回呼ばれます。開いたときにもう過ぎていた時点では呼ばれません
- `noSeconds` を付けると秒を出しません。数字は 1 分に 1 回変わります
- `label` は何が来るのかを読み上げソフトに伝えます。読み上げソフトはここに来たときに数字を言葉で読みます。数字が変わっても読み上げません
- 時計と同じく、ブラウザーが 1 回描くまでは数字が `--` になります。`now` で数え始める時点を渡したときは、最初から数字が出ます

文の中に「3 日後」と言葉で書くときは `RelativeTime` を使います。

<!-- props: Countdown -->

## ストップウォッチ {#stopwatch}

```tsx file=src/Laps.tsx live=260
import { Stopwatch } from '@soroe/ui/react';

export default function Laps() {
  return <Stopwatch onLap={(lap, total) => console.log(lap, total)} />;
}
```

- `precision` で時間の細かさを選びます。`'second'`（`1:05`）、`'tenth'`（`1:05.3`）、`'centisecond'`（`1:05.32`）の 3 つです。時間は切り捨てて、切り上げません。まだ達していない時間は出ません
- 新しいラップが上に並びます。各行に、そのラップにかかった時間と、スタートからの時間が出ます。`noLaps` を付けるとラップを出しません
- `role="timer"` が付いています。読み上げソフトはここに来たときに時間を読みます。ラップは 1 つずつ読み上げ、時間が進むたびには読み上げません

<!-- props: Stopwatch -->

## タイマー {#timer}

```tsx file=src/Tea.tsx live=260
import { Timer } from '@soroe/ui/react';

export default function Tea() {
  return <Timer duration={180} label="Tea" onDone={() => console.log('The tea is ready')} />;
}
```

- 輪が残りの時間を示します。輪は 1 秒ごとに段で動きます。動きを減らす設定の人には滑らかに動かしません
- スタートの横のボタンは `extendBy` 秒（省くと 1 分）を足します。時間になったタイマーは足した分だけ続けて動きます。`extendBy={0}` にするとボタンを出しません
- `onDone` は時間になったときに 1 回呼ばれます。タイマーは音を鳴らさず、通知も送りません。音や通知はアプリがここで出します
- `role="timer"` が付いています。読み上げソフトには残り 10 分、5 分、1 分、30 秒、10 秒のときと、時間になったときに知らせます。タイマーより長い節目は知らせません
- `duration` を変えると、タイマーは最初に戻ります

<!-- props: Timer -->

## 時間の数え方 {#how-the-time-is-kept}

ここの部品は、時計が進んだ回数を数えません。ストップウォッチとタイマーはスタートした時点を覚えておき、描くたびに端末の時計を読み直します。時間は 2 回読んだ時刻の差です。ブラウザーは裏にあるタブのタイマーを 1 秒に 1 回まで遅くし、あとでは 1 分に 1 回まで遅くします。それでも出ている時間は正しく、タブが前に戻るとすぐに描き直します。

タイマーの終わりも 1 つの時点です。裏にあるタブでは `onDone` が最大で 1 秒遅れることがあり、タブが長く裏にあったあとは最大で 1 分遅れることがあります。タブがどうなっていても終わりを時間どおりに知らせる必要があるなら、サーバーかワーカーから知らせてください。

読むのは端末の時計（`Date.now()`）です。ストップウォッチが動いている間に時計が戻されたら、その間は時間が進まなかったものとして数えます。時間を引くことはありません。

## 自分で並べる {#a-layout-of-your-own}

`useStopwatch` と `useTimer` は同じものを値で返し、何も描きません。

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

- `useStopwatch({ precision })` は `elapsed`（ミリ秒）、`running`、`laps`（各ラップにかかった時間）と、`start`、`pause`、`reset`、`lap` を返します。`lap()` は、そのラップにかかった時間とスタートからの時間を返します
- `useTimer({ duration, onDone })` は `remaining` と `total`（ミリ秒）、`running`、`done` と、`start`、`pause`、`reset`、`extend(seconds)` を返します
- `formatElapsed(milliseconds, precision)` はストップウォッチと同じ形で時間を書きます。プレイヤーのように秒までで書くなら、[再生](./playback.md#times)の `formatTime` があります

```tsx file=src/elapsed.ts
import { formatElapsed } from '@soroe/ui/react';

formatElapsed(65_320); // '1:05.32'
formatElapsed(65_320, 'tenth'); // '1:05.3'
formatElapsed(3_600_000, 'second'); // '1:00:00'
```

<!-- translated from: faf06568b05f -->
