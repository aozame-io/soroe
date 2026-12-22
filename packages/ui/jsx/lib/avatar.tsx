/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';
import { initials } from './initials';

import s from './avatar.module.css';

export type AvatarProps = {
  name: string;
  /** The picture. Without one, the first letters of the name show. */
  src?: string;
  size?: 'm' | 'l';
  /** The name is written beside it: screen readers do not have to say it twice. */
  isNamed?: boolean;
};

/** A person or a team, as a picture or as letters. */
export function Avatar({ name, src, size = 'm', isNamed = false }: AvatarProps) {
  const className = cx(s['avatar'], size === 'l' && s['is-l']);
  if (src !== undefined) return <img className={className} src={src} alt={isNamed ? '' : name} />;
  return isNamed ? (
    <span className={className} aria-hidden="true">
      {initials(name)}
    </span>
  ) : (
    <span className={className} role="img" aria-label={name}>
      {initials(name)}
    </span>
  );
}
