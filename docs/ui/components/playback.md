# Playback

What players of sound and video share: `useMedia` tells what an `<audio>` or a `<video>` is doing and changes it, `MediaSeek` is the
line that shows where it is, and `MediaVolume` is its volume.

## A player

The `<audio>` is your own element. `useMedia` takes its ref and gives back `state` and `controls`:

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

`useMedia` draws nothing and takes no keys. Everything in `state` is read off the element, so a change from somewhere else, such
as a button of a headset, is seen too.

- `playing`, `time`, `duration`, `buffered`, `volume`, `muted`, `rate`: what the element says. `duration` is 0 until it is known
- `waiting`: playing was asked for, and there is not yet enough data to go on. Show a `Spinner` with text
- `seeking`, `ready`, `ended`: it is moving to another time, there is something to show at this time, it is at its end
- `error`: `'aborted'`, `'network'`, `'decode'` or `'unsupported'`. Write the message for your users yourself, and offer
  `controls.retry`, which reads the file again and goes on from where it was

`controls` has `play`, `pause`, `toggle`, `seek(seconds)`, `skip(seconds)`, `setVolume(0 to 1)`, `setMuted`, `setRate` and `retry`.
They stay the same functions from draw to draw.

Where a browser does not let a page start playing by itself, `controls.play()` does nothing and `playing` stays false. That is not
an `error`: the user presses play.

To keep the sound playing while the pages change, put the `<audio>` at the root of the app, outside what is drawn again, and
hand its ref down. Several components may call `useMedia` with the same element.

## The line of a player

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

- While it is dragged, only the line and the time beside it move. `onTimeChange` is called once, when it is let go, so the sound
  does not stutter on the way. A press of an arrow key moves it by `step` seconds (5) and calls it at once
- A screen reader hears the time in words: "1 minute, 5 seconds of 3 minutes, 20 seconds"
- Until the length is known, and for a broadcast with no end, the line cannot be moved and the times are `-:--`. It takes the
  same room, so nothing moves when the file is read
- `times="remaining"` counts down what is left at the right end, and `times="none"` leaves only the line

<!-- props: MediaSeek -->

## Volume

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

Muted, the line is at 0 and the volume is kept to come back to. With `useMedia`, `controls.setVolume` already ends being muted for
any volume above 0. An iPhone sets the volume with its own buttons only, and a page cannot change it: leave `MediaVolume` out
there.

<!-- props: MediaVolume -->

## Times

`formatTime` writes seconds as a player does. With the whole length as the second value, it is as wide as that, so that the time
does not jump when the hour comes:

```tsx file=src/times.ts
import { formatTime } from '@soroe/ui/react';

formatTime(65); // '1:05'
formatTime(3725); // '1:02:05'
formatTime(65, 3725); // '0:01:05'
formatTime(-30); // '-0:30', what is left
formatTime(NaN); // '-:--', not known
```
