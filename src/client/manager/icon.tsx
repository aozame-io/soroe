/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { cx, type IconSize } from '#ui';
import type { Icon as Drawing } from '#ui/icons';
import s from '#ui/styles/icons';

/** An icon in the size of the text beside it. The sizes are tokens (`--soroe-icon-*`). */
export function Icon({ name: Given, size = 'm' }: { name: Drawing; size?: IconSize }) {
  return <Given className={cx(s.icon, s[`is-${size}`])} />;
}
