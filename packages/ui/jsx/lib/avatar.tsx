/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useState } from '#jsx';

import { cx } from '../../src/dom';
import { useWords } from './context';
import { initials } from './initials';

import s from './avatar.module.css';

export type AvatarProps = {
  name: string;
  /** The picture. Without one, or when it cannot be loaded, the first letters of the name show. */
  src?: string;
  /** `s` for a row of a table or a line of text, `xl` for the page of a person. */
  size?: 's' | 'm' | 'l' | 'xl';
  /** With corners: a team, a project or a company, where a circle is a person. */
  square?: boolean;
  /** The name is written beside it: screen readers do not have to say it twice. */
  isNamed?: boolean;
};

/** A person or a team, as a picture or as letters. */
export function Avatar({ name, src, size = 'm', square = false, isNamed = false }: AvatarProps) {
  // The picture that failed, not a flag: another `src` gets its own try
  const [failed, setFailed] = useState<string | undefined>(undefined);
  const className = cx(s['avatar'], size !== 'm' && s[`is-${size}`], square && s['is-square']);
  if (src !== undefined && failed !== src) {
    return (
      <img
        className={className}
        src={src}
        alt={isNamed ? '' : name}
        onError={() => setFailed(src)}
      />
    );
  }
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

export type AvatarGroupProps = {
  /** Who they are, for screen readers: `Members`. */
  label: string;
  /** The people, the most important first. */
  people: readonly Pick<AvatarProps, 'name' | 'src'>[];
  /** How many are shown. The rest is a number: `+3`. */
  max?: number;
  size?: AvatarProps['size'];
};

/** Several people in little room, one a bit over the next: who is in a team, who looked at a page. */
export function AvatarGroup({ label, people, max = 4, size = 'm' }: AvatarGroupProps) {
  const words = useWords();
  const shown = people.slice(0, Math.max(max, 1));
  const rest = people.length - shown.length;
  return (
    <span className={s['group']} role="group" aria-label={label}>
      {shown.map((person, i) => (
        // oxlint-disable-next-line react/no-array-index-key -- two people may have the same name
        <Avatar key={i} {...person} size={size} />
      ))}
      {rest > 0 && (
        <span
          className={cx(s['avatar'], s['more'], size !== 'm' && s[`is-${size}`])}
          role="img"
          aria-label={words.more(rest)}
        >
          +{rest}
        </span>
      )}
    </span>
  );
}
