/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import {
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  RepeatOneIcon,
  ShuffleIcon,
  SkipBackIcon,
  SkipForwardIcon,
} from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import { lookOf, type LookProps } from '../look';
import { useWords } from './context';
import { Cover } from './cover';
import { useKeptFocus } from './keepFocus';
import { VisuallyHidden } from './layout';
import { MediaSeek } from './mediaSeek';
import { MediaVolume } from './mediaVolume';
import { percent } from './percent';
import type { Player } from './player';
import { repeatAfter } from './playQueue';

import s from './playerBar.module.css';

/** The button that plays and pauses. While the track waits for its data it turns, after a moment. */
function PlayButton({ player, large = false }: { player: Player; large?: boolean }) {
  const words = useWords();
  const { state, controls, track } = player;
  return (
    <button
      type="button"
      className={cx(s['play'], large && s['is-large'], state.waiting && s['is-waiting'])}
      aria-label={state.playing ? words.pause : words.play}
      disabled={track === undefined}
      onClick={controls.toggle}
    >
      {state.playing ? <PauseIcon /> : <PlayIcon />}
    </button>
  );
}

/** Shuffle, the track before, play, the track after, repeat. */
export function Transport({ player, large = false }: { player: Player; large?: boolean }) {
  const words = useWords();
  const none = player.track === undefined;
  const size = large ? 'l' : undefined;
  return (
    <span className={cx(s['transport'], large && s['is-large'])}>
      <IconButton
        icon={<ShuffleIcon />}
        label={words.shuffle}
        size={size}
        className={cx(s['extra'], player.shuffle && s['is-on'])}
        aria-pressed={player.shuffle ? 'true' : 'false'}
        onClick={() => player.setShuffle(!player.shuffle)}
      />
      <IconButton
        icon={<SkipBackIcon />}
        label={words.previousTrack}
        size={size}
        className={s['back']}
        disabled={none}
        onClick={player.previous}
      />
      <PlayButton player={player} large={large} />
      <IconButton
        icon={<SkipForwardIcon />}
        label={words.nextTrack}
        size={size}
        disabled={none || !player.hasNext}
        onClick={player.next}
      />
      <IconButton
        icon={player.repeat === 'one' ? <RepeatOneIcon /> : <RepeatIcon />}
        label={words.repeat(player.repeat)}
        size={size}
        className={cx(s['extra'], player.repeat !== 'off' && s['is-on'])}
        onClick={() => player.setRepeat(repeatAfter(player.repeat))}
      />
    </span>
  );
}

/**
 * What a screen reader hears of a player: that a track waits for its data, or cannot be played.
 * The text of an error is also seen, with a button to try again.
 */
export function PlayerStatus({ player, error }: { player: Player; error?: ReactNode }) {
  const words = useWords();
  const keptRef = useKeptFocus();
  const { state, controls } = player;
  const failed = error ?? (state.error === undefined ? undefined : words.cannotPlay);
  return (
    <>
      <VisuallyHidden status>{state.waiting ? words.buffering : ''}</VisuallyHidden>
      {failed === undefined ? null : (
        <span ref={keptRef} className={s['error']} role="status">
          <span>{failed}</span>
          <Button size="s" onClick={controls.retry}>
            {words.retry}
          </Button>
        </span>
      )}
    </>
  );
}

export type PlayerBarProps = LookProps & {
  /** What `usePlayer` gives. */
  player: Player;
  /** The name of the bar for screen readers. Left out, `Player` in the language of the app. */
  label?: string;
  /** With it, the cover and the title are a button: to open `NowPlaying`, or the page of the album. */
  onOpen?: () => void;
  /** At its end, before the volume: a button for the queue, one to like the track. */
  actions?: ReactNode;
  /** Said in place of "This track cannot be played." when the file cannot be read. */
  error?: ReactNode;
  /** Without the volume, as on a phone, which has its own buttons for it. */
  noVolume?: boolean;
};

/**
 * The bar of a music player that stays at the bottom of the app while the pages change. Where it is
 * narrow it shows the track, play and the next track, over a thin line of how far it is.
 */
export function PlayerBar({
  player,
  label,
  onOpen,
  actions,
  error,
  noVolume = false,
  ...look
}: PlayerBarProps) {
  const words = useWords();
  const { track, state, controls } = player;
  const titles = (
    <>
      <Cover src={track?.artwork} className={s['cover']} />
      <span className={s['titles']}>
        <span className={s['title']}>{track?.title}</span>
        <span className={s['artist']}>{track?.artist}</span>
      </span>
    </>
  );
  return (
    <section {...lookOf(s['player-bar'], look)} aria-label={label ?? words.player}>
      <span className={s['line']} aria-hidden="true">
        <span style={{ inlineSize: `${String(percent(state.time, 0, state.duration))}%` }} />
      </span>
      <div className={s['inside']}>
        {onOpen === undefined || track === undefined ? (
          <span className={s['track']}>{titles}</span>
        ) : (
          <button type="button" className={s['track']} title={words.openPlayer} onClick={onOpen}>
            {titles}
            <VisuallyHidden>{words.openPlayer}</VisuallyHidden>
          </button>
        )}
        <span className={s['middle']}>
          <Transport player={player} />
          <MediaSeek
            className={s['seek']}
            time={state.time}
            duration={state.duration}
            buffered={state.buffered}
            onTimeChange={controls.seek}
          />
          <PlayerStatus player={player} error={error} />
        </span>
        <span className={s['end']}>
          {actions}
          {noVolume ? null : (
            <MediaVolume
              className={s['volume']}
              volume={state.volume}
              muted={state.muted}
              onVolumeChange={controls.setVolume}
              onMutedChange={controls.setMuted}
            />
          )}
        </span>
      </div>
    </section>
  );
}
