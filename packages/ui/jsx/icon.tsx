/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { markupOf, type NamedIcon } from '#icon-names';
import type { Icon as Drawing } from '#icons';
import type { ReactElement } from '#jsx';

import { cx } from '../src/dom';
import type { IconSize } from '../src/icons';

import s from '../src/icons.module.css';

/** An icon of `@soroe/icons` or of any other set: `<SearchIcon />`. */
export type IconLike = ReactElement | NamedIcon;

export type IconProps = {
  /** One that somebody gave, or a component of `@soroe/icons` itself: `name={CheckIcon}`. */
  name: IconLike | Drawing;
  /** The sizes are tokens (`--soroe-icon-*`). */
  size?: IconSize;
};

/**
 * An icon as large as our icons are, in the color of the text. For our own components: an app puts
 * `<SearchIcon />` where it wants one.
 */
export function Icon({ name, size = 'm' }: IconProps) {
  if (typeof name === 'function') {
    const Given = name;
    return <Given className={cx(s['icon'], s[`is-${size}`])} />;
  }
  const markup = markupOf(name);
  if (markup === undefined) {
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
      <g dangerouslySetInnerHTML={{ __html: markup }} />
    </svg>
  );
}
