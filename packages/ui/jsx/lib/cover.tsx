/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { MusicIcon } from '#icons';
import { useState } from '#jsx';

import { cx } from '../../src/dom';

import s from './cover.module.css';

export type CoverProps = {
  /** The address of the picture. Without one, or when it cannot be read, a note is drawn. */
  src?: string | undefined;
  /** Its side, in any CSS length. Left out, as wide as its place. */
  size?: string;
  /** Round, for an artist. */
  round?: boolean;
  className?: string | undefined;
};

/**
 * The cover of a track, an album or a playlist: a square that keeps its place while the picture is
 * read. It says nothing to screen readers, so write the title beside it.
 */
export function Cover({ src, size, round = false, className }: CoverProps) {
  // The address that could not be read: another picture gets its own try
  const [failed, setFailed] = useState<string | undefined>(undefined);
  const shown = src !== undefined && failed !== src;
  return (
    <span
      className={cx(s['cover'], round && s['is-round'], className)}
      style={size === undefined ? undefined : { width: size }}
      aria-hidden="true"
    >
      {shown ? (
        <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(src)} />
      ) : (
        <MusicIcon />
      )}
    </span>
  );
}
