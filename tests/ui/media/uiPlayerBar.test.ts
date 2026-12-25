/** The music parts of Soroe UI: the bar of a player, the list of tracks and the cover. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const { jsx } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const { playerOf, tracks } = await import('./fakePlayer');

afterEach(clear);

describe('the bar of a player', () => {
  test('shows the track, and its buttons do what they say', () => {
    const { player, controls, did } = playerOf();
    draw(ui.PlayerBar, { player });
    expect(named('Player').localName).toBe('section');
    expect(one('.soroe-title').textContent).toBe('Paper Boats');
    expect(one('.soroe-artist').textContent).toBe('Mio');
    named('Play').click();
    named('Next').click();
    named('Previous').click();
    named('Shuffle').click();
    named('Repeat: off').click();
    expect(controls.toggle).toHaveBeenCalledTimes(1);
    expect(did.next).toHaveBeenCalledTimes(1);
    expect(did.previous).toHaveBeenCalledTimes(1);
    expect(did.setShuffle).toHaveBeenCalledWith(true);
    expect(did.setRepeat).toHaveBeenCalledWith('all');
    expect(named('Shuffle').getAttribute('aria-pressed')).toBe('false');
  });
  test('says what is on: playing, shuffle, and which repeat', () => {
    const { player, did } = playerOf({ shuffle: true, repeat: 'one' }, { playing: true });
    draw(ui.PlayerBar, { player, label: 'Music' });
    expect(named('Music').localName).toBe('section');
    expect(named('Pause').localName).toBe('button');
    expect(named('Shuffle').getAttribute('aria-pressed')).toBe('true');
    expect(named('Shuffle').classList.contains('is-on')).toBe(true);
    named('Shuffle').click();
    named('Repeat: this track').click();
    expect(did.setShuffle).toHaveBeenCalledWith(false);
    expect(did.setRepeat).toHaveBeenCalledWith('off');
  });
  test('with no track, or none after it, the buttons that lead nowhere are off', () => {
    draw(ui.PlayerBar, { player: playerOf({ track: undefined }).player, onOpen: mock() });
    const off = (name: string): boolean => (named(name) as HTMLButtonElement).disabled;
    expect([off('Play'), off('Next'), off('Previous')]).toEqual([true, true, true]);
    // Nothing to open either
    expect(all('button.soroe-track')).toEqual([]);
    draw(ui.PlayerBar, { player: playerOf({ hasNext: false }).player });
    expect([off('Play'), off('Next'), off('Previous')]).toEqual([false, true, false]);
  });
  test('the line and the volume move the element', async () => {
    const { player, controls } = playerOf({}, { time: 20, volume: 0.5 });
    draw(ui.PlayerBar, { player });
    await flush(60);
    const line = named('Seek') as HTMLInputElement;
    line.value = '80';
    line.dispatchEvent(new Event('change', { bubbles: true }));
    expect(controls.seek).toHaveBeenCalledWith(80);
    named('Mute').click();
    expect(controls.setMuted).toHaveBeenCalledWith(true);
    // The thin line of the narrow bar is as long as the part that has played
    expect(one('.soroe-line > span').style.inlineSize).toBe('10%');
  });
  test('the cover and the title open the larger view when the app has one', () => {
    const onOpen = mock();
    draw(ui.PlayerBar, { player: playerOf().player, onOpen, noVolume: true });
    const open = one('button.soroe-track');
    expect(open.textContent).toBe('Paper BoatsMioOpen the player');
    open.click();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(all('[aria-label="Volume"]')).toEqual([]);
  });
  test('says that a track waits for its data, and takes what the app puts at its end', () => {
    draw(ui.PlayerBar, {
      player: playerOf({}, { waiting: true }).player,
      actions: jsx('button', { type: 'button', children: 'Queue' }),
    });
    expect(named('Play').classList.contains('is-waiting')).toBe(true);
    expect(one('[role="status"]').textContent).toBe('Loading…');
    expect(one('.soroe-end').textContent).toContain('Queue');
  });
  test('a track that cannot be played says so, with a button to try again', () => {
    const { player, controls } = playerOf({}, { error: 'network' });
    draw(ui.PlayerBar, { player });
    expect(one('.soroe-error').textContent).toBe('This track cannot be played.Try again');
    one('.soroe-error button').click();
    expect(controls.retry).toHaveBeenCalledTimes(1);
    draw(ui.PlayerBar, { player: playerOf().player, error: 'Sign in to listen.' });
    expect(one('.soroe-error').textContent).toBe('Sign in to listen.Try again');
  });
});

describe('a list of tracks', () => {
  const rows = (): HTMLElement[] => all('li');
  test('lists the tracks with their number, album and length, and plays the one pressed', () => {
    const onPlay = mock();
    draw(ui.TrackList, { tracks, label: 'Small Hours', onPlay });
    expect(named('Small Hours').localName).toBe('ol');
    expect(rows().map((row) => row.textContent)).toEqual([
      '1Paper BoatsMioSmall Hours1:05',
      '2Citrus HourMio',
      '3Night Bus',
    ]);
    all('li button')[1]?.click();
    expect(onPlay).toHaveBeenCalledWith(tracks[1]);
    expect((all('li button')[2] as HTMLButtonElement).disabled).toBe(true);
    expect(all('[aria-current]')).toEqual([]);
  });
  test('marks the track that is in the player, and says when it plays', () => {
    draw(ui.TrackList, { tracks, label: 'Album', current: 'b', onPlay: mock() });
    const [, row] = rows();
    expect(row?.classList.contains('is-current')).toBe(true);
    expect(one('[aria-current="true"]').textContent).toBe('Citrus HourMio');
    expect(one('.soroe-bars').classList.contains('is-moving')).toBe(false);
    draw(ui.TrackList, { tracks, label: 'Album', current: 'b', playing: true, onPlay: mock() });
    expect(one('[aria-current="true"]').textContent).toBe('Citrus HourMioNow playing');
    expect(one('.soroe-bars').classList.contains('is-moving')).toBe(true);
  });
  test('shows covers in place of the numbers, and what the app puts in each row', () => {
    draw(ui.TrackList, {
      tracks,
      label: 'Mix',
      covers: true,
      onPlay: mock(),
      actions: (track) => jsx('button', { type: 'button', children: `Like ${track.title}` }),
    });
    expect(all('.soroe-number')).toEqual([]);
    expect(all('.soroe-cover img').map((img) => img.getAttribute('src'))).toEqual(['/b.png']);
    expect(all('.soroe-actions').map((el) => el.textContent)).toEqual([
      'Like Paper Boats',
      'Like Citrus Hour',
      'Like Night Bus',
    ]);
  });
  test('while the tracks are fetched it is busy, and keeps the ones it has', () => {
    draw(ui.TrackList, { tracks: [], label: 'Album', loading: true, onPlay: mock() });
    expect(one('.soroe-track-list').getAttribute('aria-busy')).toBe('true');
    expect(one('[role="status"]').textContent).toBe('Loading');
    expect(all('.soroe-waiting')).toHaveLength(1);
    draw(ui.TrackList, { tracks, label: 'Album', loading: 'Fetching more', onPlay: mock() });
    expect(one('[role="status"]').textContent).toBe('Fetching more');
    expect(rows()).toHaveLength(3);
    expect(all('.soroe-waiting')).toEqual([]);
  });
  test('says what went wrong, with a button to try again when the app can', () => {
    const onRetry = mock();
    draw(ui.TrackList, {
      tracks: [],
      label: 'Album',
      error: 'No network.',
      onRetry,
      onPlay: mock(),
    });
    expect(one('[role="status"]').textContent).toBe('No network.');
    one('.soroe-load button').click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    // The error wins over loading and empty
    draw(ui.TrackList, {
      tracks: [],
      label: 'Album',
      error: 'No network.',
      loading: true,
      empty: 'Nothing',
      onPlay: mock(),
    });
    expect(one('.soroe-track-list').hasAttribute('aria-busy')).toBe(false);
    expect(one('.soroe-load').textContent).toBe('No network.');
    expect(all('button, .soroe-state')).toEqual([]);
  });
  test('says that it is empty only when it is, and nothing is being fetched', () => {
    draw(ui.TrackList, { tracks: [], label: 'Album', empty: 'No tracks yet.', onPlay: mock() });
    expect(one('.soroe-state').textContent).toBe('No tracks yet.');
    draw(ui.TrackList, {
      tracks: [],
      label: 'Album',
      empty: 'None',
      loading: true,
      onPlay: mock(),
    });
    expect(all('.soroe-state')).toEqual([]);
    draw(ui.TrackList, { tracks, label: 'Album', empty: 'None', onPlay: mock() });
    expect(all('.soroe-state')).toEqual([]);
  });
});

describe('a cover', () => {
  test('draws the picture, and a note where there is none or it cannot be read', async () => {
    draw(ui.Cover, { src: '/a.png', size: '96px', round: true });
    const cover = one('.soroe-cover');
    expect([cover.getAttribute('aria-hidden'), cover.style.width]).toEqual(['true', '96px']);
    expect(cover.classList.contains('is-round')).toBe(true);
    one('img').dispatchEvent(new Event('error'));
    await flush(60);
    expect([all('img').length, all('.soroe-cover svg').length]).toEqual([0, 1]);
    // Another picture gets its own try
    draw(ui.Cover, { src: '/b.png' });
    await flush(60);
    expect(one('img').getAttribute('src')).toBe('/b.png');
    draw(ui.Cover, { src: undefined });
    await flush(60);
    expect([all('img').length, all('.soroe-cover svg').length]).toEqual([0, 1]);
  });
});
