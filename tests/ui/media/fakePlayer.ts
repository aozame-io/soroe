/** A player as `usePlayer` gives it, for the tests of the parts that show one. Call `setupDom()` first. */
import { mock } from 'bun:test';

import { NO_MEDIA } from '../../../packages/ui/jsx/lib/media';
import type { Player } from '../../../packages/ui/jsx/lib/player';

export const tracks = [
  { id: 'a', title: 'Paper Boats', artist: 'Mio', album: 'Small Hours', duration: 65 },
  { id: 'b', title: 'Citrus Hour', artist: 'Mio', artwork: '/b.png' },
  { id: 'c', title: 'Night Bus', disabled: true },
];

/** A player as `usePlayer` gives it, with every action a mock. */
export function playerOf(values: Partial<Player> = {}, state: Partial<Player['state']> = {}) {
  const controls = {
    play: mock(),
    pause: mock(),
    toggle: mock(),
    seek: mock(),
    skip: mock(),
    setVolume: mock(),
    setMuted: mock(),
    setRate: mock(),
    retry: mock(),
  };
  const did = {
    playTrack: mock(),
    next: mock(),
    previous: mock(),
    setShuffle: mock(),
    setRepeat: mock(),
    playNext: mock(),
  };
  const [track] = tracks;
  const player: Player = {
    tracks,
    track,
    upcoming: [],
    state: { ...NO_MEDIA, duration: 200, ready: true, ...state },
    controls,
    shuffle: false,
    repeat: 'off',
    hasNext: true,
    ...did,
    ...values,
  };
  return { player, controls, did };
}
