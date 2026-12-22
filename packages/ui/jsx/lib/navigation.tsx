/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CheckIcon } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Icon, type IconLike } from '../icon';
import { useWords } from './context';

import s from './navigation.module.css';

/** The first thing on a page: past what every page has, to its content. Seen only with the focus. */
export function SkipLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a className={s['skip']} href={`#${to}`}>
      {children}
    </a>
  );
}

export type BreadcrumbsProps = {
  /** The name of this part of the page: `Breadcrumbs`. */
  label: string;
  /** From the top to the page itself, which needs no `href`. */
  items: readonly { title: ReactNode; href?: string }[];
};

/** Where the page is, and the way back up. */
export function Breadcrumbs({ label, items }: BreadcrumbsProps) {
  return (
    <nav aria-label={label}>
      <ol className={s['crumbs']}>
        {items.map(({ title, href }, i) => (
          <li key={href ?? 'page'}>
            {href === undefined ? (
              <span aria-current="page">{title}</span>
            ) : (
              <a href={href} aria-current={i === items.length - 1 ? 'page' : undefined}>
                {title}
              </a>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export type NavItem = {
  title: ReactNode;
  href: string;
  icon?: IconLike;
  /** The page that is shown. */
  current?: boolean;
  /** Pages below it. */
  items?: readonly NavItem[];
};

function NavItems({ items }: { items: readonly NavItem[] }) {
  return (
    <ul className={s['nav']}>
      {items.map(({ title, href, icon, current = false, items: below }) => (
        <li key={href}>
          <a href={href} aria-current={current ? 'page' : undefined}>
            {icon === undefined ? null : <Icon name={icon} />}
            {title}
          </a>
          {below === undefined ? null : <NavItems items={below} />}
        </li>
      ))}
    </ul>
  );
}

/** The pages of a site or an app, one below the other. */
export function NavList({ label, items }: { label: string; items: readonly NavItem[] }) {
  return (
    <nav aria-label={label}>
      <NavItems items={items} />
    </nav>
  );
}

export type StepsProps = {
  label: string;
  items: readonly { id: string; title: ReactNode }[];
  current: string;
  /** Said after the title of a step that is behind: `Done`. */
  doneLabel?: string;
};

/** The steps of something that is done in order, and which one the user is at. */
export function Steps({ label, items, current, doneLabel }: StepsProps) {
  const words = useWords();
  const at = items.findIndex(({ id }) => id === current);
  return (
    <ol className={s['steps']} aria-label={label}>
      {items.map(({ id, title }, i) => (
        <li key={id} aria-current={i === at ? 'step' : undefined}>
          <span className={cx(s['step-number'], i < at && s['is-done'])}>
            {i < at ? <Icon name={CheckIcon} /> : i + 1}
          </span>
          {title}
          {i < at ? <span className={s['step-done']}>{doneLabel ?? words.done}</span> : null}
        </li>
      ))}
    </ol>
  );
}
