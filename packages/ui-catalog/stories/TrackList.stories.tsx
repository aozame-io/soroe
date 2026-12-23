/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { TrackList, type TrackListProps } from '@soroe/ui/preact';

import { inEnglish } from './language';
import { sampleTracks } from './sampleTracks';

/**
 * The tracks of an album or a playlist.
 *
 * - A press, or Enter, plays a track. Pointed at, its number turns into the sign for playing
 * - `current` marks the track that is in the player. With `playing` its bars move, and a screen
 *   reader hears "Now playing"
 * - A `disabled` track is shown and cannot be pressed: one that is not out yet
 * - `covers` shows small covers in place of the numbers, for a playlist of tracks from many albums
 * - `loading`, `error` with `onRetry`, and `empty` are the states of every list
 */
const meta: Meta<TrackListProps> = {
  title: 'Components/TrackList',
  component: TrackList,
  args: { label: 'Small Hours', current: 'track-2', playing: true, covers: false, onPlay: fn() },
  argTypes: { tracks: { control: false }, actions: { control: false } },
};
export default meta;

export const Default: StoryObj<TrackListProps> = {
  render: (args) => <TrackList {...args} tracks={sampleTracks()} />,
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const list = canvas.getByRole('list', { name: 'Small Hours' });
    await expect(list.querySelectorAll('li')).toHaveLength(5);
    await expect(
      canvas.getByRole('button', { name: /Slow Train North.*Now playing/u }),
    ).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: /Citrus Hour/u }));
    await expect(args.onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'track-3' }));
    await expect(canvas.getByRole('button', { name: /Night Bus Lullaby/u })).toBeDisabled();
  }),
};

/** Small covers in place of the numbers. */
export const Covers: StoryObj<TrackListProps> = {
  args: { covers: true },
  render: (args) => <TrackList {...args} tracks={sampleTracks()} />,
};

/** While the tracks are fetched. The lines come after a moment, so that a quick answer shows none. */
export const Loading: StoryObj<TrackListProps> = {
  args: { loading: true, current: undefined },
  render: (args) => <TrackList {...args} tracks={[]} />,
};

/** The tracks could not be fetched. */
export const Failed: StoryObj<TrackListProps> = {
  args: { error: 'The tracks could not be loaded.', onRetry: fn(), current: undefined },
  render: (args) => <TrackList {...args} tracks={[]} />,
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(args.onRetry).toHaveBeenCalledTimes(1);
  }),
};

/** A playlist with nothing in it yet. */
export const Empty: StoryObj<TrackListProps> = {
  args: { empty: 'No tracks yet. Add some from an album.', current: undefined },
  render: (args) => <TrackList {...args} tracks={[]} />,
};
