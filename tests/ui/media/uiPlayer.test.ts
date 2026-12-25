/** `usePlayer` of Soroe UI: the tracks of a list go through one `<audio>`, one after the other. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { clear, draw } from '../../stage';
import { audio, tell, type FakeAudio } from './fakeMedia';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

type Options = Parameters<typeof ui.usePlayer>[1];
type Seen = { player?: ReturnType<typeof ui.usePlayer> };

const tracks = ['a', 'b', 'c'].map((id) => ({ id, title: id.toUpperCase(), src: `/${id}.mp3` }));

function Probe({ el, seen, options }: { el: FakeAudio | null; seen: Seen; options: Options }) {
  seen.player = ui.usePlayer(el, options);
  return null;
}

async function start(
  options: Partial<Options> = {},
  el: FakeAudio | null = audio({ duration: 100 }),
) {
  const seen: Seen = {};
  const all = { tracks, ...options };
  draw(Probe, { el, seen, options: all });
  await flush(60);
  const again = async (next: Partial<Options>): Promise<void> => {
    draw(Probe, { el, seen, options: { ...all, ...next } });
    await flush(60);
  };
  return { el, seen, again, player: () => seen.player as NonNullable<Seen['player']> };
}

/** The track came to its end, as the browser tells it. */
async function end(el: FakeAudio): Promise<void> {
  el.ended = true;
  el.paused = true;
  tell(el, 'ended');
  await flush(60);
  // What follows has begun, which the browser tells too
  el.ended = false;
  tell(el, 'playing');
  await flush(60);
}

describe('usePlayer', () => {
  test('has the first track ready and plays nothing until asked', async () => {
    const { el, player } = await start({ startAt: 'b' });
    expect(player().track?.id).toBe('b');
    expect(el?.getAttribute('src')).toBe('/b.mp3');
    expect(el?.did.play).not.toHaveBeenCalled();
    expect(player().upcoming.map((track) => track.id)).toEqual(['c']);
    expect(player().hasNext).toBe(true);
  });
  test('without a track to start at, it has none, and next begins with the first', async () => {
    const { el, player } = await start();
    expect(player().track).toBeUndefined();
    expect(el?.getAttribute('src')).toBeNull();
    player().next();
    await flush(60);
    expect(player().track?.id).toBe('a');
    expect(el?.did.play).toHaveBeenCalledTimes(1);
  });
  test('plays the track that is asked for, and tells the app', async () => {
    const onTrackChange = mock((_track: { id: string }) => undefined);
    const { el, player } = await start({ startAt: 'a', onTrackChange });
    expect(onTrackChange).not.toHaveBeenCalled();
    player().playTrack('c');
    await flush(60);
    expect(el?.getAttribute('src')).toBe('/c.mp3');
    expect(el?.did.play).toHaveBeenCalledTimes(1);
    expect(onTrackChange).toHaveBeenCalledWith(expect.objectContaining({ id: 'c' }));
    expect(player().hasNext).toBe(false);
  });
  test('asked for the track that is there, it starts it again', async () => {
    const { el, player } = await start({ startAt: 'a' });
    if (el !== null) el.currentTime = 40;
    player().playTrack('a');
    await flush(60);
    expect(el?.currentTime).toBe(0);
    expect(el?.did.play).toHaveBeenCalledTimes(1);
  });
  test('does not play a track that is not in the list, or that cannot be played', async () => {
    const list = [...tracks, { id: 'd', title: 'D', disabled: true }];
    const { el, player } = await start({ tracks: list, startAt: 'a' });
    player().playTrack('d');
    player().playTrack('nowhere');
    player().playNext('d');
    await flush(60);
    expect(player().track?.id).toBe('a');
    expect(el?.did.play).not.toHaveBeenCalled();
    expect(player().upcoming.map((track) => track.id)).toEqual(['b', 'c']);
  });
  test('at the end of a track the next one plays, and after the last it stops', async () => {
    const { el, player } = await start({ startAt: 'b' });
    if (el === null) throw new Error('no element');
    await end(el);
    expect(player().track?.id).toBe('c');
    expect(el.did.play).toHaveBeenCalledTimes(1);
    await end(el);
    expect(player().track?.id).toBe('c');
    expect(el.did.play).toHaveBeenCalledTimes(1);
  });
  test('with repeat, the same track or the first one plays again', async () => {
    const { el, player } = await start({ startAt: 'c', repeat: 'one' });
    if (el === null) throw new Error('no element');
    el.currentTime = 100;
    await end(el);
    expect(player().track?.id).toBe('c');
    expect(el.currentTime).toBe(0);
    expect(el.did.play).toHaveBeenCalledTimes(1);
    player().setRepeat('all');
    await flush(60);
    expect(player().repeat).toBe('all');
    await end(el);
    expect(player().track?.id).toBe('a');
  });
  test('previous goes to the start of the track, and in its first seconds to the one before', async () => {
    const { el, player } = await start({ startAt: 'b' });
    if (el === null) throw new Error('no element');
    el.currentTime = 30;
    tell(el, 'timeupdate');
    await flush(60);
    player().previous();
    await flush(60);
    expect([player().track?.id, el.currentTime]).toEqual(['b', 0]);
    tell(el, 'timeupdate');
    await flush(60);
    player().previous();
    await flush(60);
    expect(player().track?.id).toBe('a');
    // Before the first there is nothing: it stays, at its start
    player().previous();
    await flush(60);
    expect(player().track?.id).toBe('a');
  });
  test('shuffle mixes what follows and keeps the track, and a track can be put next', async () => {
    const { player } = await start({ startAt: 'b', random: () => 0 });
    player().setShuffle(true);
    await flush(60);
    expect(player().shuffle).toBe(true);
    expect(player().track?.id).toBe('b');
    expect(player().upcoming.map((track) => track.id)).toEqual(['c', 'a']);
    player().playNext('a');
    await flush(60);
    expect(player().upcoming.map((track) => track.id)).toEqual(['a', 'c']);
    player().setShuffle(false);
    await flush(60);
    expect(player().upcoming.map((track) => track.id)).toEqual(['c']);
  });
  test('given another list, the track goes on if it is still there', async () => {
    const { el, player, again } = await start({ startAt: 'b' });
    const [a, b, c] = tracks;
    if (a === undefined || b === undefined || c === undefined) throw new Error('no tracks');
    await again({ tracks: [c, b] });
    expect(player().track?.id).toBe('b');
    expect(player().upcoming).toEqual([]);
    await again({ tracks: [c, a] });
    expect(player().track).toBeUndefined();
    expect(el?.did.play).not.toHaveBeenCalled();
  });
  test('without an element it still keeps the order', async () => {
    const { player } = await start({ startAt: 'a' }, null);
    player().next();
    await flush(60);
    expect(player().track?.id).toBe('b');
  });
});
