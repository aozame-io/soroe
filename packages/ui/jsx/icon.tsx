/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../src/dom';
import { iconPaths, type IconRef, type IconSize } from '../src/icons';

import s from '../src/icons.module.css';

export type IconProps = {
  /** A built-in icon, or `{ svg }`: inner SVG markup drawn in a 16×16 view box. */
  name: IconRef;
  /** The sizes are tokens (`--soroe-icon-*`). */
  size?: IconSize;
};

/** An icon in the color of the text. Screen readers skip it: the text or the button gives the name. */
export function Icon({ name, size = 'm' }: IconProps) {
  return (
    <svg className={cx(s['icon'], s[`is-${size}`])} viewBox="0 0 16 16" aria-hidden="true">
      {/* In a <g>: hono/jsx 5.0.3 throws when an <svg> itself has inner HTML */}
      {/* oxlint-disable-next-line react/no-danger -- 絵は icons.ts か、アドオンの作者が書いた SVG。ストーリーや URL の値は来ない */}
      <g dangerouslySetInnerHTML={{ __html: iconPaths(name) }} />
    </svg>
  );
}
