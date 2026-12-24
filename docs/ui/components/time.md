# Clocks and timers

What shows a time that moves: `Clock` is the time of day, `Countdown` is what is left until a moment, `Stopwatch` counts up and
`Timer` counts down. To choose a time in a form, see `TimeSelect` in [Dates and times](./dates.md).

## A clock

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

- `variant="analog"` is a face with hands. The time is there as text for screen readers
- `timeZone` takes an IANA name such as `Asia/Tokyo`. Left out, or with a name the browser does not know, it is the time zone of
  the device. With `date` the day stands below: in another time zone it may be another day
- `hour12` asks for 12 or 24 hours. Left out, the clock does what the country of the language does
- It ticks on the second, or on the minute without `seconds`, at the same moment as every other clock on the page
- A change is not read out. Screen readers get the time when they come to it

A server does not know the time of the reader. So until the browser has drawn once, the digits are `--:--` and the face has no
hands, and nothing warns about a difference between the two. With `now` the clock shows that moment and stands still, on a server
too:

```tsx file=src/Opened.tsx
import { Clock } from '@soroe/ui/react';

export default function Opened() {
  return <Clock now="2026-12-24T01:23:45Z" timeZone="Europe/Paris" hour12={false} />;
}
```

<!-- props: Clock -->

## Countdown

The days, hours, minutes and seconds until a moment, such as the start of a sale:

```tsx file=src/Sale.tsx live=140
import { Countdown } from '@soroe/ui/react';

const NEW_YEAR = new Date(new Date().getFullYear() + 1, 0, 1);

export default function Sale() {
  return <Countdown to={NEW_YEAR} label="Until the new year" />;
}
```

- The names of the units come from the browser, in the language of the app. Nothing is bundled for them
- What is left is rounded up to the second, so all of it is zero exactly when the moment has come. After it, it stays zero
- `onDone` is called once when the moment comes while the page is open. It is not called for a moment that was already past
- `noSeconds` leaves the seconds out. The numbers then change once a minute
- `label` says what comes, for screen readers. They get the numbers in words when they come to it, and no change is read out
- As for the clock, the numbers are `--` until the browser has drawn once, unless `now` gives the moment to count from

For "in 3 days" as words in a sentence, use `RelativeTime`.

<!-- props: Countdown -->

## Stopwatch

```tsx file=src/Laps.tsx live=260
import { Stopwatch } from '@soroe/ui/react';

export default function Laps() {
  return <Stopwatch onLap={(lap, total) => console.log(lap, total)} />;
}
```

- `precision` is how fine it shows: `'second'` (`1:05`), `'tenth'` (`1:05.3`) or `'centisecond'` (`1:05.32`). A time is cut and
  never rounded up, so it is not shown before it is reached
- The newest lap is on top. Each row has how long the lap took and the time since the start. `noLaps` leaves the laps out
- It has `role="timer"`. Screen readers get the time when they come to it, and are told each lap, not each tick

<!-- props: Stopwatch -->

## Timer

```tsx file=src/Tea.tsx live=260
import { Timer } from '@soroe/ui/react';

export default function Tea() {
  return <Timer duration={180} label="Tea" onDone={() => console.log('The tea is ready')} />;
}
```

- The ring shows what is left. It moves in steps of a second, and does not glide for people who asked for less motion
- The button beside start adds `extendBy` seconds (a minute). A timer whose time is up runs on with them. `extendBy={0}` leaves
  the button out
- `onDone` is called once when the time is up. The timer makes no sound and sends no notification: that is the app's to do there
- It has `role="timer"`. Screen readers hear how much is left at 10, 5 and 1 minute and at 30 and 10 seconds, as far as the timer
  is longer than that, and when the time is up
- Changing `duration` sets the timer back

<!-- props: Timer -->

## How the time is kept

Nothing here counts ticks. A stopwatch and a timer keep the moment they were started and read the clock of the device again each
time they draw, so the time is the difference of two readings. A browser slows the timers of a tab in the back down to once a
second, and later to once a minute. The time shown is right all the same, and it is drawn again as soon as the tab comes back to
the front.

The end of a timer is a moment too. In a tab in the back, `onDone` may come up to a second late, and up to a minute late after
the tab was in the back for a long time. If the end must be told on time whatever the tab does, tell it from a server or a
worker.

The clock that is read is the clock of the device (`Date.now()`). If it is set back while a stopwatch runs, that stretch counts
as no time. It is never taken away.

## A layout of your own

`useStopwatch` and `useTimer` give the same as values, and draw nothing:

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

- `useStopwatch({ precision })` gives `elapsed` (milliseconds), `running`, `laps` (how long each took), and `start`, `pause`,
  `reset` and `lap`. `lap()` gives back how long the lap took and the time since the start
- `useTimer({ duration, onDone })` gives `remaining` and `total` (milliseconds), `running`, `done`, and `start`, `pause`, `reset`
  and `extend(seconds)`
- `formatElapsed(milliseconds, precision)` writes a time as the stopwatch does. For whole seconds as a player writes them, there
  is `formatTime` in [Playback](./playback.md#times)

```tsx file=src/elapsed.ts
import { formatElapsed } from '@soroe/ui/react';

formatElapsed(65_320); // '1:05.32'
formatElapsed(65_320, 'tenth'); // '1:05.3'
formatElapsed(3_600_000, 'second'); // '1:00:00'
```
