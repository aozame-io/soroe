/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CheckIcon, EllipsisIcon } from '#icons';
import { useContext, useEffect, useId, useRef, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { Icon, type IconLike } from '../icon';
import { NavCompactContext, useWords } from './context';
import { initials } from './initials';
import { AUTO, holdPopover } from './popup';

import m from '../../src/motion.module.css';
import s from './navigation.module.css';

/** The first thing on a page: past what every page has, to its content. Seen only with the focus. */
export function SkipLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a className={s['skip']} href={`#${to}`}>
      {children}
    </a>
  );
}

type Crumb = { title: ReactNode; href?: string };

export type BreadcrumbsProps = {
  /** The name of this part of the page: `Breadcrumbs`. */
  label: string;
  /** From the top to the page itself, which needs no `href`. */
  items: readonly Crumb[];
  /** With more levels than this, those in the middle fold into a button that lists them. At least 2. */
  max?: number;
  /** The name of that button: `(count) => count + " more levels"`. */
  moreLabel?: (count: number) => string;
};

function CrumbLink({ title, href, isLast }: Crumb & { isLast: boolean }) {
  return href === undefined ? (
    <span aria-current="page">{title}</span>
  ) : (
    <a href={href} aria-current={isLast ? 'page' : undefined}>
      {title}
    </a>
  );
}

/** The levels in the middle, behind a button. The browser opens and closes the list. */
function Folded({ items, label }: { items: readonly Crumb[]; label: string }) {
  const id = useId();
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => (ref.current === null ? undefined : holdPopover(ref.current, 'start')), []);
  const opener: Record<string, string> = { command: 'toggle-popover', commandfor: id };
  return (
    <li className={s['folded']}>
      <IconButton {...opener} icon={<EllipsisIcon />} label={label} />
      <ul {...AUTO} ref={ref} id={id} className={cx(s['levels'], m['pops'])} aria-label={label}>
        {items.map((item) => (
          <li key={item.href}>
            <CrumbLink {...item} isLast={false} />
          </li>
        ))}
      </ul>
    </li>
  );
}

/** Where the page is, and the way back up. */
export function Breadcrumbs({ label, items, max, moreLabel }: BreadcrumbsProps) {
  const words = useWords();
  // The top and the page itself always show
  const shown = Math.max(2, Math.floor(max ?? items.length));
  const from = items.length > shown ? items.length - (shown - 1) : 1;
  const hidden = items.slice(1, from);
  const [top] = items;
  return (
    <nav aria-label={label}>
      <ol className={s['crumbs']}>
        {top === undefined ? null : (
          <li>
            <CrumbLink {...top} isLast={items.length === 1} />
          </li>
        )}
        {hidden.length === 0 ? null : (
          <Folded items={hidden} label={(moreLabel ?? words.levels)(hidden.length)} />
        )}
        {items.slice(from).map((item, i) => (
          <li key={item.href ?? 'page'}>
            <CrumbLink {...item} isLast={from + i === items.length - 1} />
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

function NavItems({ items, compact }: { items: readonly NavItem[]; compact: boolean }) {
  return (
    <ul className={cx(s['nav'], compact && s['is-compact'])}>
      {items.map(({ title, href, icon, current = false, items: below }) => {
        const text = typeof title === 'string' ? title : undefined;
        return (
          <li key={href}>
            <a
              href={href}
              aria-current={current ? 'page' : undefined}
              title={compact ? text : undefined}
            >
              {icon === undefined ? null : <Icon name={icon} />}
              {icon === undefined && compact ? (
                <span className={s['nav-letter']} aria-hidden="true">
                  {initials(text ?? '').slice(0, 1) || '•'}
                </span>
              ) : null}
              {compact ? <span className={s['nav-title']}>{title}</span> : title}
            </a>
            {below === undefined || compact ? null : <NavItems items={below} compact={false} />}
          </li>
        );
      })}
    </ul>
  );
}

export type NavListProps = {
  /** The name of the list, for screen readers: `Pages`. */
  label: string;
  items: readonly NavItem[];
  /**
   * Only the icons, with the titles as their names and tooltips, and without the pages below others.
   * An item without an icon shows its first letter. Inside an `AppLayout` that folds its pages
   * (`navCollapsible="rail"`) this happens by itself.
   */
  compact?: boolean;
};

/** The pages of a site or an app, one below the other. */
export function NavList({ label, items, compact }: NavListProps) {
  const isFolded = useContext(NavCompactContext);
  return (
    <nav aria-label={label}>
      <NavItems items={items} compact={compact ?? isFolded} />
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
