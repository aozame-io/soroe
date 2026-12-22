/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactElement } from '#jsx';

import { cx } from '../src/dom';
import { iconPaths, type IconRef, type IconSize } from '../src/icons';

import s from '../src/icons.module.css';

/** A built-in icon by name, an icon of any other set (`<Star />`), or `{ svg }`: SVG markup for a 16×16 view box. */
export type IconLike = IconRef | ReactElement;

export type IconProps = {
  /** A built-in icon, or one of another set: `name={<Star />}`. It gets the size and the color of ours. */
  name: IconLike;
  /** The sizes are tokens (`--soroe-icon-*`). */
  size?: IconSize;
};

const isOurs = (icon: IconLike): icon is IconRef => typeof icon === 'string' || 'svg' in icon;

/** An icon in the color of the text. Screen readers skip it: the text or the button gives the name. */
export function Icon({ name, size = 'm' }: IconProps) {
  if (!isOurs(name)) {
    return (
      <span className={cx(s['given'], s[`is-${size}`])} aria-hidden="true">
        {name}
      </span>
    );
  }
  return (
    <svg className={cx(s['icon'], s[`is-${size}`])} viewBox="0 0 16 16" aria-hidden="true">
      {/* In a <g>: hono/jsx 5.0.3 throws when an <svg> itself has inner HTML */}
      {/* oxlint-disable-next-line react/no-danger -- 絵は icons.ts か、アドオンの作者が書いた SVG。ストーリーや URL の値は来ない */}
      <g dangerouslySetInnerHTML={{ __html: iconPaths(name) }} />
    </svg>
  );
}
