/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon } from '#icons';
import type { ReactNode } from '#jsx';

import type { Tone } from '../../src/badge';
import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { useWords } from './context';

import s from './tags.module.css';

export type TagsProps<Id extends string = string> = {
  /** What they are, for screen readers. */
  label: string;
  /** `tone` colors one of them, as a `Badge`: a label that says a state. */
  items: readonly { id: Id; title: string; tone?: Tone }[];
  /** Makes each of them removable. */
  onRemove?: (id: Id) => void;
  /** The name of the button that removes one: `(title) => "Remove " + title`. */
  removeLabel?: (title: string) => string;
};

/** On to the next button before its own goes, so that the focus does not fall out of the list. */
function focusNext(button: unknown): void {
  const item = button instanceof Element ? button.closest('li') : null;
  const next = item?.nextElementSibling ?? item?.previousElementSibling;
  const target = next?.querySelector('button') ?? item?.parentElement;
  target?.focus();
}

/** Short words that belong to something: labels, or the filters that are on. A single one is a `Badge`. */
export function Tags<Id extends string>({
  label,
  items,
  onRemove,
  removeLabel,
}: TagsProps<Id>): ReactNode {
  const words = useWords();
  return (
    <ul className={s['tags']} aria-label={label} tabIndex={-1}>
      {items.map(({ id, title, tone = 'neutral' }) => (
        <li key={id} className={cx(s['tag'], tone !== 'neutral' && s[`is-${tone}`])}>
          <span className={s['title']}>{title}</span>
          {onRemove === undefined ? null : (
            <IconButton
              icon={<CloseIcon />}
              label={(removeLabel ?? words.remove)(title)}
              onClick={(e: { currentTarget: unknown }) => {
                focusNext(e.currentTarget);
                onRemove(id);
              }}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
