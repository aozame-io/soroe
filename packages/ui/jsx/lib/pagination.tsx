/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronLeftIcon, ChevronRightIcon, type Icon as Drawing } from '#icons';

import { ariaBool } from '../aria';
import { Icon } from '../icon';
import { lookOf, type LookProps } from '../look';
import { useLocale, useWords } from './context';
import { pagesToShow } from './pages';
import { digitsIn } from './typing';

import s from './pagination.module.css';

export type PaginationProps = LookProps & {
  /** The name of this part of the page: `Pages`. */
  label: string;
  /** For the digits of the pages: `ar-EG`. Left out, those of the provider. */
  locale?: string;
  previousLabel?: string;
  nextLabel?: string;
  /** The page that is open, from 1. */
  page: number;
  /** How many there are. */
  count: number;
  /**
   * The address of a page: `(page) => '/orders?page=' + page`, or `/orders?page={page}`, which a server
   * component can give too. Links work before any client JavaScript, and in a new tab.
   */
  href: string | ((page: number) => string);
  /** To change the page without loading: it takes the place of following the link. */
  onChange?: (page: number) => void;
};

/** The ways to the other pages of a long list. */
export function Pagination(props: PaginationProps) {
  const words = useWords();
  const { previousLabel = words.previousPage, nextLabel = words.nextPage } = props;
  const { label, page, count, href, onChange } = props;
  const { size, accent, className, style } = props;
  const digits = digitsIn(useLocale(props.locale));
  const to = (n: number) => ({
    href: typeof href === 'string' ? href.replaceAll('{page}', String(n)) : href(n),
    onClick: (e: ClickEvent) => {
      if (onChange === undefined || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      onChange(n);
    },
  });
  const end = (n: number, name: string, icon: Drawing) =>
    n < 1 || n > count ? (
      <span className={s['page']} aria-disabled={ariaBool(true)} role="link" aria-label={name}>
        <Icon name={icon} />
      </span>
    ) : (
      <a className={s['page']} aria-label={name} {...to(n)}>
        <Icon name={icon} />
      </a>
    );
  return (
    <nav {...lookOf(undefined, { size, accent, className, style })} aria-label={label}>
      <ul className={s['pages']}>
        <li>{end(page - 1, previousLabel, ChevronLeftIcon)}</li>
        {pagesToShow(page, count).map((n, i) => (
          <li key={n ?? `gap-${String(i)}`}>
            {n === null ? (
              <span className={s['gap']}>…</span>
            ) : (
              <a className={s['page']} aria-current={n === page ? 'page' : undefined} {...to(n)}>
                {digits(n, 1)}
              </a>
            )}
          </li>
        ))}
        <li>{end(page + 1, nextLabel, ChevronRightIcon)}</li>
      </ul>
    </nav>
  );
}

/** What is used of a click, which each framework types in its own way. */
type ClickEvent = Pick<MouseEvent, 'ctrlKey' | 'metaKey' | 'preventDefault' | 'shiftKey'>;
