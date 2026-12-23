# Music

The parts of a music player: `usePlayer` keeps the tracks and plays them one after the other, `PlayerBar` is the bar that stays at
the bottom of the app, `NowPlaying` is the large view that the bar opens, `TrackList` lists an album or a playlist, and `Cover` is the square of a track.
They stand on
[`useMedia`](./playback.md).

## A player that stays

Put one `<audio>` and the bar at the root of the app, outside the pages. The sound then goes on while the pages change:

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

`usePlayer` draws nothing. It gives the `state` and `controls` of `useMedia`, and what a list of tracks adds:

- `track`: the one that is playing or was chosen, and `upcoming`: what plays after it
- `playTrack(id)`, `next()`, `previous()`, `playNext(id)`, which puts a track right after the one that plays
- `shuffle` with `setShuffle`, `repeat` with `setRepeat`, and `hasNext`

The track of `startAt` is ready when the page opens, and nothing plays until the user asks: browsers do not let a page start
sound by itself. `onTrackChange` is called when another track begins, to keep it for the next visit.

A `Track` has an `id` and a `title`, and may have `artist`, `album`, `artwork`, `duration` in seconds, `src` and `disabled`. A
`disabled` track is shown in lists and passed over when playing, such as one that is not out yet.

## Shuffle and repeat

- With shuffle on, the track that plays goes on, and the others follow in a mixed order, each once. Off again, the order is that
  of the list
- Repeat is `'off'`, `'all'` or `'one'`. When a track ends, `'one'` plays it again, and `'all'` starts over after the last one. The
  button for the next track always goes on to another track
- The button for the previous track goes back to the start of the track. Pressed in its first 3 seconds, it goes to the track
  before

## The bar

`PlayerBar` shows the cover and the title, the buttons, the line of the track and the volume. Where it is narrower than 640px it
shows the title, play and the next track, over a thin line of how far the track is. Give it `onOpen` there: the cover and the
title become a button that opens your larger view with the rest.

- While a track waits for its data, a ring turns on the play button after a moment, and a screen reader hears "Loading…"
- A track that cannot be played says so, with a button to try again. `error` replaces the text with your own
- `actions` puts your buttons before the volume, and `noVolume` leaves the volume out, as on a phone
- Shuffle and repeat that are on have the accent color and a dot, and say their state to screen readers

<!-- props: PlayerBar -->

## A list of tracks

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

- A press, or Enter, plays a track. The one in the player is marked, and with `playing` its bars move and a screen reader hears
  "Now playing"
- `covers` shows small covers in place of the numbers, for a playlist of tracks from many albums
- `actions` gives each row your own buttons, such as a menu
- `loading`, `error` with `onRetry`, and `empty` are the same states as in the other lists. Tracks that are there stay while more
  are fetched

<!-- props: TrackList -->

## Covers

`Cover` is a square that keeps its place while the picture is read. Without a picture, or when it cannot be read, it draws a
note. It says nothing to screen readers, so write the title beside it.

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

## The large view

`NowPlaying` is what the bar opens: the cover, the title, the line of the track and all buttons, and beside them the words of the
song and what plays next. Where it is narrow, it is one column. The cover is a little smaller while nothing plays.

```tsx file=src/Listening.tsx
import { NowPlaying, parseLyrics, useCoverBackdrop, type Player } from '@soroe/ui/react';

const lyrics = parseLyrics(`[00:05.00]Paper boats on a morning tide
[00:09.50]Fold the map and let it ride`);

export default function Listening({ player, onClose }: { player: Player; onClose: () => void }) {
  const backdrop = useCoverBackdrop(player.track?.artwork);
  return <NowPlaying player={player} lyrics={lyrics} backdrop={backdrop} onClose={onClose} />;
}
```

- `backdrop` is a dark color behind it, going darker to the bottom. With it the view wears the dark theme, in a light app too
- `useCoverBackdrop` makes that color from the cover: its main hue, made as dark as the text of the dark theme needs. The text
  then has a contrast of 7 or more, and the muted text of 4.5 or more, whatever the cover is. It reads the picture in the
  browser, so a cover from another site must be served with CORS headers. Otherwise there is no color and the view keeps the
  colors of the app. You can also give `backdrop` a dark color of your own
- `lyrics`, `actions`, `error`, `noVolume` and `noQueue` choose what is in it. `onClose` adds a button at the top to go back
- The corners are round, for a view placed in a page or a dialog. `fill` is for a view that takes all of the screen: it is as
  tall as what holds it and its corners are square

<!-- props: NowPlaying -->

## Lyrics

`parseLyrics` reads the text of an `.lrc` file, in which each line has its time: `[01:05.20]A line`. `Lyrics` shows the lines. The
one that is sung is bright and stays in the middle of the box, and the others are dim.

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

- With `onSeek` each line is a button that goes to its time
- While the pointer or the focus is in the box, it does not move by itself, so that the words can be read and scrolled
- A screen reader is not told each line as it is sung: that would talk over the song. The lines can be read like any text
- Give the box a height, or let `NowPlaying` do it

<!-- props: Lyrics -->

## Album cards

`AlbumCard` is the card of an album, a playlist or an artist, for a grid or a row of them.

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

The button to play is on the cover. It is seen when the card is pointed at or has the focus, on a touch screen always, and it
stays while the album is `playing`.

<!-- props: AlbumCard -->

## The lock screen and headsets

`usePlayer` tells the device what plays through the Media Session API: the title, the artist, the album and the cover, whether it
plays, and how far it is. The lock screen of a phone, a watch, the media keys of a keyboard and the buttons of a headset can then
play, pause, go to the next and the previous track, and move in the track. Nothing is to be set up. An app that speaks to the
device itself turns it off with `usePlayer(ref, { tracks, mediaSession: false })`.

## Not there yet

- Tracks follow each other with the short pause that reading the next file takes. Playing without any gap, and fading one track
  into the next, are not built
- `Lyrics` follows lines, not single words
