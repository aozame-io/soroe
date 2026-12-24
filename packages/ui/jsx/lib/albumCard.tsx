/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { PauseIcon, PlayIcon } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { lookOf, type LookProps } from '../look';
import { useWords } from './context';
import { Cover } from './cover';

import s from './albumCard.module.css';

export type AlbumCardProps = LookProps & {
  /** The name of the album, the playlist or the artist. */
  title: string;
  /** Under the title: the artist, the year, how many tracks. */
  subtitle?: ReactNode;
  /** The address of the cover. */
  artwork?: string | undefined;
  /** Where the title leads: the page of the album. */
  href?: string;
  /** Called when the title is pressed, where there is no `href`. */
  onOpen?: () => void;
  /** With it, a button on the cover plays the album, or pauses it while `playing`. */
  onPlay?: () => void;
  /** Whether this album is the one playing: the button stays and shows the sign for pausing. */
  playing?: boolean;
  /** A round cover, for an artist. */
  round?: boolean;
};

/**
 * A card of an album, a playlist or an artist, for a grid or a row of them. The button to play is
 * on the cover: seen when the card is pointed at or has the focus, and always where there is no
 * pointer to point with.
 */
export function AlbumCard({
  title,
  subtitle,
  artwork,
  href,
  onOpen,
  onPlay,
  playing = false,
  round = false,
  ...look
}: AlbumCardProps) {
  const words = useWords();
  const name =
    href === undefined ? (
      onOpen === undefined ? (
        <span className={s['title']}>{title}</span>
      ) : (
        <button type="button" className={s['title']} onClick={onOpen}>
          {title}
        </button>
      )
    ) : (
      <a className={s['title']} href={href}>
        {title}
      </a>
    );
  return (
    <div {...lookOf(cx(s['album-card'], playing && s['is-playing']), look)}>
      <div className={s['art']}>
        <Cover src={artwork} round={round} />
        {onPlay === undefined ? null : (
          <button
            type="button"
            className={s['play']}
            aria-label={playing ? words.pauseItem(title) : words.playItem(title)}
            onClick={onPlay}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
        )}
      </div>
      {name}
      {subtitle === undefined ? null : <span className={s['subtitle']}>{subtitle}</span>}
    </div>
  );
}
