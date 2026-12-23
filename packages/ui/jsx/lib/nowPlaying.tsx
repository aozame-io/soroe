/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronDownIcon } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { lookOf, type LookProps } from '../look';
import { useWords } from './context';
import { Cover } from './cover';
import type { LyricLine } from './lyrics';
import { Lyrics } from './lyricsView';
import { MediaSeek } from './mediaSeek';
import { MediaVolume } from './mediaVolume';
import type { Player } from './player';
import { PlayerStatus, Transport } from './playerBar';
import { TrackList } from './trackList';

import s from './nowPlaying.module.css';

export type NowPlayingProps = LookProps & {
  /** What `usePlayer` gives. */
  player: Player;
  /** Its name for screen readers. Left out, `Now playing` in the language of the app. */
  label?: string;
  /** With it, a button at the top closes the view: the way back to the page. */
  onClose?: () => void;
  /** The words of the track with their times. They follow the song, and a line can be pressed. */
  lyrics?: readonly LyricLine[] | undefined;
  /**
   * A dark color behind it, such as what `useCoverBackdrop` makes from the cover. With it the view
   * wears the dark theme, in a light app too, so that the text stays readable.
   */
  backdrop?: string | undefined;
  /** Beside the title: a button to like the track, a menu. */
  actions?: ReactNode;
  /** Said in place of "This track cannot be played." when the file cannot be read. */
  error?: ReactNode;
  /** Without the volume, as on a phone, which has its own buttons for it. */
  noVolume?: boolean;
  /** Without the list of what plays next. */
  noQueue?: boolean;
  /** Takes all of the screen: as tall as what holds it, with square corners. Left out, the corners are round. */
  fill?: boolean;
};

/**
 * The large view of a music player: the cover, the title, the line of the track and the buttons,
 * and beside them the words of the song and what plays next. The cover is a little smaller while
 * nothing plays.
 */
export function NowPlaying({
  player,
  label,
  onClose,
  lyrics,
  backdrop,
  actions,
  error,
  noVolume = false,
  noQueue = false,
  fill = false,
  ...look
}: NowPlayingProps) {
  const words = useWords();
  const { track, state, controls, upcoming } = player;
  const hasLyrics = lyrics !== undefined && lyrics.length > 0;
  const hasQueue = !noQueue && upcoming.length > 0;
  return (
    <section
      {...lookOf(
        cx(s['now-playing'], backdrop !== undefined && s['has-backdrop'], fill && s['is-fill']),
        look,
      )}
      aria-label={label ?? words.nowPlaying}
      data-soroe-theme={backdrop === undefined ? undefined : 'dark'}
      style={backdrop === undefined ? undefined : { backgroundColor: backdrop }}
    >
      <div className={s['inside']}>
        <div className={s['main']}>
          {onClose === undefined ? null : (
            <IconButton
              icon={<ChevronDownIcon />}
              label={words.close}
              className={s['close']}
              onClick={onClose}
            />
          )}
          <Cover
            src={track?.artwork}
            className={cx(s['cover'], !state.playing && s['is-resting'])}
          />
          <div className={s['heading']}>
            <div className={s['titles']}>
              <span className={s['title']}>{track?.title}</span>
              <span className={s['artist']}>{track?.artist}</span>
            </div>
            {actions}
          </div>
          <MediaSeek
            className={s['seek']}
            time={state.time}
            duration={state.duration}
            buffered={state.buffered}
            times="remaining"
            onTimeChange={controls.seek}
          />
          <Transport player={player} large />
          <PlayerStatus player={player} error={error} />
          {noVolume ? null : (
            <MediaVolume
              className={s['volume']}
              volume={state.volume}
              muted={state.muted}
              onVolumeChange={controls.setVolume}
              onMutedChange={controls.setMuted}
            />
          )}
        </div>
        {hasLyrics || hasQueue ? (
          <div className={s['side']}>
            {hasLyrics ? (
              <Lyrics
                className={s['lyrics']}
                lines={lyrics}
                time={state.time}
                onSeek={controls.seek}
              />
            ) : null}
            {hasQueue ? (
              <div className={s['queue']}>
                <span className={s['queue-title']}>{words.upNext}</span>
                <TrackList
                  label={words.upNext}
                  tracks={upcoming}
                  covers
                  onPlay={(next) => player.playTrack(next.id)}
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
