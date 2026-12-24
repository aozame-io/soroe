/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  Cover,
  PlayerBar,
  TrackList,
  usePlayer,
  type PlayerBarProps,
  type Track,
} from '@soroe/ui/preact';

import { useRef } from '#jsx';

import { inEnglish } from './language';
import { sampleCover } from './sampleSound';
import { sampleTracks } from './sampleTracks';

/**
 * The bar of a music player that stays at the bottom of an app. `usePlayer` holds the tracks and the
 * `<audio>` of the app, and the bar shows what it gives.
 *
 * - When a track ends the next one plays, as shuffle and repeat say. Repeat goes through off, all
 *   tracks and this track
 * - The button for the previous track goes back to the start of the track. In its first 3 seconds
 *   it goes to the track before
 * - Where the bar is narrow it shows the track, play and the next track, over a thin line of how far
 *   it is. Give it `onOpen` there, to open a larger view with the rest
 * - While a track waits for its data a ring turns on the edge of the play button, and a track that cannot be
 *   played says so, with a button to try again
 * - `Cover` is the square of a track or an album. Without a picture it draws a note
 */
const meta: Meta<PlayerBarProps> = {
  title: 'Components/PlayerBar',
  component: PlayerBar,
  subcomponents: { Cover },
  parameters: { layout: 'fullscreen' },
};
export default meta;

function Bar({
  tracks,
  width,
  ...props
}: Partial<PlayerBarProps> & { tracks: Track[]; width?: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [first] = tracks;
  const player = usePlayer(audioRef, {
    tracks,
    ...(first === undefined ? {} : { startAt: first.id }),
  });
  return (
    <div style={{ maxWidth: width ?? 'none' }}>
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- 言葉の無い曲なので、字幕にするものが無い */}
      <audio ref={audioRef} preload="metadata" />
      <PlayerBar {...props} player={player} />
    </div>
  );
}

export const Default: StoryObj<PlayerBarProps> = {
  render: () => <Bar tracks={sampleTracks()} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    // What a narrow bar shows too: the catalog also runs this at the width of a small phone
    const bar = canvas.getByRole('region', { name: 'Player' });
    await expect(bar).toHaveTextContent('Paper Boats');
    await expect(canvas.getByRole('button', { name: 'Play' })).toBeEnabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(bar).toHaveTextContent('Slow Train North'));
  }),
};

/** As on a phone: the track, play and the next track. The cover and the title open the larger view. */
export const Narrow: StoryObj<PlayerBarProps> = {
  render: () => <Bar tracks={sampleTracks()} width="360px" onOpen={() => undefined} />,
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /Open the player/u })).toBeVisible();
    await expect(canvas.queryByRole('slider', { name: 'Seek' })).toBeNull();
  }),
};

const broken: Track[] = [
  {
    id: 'broken',
    title: 'Paper Boats',
    artist: 'Mio and the Tide',
    src: 'data:audio/wav;base64,AAAA',
  },
];

/** A file that cannot be read. The text is the bar's own, or the `error` of the app. */
export const CannotPlay: StoryObj<PlayerBarProps> = {
  render: () => <Bar tracks={broken} />,
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText('This track cannot be played.')).toBeVisible());
    await expect(canvas.getByRole('button', { name: 'Try again' })).toBeVisible();
  }),
};

function Album() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const tracks = sampleTracks();
  const player = usePlayer(audioRef, { tracks, startAt: 'track-1' });
  return (
    <div style={{ display: 'grid', gridTemplateRows: '1fr auto', height: '420px' }}>
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- 言葉の無い曲なので、字幕にするものが無い */}
      <audio ref={audioRef} preload="metadata" />
      <div style={{ overflow: 'auto', padding: '16px' }}>
        <TrackList
          label="Small Hours"
          tracks={tracks}
          current={player.track?.id}
          playing={player.state.playing}
          onPlay={(track) => player.playTrack(track.id)}
        />
      </div>
      <PlayerBar player={player} />
    </div>
  );
}

/** With a `TrackList` over it, as the page of an album: pressing a track plays it in the bar. */
export const WithTrackList: StoryObj<PlayerBarProps> = {
  render: () => <Album />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Citrus Hour/u }));
    const bar = canvas.getByRole('region', { name: 'Player' });
    await waitFor(() => expect(bar).toHaveTextContent('Citrus Hour'));
    await expect(canvas.getByRole('button', { name: /Citrus Hour/u })).toHaveAttribute(
      'aria-current',
      'true',
    );
  }),
};

/** `Cover` by itself: with a picture, without one, and round for an artist. */
export const Covers: StoryObj<PlayerBarProps> = {
  parameters: { layout: 'padded' },
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'end' }}>
      <Cover src={sampleCover(0)} size="120px" />
      <Cover size="120px" />
      <Cover src={sampleCover(1)} size="72px" round />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('img')).toHaveLength(2));
    await expect(canvasElement.querySelectorAll('svg')).toHaveLength(1);
  },
};
