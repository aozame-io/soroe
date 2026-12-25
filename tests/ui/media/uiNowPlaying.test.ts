/** The large view of a music player in Soroe UI, the card of an album, and what the device is told. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';
import { audio, tell } from './fakeMedia';

setupDom();
const { jsx } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const { playerOf, tracks } = await import('./fakePlayer');

afterEach(clear);

describe('the large view of a player', () => {
  const lyrics = [
    { time: 0, text: 'One' },
    { time: 30, text: 'Two' },
  ];
  test('shows the track with its line and buttons, and the cover is smaller while nothing plays', () => {
    const { player, did } = playerOf({}, { time: 20 });
    draw(ui.NowPlaying, { player });
    const view = named('Now playing');
    expect([view.localName, view.dataset['soroeTheme'], view.style.backgroundColor]).toEqual([
      'section',
      undefined,
      '',
    ]);
    expect([one('.soroe-title').textContent, one('.soroe-artist').textContent]).toEqual([
      'Paper Boats',
      'Mio',
    ]);
    expect(one('.soroe-cover').classList.contains('is-resting')).toBe(true);
    // What is left, counted down
    expect(all('.soroe-time').map((el) => el.textContent)).toEqual(['0:20', '-3:00']);
    named('Next').click();
    expect(did.next).toHaveBeenCalledTimes(1);
    expect(all('[aria-label="Close"], [aria-label="Lyrics"], [aria-label="Up next"]')).toEqual([]);
    draw(ui.NowPlaying, { player: playerOf({}, { playing: true }).player, label: 'Listening' });
    expect(named('Listening').querySelector('.is-resting')).toBeNull();
  });
  test('with a backdrop it wears the dark theme over that color', () => {
    draw(ui.NowPlaying, { player: playerOf().player, backdrop: 'rgb(40 10 60)' });
    const view = named('Now playing');
    expect(view.dataset['soroeTheme']).toBe('dark');
    expect(view.style.backgroundColor).toBe('rgb(40 10 60)');
    expect(view.classList.contains('has-backdrop')).toBe(true);
  });
  test('shows the words of the song, and a line goes to its time', () => {
    const { player, controls } = playerOf({}, { time: 31 });
    draw(ui.NowPlaying, { player, lyrics });
    expect(one('[aria-label="Lyrics"] [aria-current="true"]').textContent).toBe('Two');
    all('[aria-label="Lyrics"] button')[0]?.click();
    expect(controls.seek).toHaveBeenCalledWith(0);
    draw(ui.NowPlaying, { player, lyrics: [] });
    expect(all('[aria-label="Lyrics"]')).toEqual([]);
  });
  test('lists what plays next, and plays the one pressed', () => {
    const { player, did } = playerOf({ upcoming: tracks.slice(1, 2) });
    draw(ui.NowPlaying, { player });
    expect(one('.soroe-queue-title').textContent).toBe('Up next');
    one('[aria-label="Up next"] button').click();
    expect(did.playTrack).toHaveBeenCalledWith('b');
    draw(ui.NowPlaying, { player, noQueue: true, noVolume: true });
    expect(all('[aria-label="Up next"], [aria-label="Volume"]')).toEqual([]);
    expect(one('section').classList.contains('is-fill')).toBe(false);
    draw(ui.NowPlaying, { player, fill: true });
    expect(one('section').classList.contains('is-fill')).toBe(true);
  });
  test('closes, takes the buttons of the app, and says what went wrong', () => {
    const onClose = mock();
    const { player, controls } = playerOf({}, { error: 'decode', volume: 0.4 });
    draw(ui.NowPlaying, {
      player,
      onClose,
      actions: jsx('button', { type: 'button', children: 'Like' }),
      error: 'Not in your country.',
    });
    named('Close').click();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(one('.soroe-heading').textContent).toBe('Paper BoatsMioLike');
    expect(one('.soroe-error').textContent).toBe('Not in your country.Try again');
    named('Mute').click();
    expect(controls.setMuted).toHaveBeenCalledWith(true);
  });
});

describe('the card of an album', () => {
  test('has a title that leads to its page, and a button on the cover that plays it', () => {
    const onPlay = mock();
    draw(ui.AlbumCard, {
      title: 'Small Hours',
      subtitle: 'Mio',
      artwork: '/a.png',
      href: '/albums/1',
      onPlay,
    });
    expect(one('a').getAttribute('href')).toBe('/albums/1');
    expect([one('a').textContent, one('.soroe-subtitle').textContent]).toEqual([
      'Small Hours',
      'Mio',
    ]);
    expect(one('img').getAttribute('src')).toBe('/a.png');
    named('Play Small Hours').click();
    expect(onPlay).toHaveBeenCalledTimes(1);
    expect(one('.soroe-album-card').classList.contains('is-playing')).toBe(false);
  });
  test('while it plays the button pauses, and stays to be seen', () => {
    draw(ui.AlbumCard, { title: 'Small Hours', onPlay: mock(), playing: true });
    expect(named('Pause Small Hours').localName).toBe('button');
    expect(one('.soroe-album-card').classList.contains('is-playing')).toBe(true);
  });
  test('without a page its title is a button or plain text, and it can be round without a button', () => {
    const onOpen = mock();
    draw(ui.AlbumCard, { title: 'Demos', onOpen });
    one('button.soroe-title').click();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(all('.soroe-play, .soroe-subtitle')).toEqual([]);
    draw(ui.AlbumCard, { title: 'Mio', round: true });
    expect([
      one('.soroe-title').localName,
      one('.soroe-cover').classList.contains('is-round'),
    ]).toEqual(['span', true]);
  });
});

describe('what the device is told (Media Session)', () => {
  type Handler = (asked: { seekTime?: number; seekOffset?: number }) => void;
  /** A device that keeps what it is told. `refuses` are actions it does not know. */
  function device(refuses: string[] = []) {
    const handlers = new Map<string, Handler | null>();
    const session = {
      metadata: undefined as unknown,
      playbackState: 'none',
      positions: [] as unknown[],
      setActionHandler: (action: string, run: Handler | null) => {
        if (refuses.includes(action)) throw new TypeError('not known');
        handlers.set(action, run);
      },
      setPositionState: (position: unknown) => {
        session.positions.push(position);
      },
    };
    Reflect.set(navigator, 'mediaSession', session);
    Reflect.set(globalThis, 'MediaMetadata', function MediaMetadata(given: unknown) {
      return given;
    });
    return { session, handlers };
  }
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'mediaSession');
    Reflect.deleteProperty(globalThis, 'MediaMetadata');
  });

  type Options = Parameters<typeof ui.usePlayer>[1];
  type Seen = { player?: ReturnType<typeof ui.usePlayer> };
  const list = [
    { id: 'a', title: 'A', artist: 'Mio', album: 'Small Hours', artwork: '/a.png', src: '/a.mp3' },
    { id: 'b', title: 'B', src: '/b.mp3' },
  ];
  function Probe({ el, seen, options }: { el: HTMLAudioElement; seen: Seen; options: Options }) {
    seen.player = ui.usePlayer(el, options);
    return null;
  }

  test('hears the track, whether it plays and how long it is', async () => {
    const { session } = device();
    const el = audio({ duration: 100, currentTime: 7 });
    draw(Probe, { el, seen: {}, options: { tracks: list, startAt: 'a' } });
    // Told in effects, which a busy computer may run later than any fixed wait
    await waitFor(() => session.positions.length > 0);
    expect(session.metadata).toEqual({
      title: 'A',
      artist: 'Mio',
      album: 'Small Hours',
      artwork: [{ src: '/a.png' }],
    });
    expect(session.playbackState).toBe('paused');
    expect(session.positions.at(-1)).toEqual({ duration: 100, playbackRate: 1, position: 7 });
    el.paused = false;
    tell(el, 'play');
    await flush(60);
    expect(session.playbackState).toBe('playing');
  });
  test('its buttons play, pause, change the track and move in it', async () => {
    const { session, handlers } = device();
    const el = audio({ duration: 100, currentTime: 50 });
    const seen: Seen = {};
    draw(Probe, { el, seen, options: { tracks: list, startAt: 'a' } });
    await flush(60);
    handlers.get('play')?.({});
    expect(el.did.play).toHaveBeenCalledTimes(1);
    handlers.get('pause')?.({});
    expect(el.did.pause).toHaveBeenCalledTimes(1);
    handlers.get('seekto')?.({ seekTime: 80 });
    expect(el.currentTime).toBe(80);
    handlers.get('seekto')?.({});
    handlers.get('seekbackward')?.({});
    expect(el.currentTime).toBe(70);
    handlers.get('seekforward')?.({ seekOffset: 5 });
    expect(el.currentTime).toBe(75);
    handlers.get('seekforward')?.({});
    handlers.get('seekbackward')?.({ seekOffset: 5 });
    expect(el.currentTime).toBe(80);
    handlers.get('nexttrack')?.({});
    await flush(60);
    expect(seen.player?.track?.id).toBe('b');
    // A track with a title only: the rest is empty, and there is no picture
    expect(session.metadata).toEqual({ title: 'B', artist: '', album: '', artwork: [] });
    // The new track is at its start, as the browser tells when it reads another file
    el.currentTime = 0;
    tell(el, 'timeupdate');
    await flush(60);
    handlers.get('previoustrack')?.({});
    await flush(60);
    expect(seen.player?.track?.id).toBe('a');
    // Taken away with the player
    clear();
    await flush(60);
    expect([...handlers.values()].every((run) => run === null)).toBe(true);
  });
  test('a device that does not know an action, a position or a track still gets the rest', async () => {
    const { session, handlers } = device(['seekto']);
    session.setPositionState = () => {
      throw new TypeError('no positions');
    };
    const el = audio({ duration: Number.NaN });
    const seen: Seen = {};
    draw(Probe, { el, seen, options: { tracks: list } });
    await flush(60);
    // No track yet: nothing is told
    expect([session.metadata, handlers.size, session.playbackState]).toEqual([null, 0, 'none']);
    seen.player?.playTrack('a');
    await flush(60);
    expect(handlers.has('seekto')).toBe(false);
    expect(typeof handlers.get('nexttrack')).toBe('function');
    el.duration = 100;
    tell(el, 'durationchange');
    await flush(60);
    expect(session.playbackState).toBe('playing');
  });
  test('is told nothing when the app says so, or where the browser has no such thing', async () => {
    const { session, handlers } = device();
    draw(Probe, {
      el: audio(),
      seen: {},
      options: { tracks: list, startAt: 'a', mediaSession: false },
    });
    await flush(60);
    expect([session.metadata, handlers.size]).toEqual([undefined, 0]);
    clear();
    Reflect.deleteProperty(navigator, 'mediaSession');
    const seen: Seen = {};
    draw(Probe, { el: audio(), seen, options: { tracks: list, startAt: 'a' } });
    await flush(60);
    expect(seen.player?.track?.id).toBe('a');
  });
});
