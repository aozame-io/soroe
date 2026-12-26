/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * "Recently opened": what the sidebar shows while the search box is focused and empty. The focus
 * stays in the box: the arrow keys there move over the rows and the Clear button, Enter picks.
 */
import { cx } from '#ui';
import { ComponentIcon, FileTextIcon, TrashIcon } from '#ui/icons';
import { IconButton, Link } from '#ui/jsx';

import { t } from '../../i18n';
import { Icon } from '../icon';
import { RECENT_ACTIVE, type RecentItem } from './recent';

import s from './recent.module.css';

export type RecentListProps = {
  items: readonly RecentItem[];
  /** The row the arrow keys are on; `items.length` is the Clear button, -1 none. */
  active: number;
  onOpen: (id: string) => void;
  onClear: () => void;
};

export function RecentList({ items, active, onOpen, onClear }: RecentListProps) {
  return (
    <section class={s['recent']} aria-labelledby="soroe-recent">
      <div class={s['head']}>
        <h2 id="soroe-recent" class={s['heading']}>
          {t('Recently opened')}
        </h2>
        <IconButton
          id={active === items.length ? RECENT_ACTIVE : undefined}
          className={cx(active === items.length && s['is-active'])}
          icon={<TrashIcon />}
          label={t('Clear recently opened items')}
          tabIndex={-1}
          onClick={onClear}
        />
      </div>
      <ul>
        {items.map(({ id, kind, label, path }, i) => (
          <li key={id}>
            <Link
              id={active === i ? RECENT_ACTIVE : undefined}
              className={cx(s['item'], active === i && s['is-active'])}
              href={`?path=/${kind === 'docs' ? 'docs' : 'story'}/${id}`}
              tabIndex={-1}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                onOpen(id);
              }}
            >
              <Icon name={kind === 'docs' ? FileTextIcon : ComponentIcon} />
              <span class={s['body']}>
                <span>{label}</span>
                {path === '' ? null : <span class={s['path']}>{path}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
