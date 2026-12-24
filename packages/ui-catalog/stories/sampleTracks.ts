/** An album made up for the stories of the music parts: the tunes and the covers are made in sampleSound.ts. */
import type { Track } from '@soroe/ui/preact';

import { sampleCover, sampleSeconds, sampleSound } from './sampleSound';

const TITLES = ['Paper Boats', 'Slow Train North', 'Citrus Hour', 'Window Seat'];

/** Four tracks that play, and one that is not out yet. */
export function sampleTracks(): Track[] {
  const tracks: Track[] = TITLES.map((title, i) => ({
    id: `track-${String(i + 1)}`,
    title,
    artist: 'Mio and the Tide',
    album: 'Small Hours',
    artwork: sampleCover(i),
    duration: sampleSeconds(i),
    src: sampleSound(i),
  }));
  return [
    ...tracks,
    {
      id: 'track-5',
      title: 'Night Bus Lullaby',
      artist: 'Mio and the Tide',
      album: 'Small Hours',
      disabled: true,
    },
  ];
}
