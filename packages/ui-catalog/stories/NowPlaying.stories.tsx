/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import {
  AlbumCard,
  Lyrics,
  NowPlaying,
  parseLyrics,
  useCoverBackdrop,
  usePlayer,
  type NowPlayingProps,
} from '@soroe/ui/preact';

import { useRef, useState } from '#jsx';

import { inEnglish } from './language';
import { sampleCover } from './sampleSound';
import { sampleTracks } from './sampleTracks';

/**
 * The large view of a music player, opened from the bar.
 *
 * - The cover is a little smaller while nothing plays
 * - `lyrics` shows the words of the song. The line that is sung is bright and stays in the middle,
 *   and a line can be pressed to go to its time. `parseLyrics` reads the text of an `.lrc` file
 * - `backdrop` is a dark color behind it. `useCoverBackdrop` makes one from the cover, always dark
 *   enough for the text, and the view then wears the dark theme in a light app too
 * - What plays next is listed, and a track in it can be pressed
 * - `usePlayer` also tells the device what plays, so that the lock screen and the buttons of a
 *   headset can play, pause and change the track
 * - `AlbumCard` is the card of an album, a playlist or an artist, with a button to play it
 */
const meta: Meta<NowPlayingProps> = {
  title: 'Components/NowPlaying',
  component: NowPlaying,
  subcomponents: { Lyrics, AlbumCard },
  parameters: { layout: 'fullscreen' },
};
export default meta;

/** Words made up for the story, in the times of the first tune. */
const WORDS = parseLyrics(
  [
    '[00:00.00]Paper boats on a morning tide',
    '[00:02.00]Fold the map and let it ride',
    '[00:04.00]',
    '[00:05.00]Every harbor has a light',
    '[00:07.00]Count the ones we pass tonight',
    '[00:09.00]Paper boats, hold on tight',
  ].join('\n'),
);

function View({ plain = false, bare = false }: { plain?: boolean; bare?: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const tracks = sampleTracks();
  const player = usePlayer(audioRef, { tracks, startAt: 'track-1' });
  const backdrop = useCoverBackdrop(plain ? undefined : player.track?.artwork);
  return (
    <>
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- 歌詞は画面に出している。曲そのものに言葉は無い */}
      <audio ref={audioRef} preload="metadata" />
      <NowPlaying
        player={player}
        backdrop={backdrop}
        lyrics={bare || player.track?.id !== 'track-1' ? undefined : WORDS}
        noQueue={bare}
        onClose={() => undefined}
      />
    </>
  );
}

export const Default: StoryObj<NowPlayingProps> = {
  render: () => <View />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const view = canvas.getByRole('region', { name: 'Now playing' });
    await expect(view).toHaveTextContent('Paper Boats');
    await expect(canvas.getByRole('group', { name: 'Lyrics' })).toHaveTextContent('Every harbor');
    await waitFor(() => expect(view).toHaveAttribute('data-soroe-theme', 'dark'));
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(view).toHaveTextContent('Slow Train North'));
  }),
};

/** Without a backdrop it has the colors of the app. */
export const Plain: StoryObj<NowPlayingProps> = {
  render: () => <View plain />,
};

/** Without lyrics and without the list of what plays next, it is one column. */
export const OnlyThePlayer: StoryObj<NowPlayingProps> = {
  render: () => <View bare />,
};

function Follow() {
  const [time, setTime] = useState(5.5);
  return (
    <div style={{ height: '220px', display: 'grid', padding: '16px' }}>
      <Lyrics lines={WORDS} time={time} onSeek={setTime} />
    </div>
  );
}

/** `Lyrics` by itself, in a box of your own height. Press a line: it becomes the one that is sung. */
export const LyricsAlone: StoryObj<NowPlayingProps> = {
  render: () => <Follow />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Every harbor has a light' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Fold the map and let it ride' }));
    await expect(
      canvas.getByRole('button', { name: 'Fold the map and let it ride' }),
    ).toHaveAttribute('aria-current', 'true');
  }),
};

const onPlay = fn();

/** `AlbumCard` in a grid: albums, one that is playing, and a round one for an artist. */
export const AlbumCards: StoryObj<NowPlayingProps> = {
  parameters: { layout: 'padded' },
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
        gap: '16px',
      }}
    >
      <AlbumCard
        title="Small Hours"
        subtitle="Mio and the Tide"
        artwork={sampleCover(0)}
        href="#small-hours"
        onPlay={onPlay}
      />
      <AlbumCard
        title="Citrus Hour"
        subtitle="2026 · 8 tracks"
        artwork={sampleCover(2)}
        onOpen={() => undefined}
        onPlay={onPlay}
        playing
      />
      <AlbumCard title="Demos" subtitle="Playlist" onPlay={onPlay} />
      <AlbumCard title="Mio and the Tide" subtitle="Artist" artwork={sampleCover(1)} round />
    </div>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Play Small Hours' }));
    await expect(onPlay).toHaveBeenCalled();
    await expect(canvas.getByRole('button', { name: 'Pause Citrus Hour' })).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Small Hours' })).toHaveAttribute(
      'href',
      '#small-hours',
    );
  }),
};
