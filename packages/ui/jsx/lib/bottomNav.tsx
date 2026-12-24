/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { Icon, type IconLike } from '../icon';

import s from './bottomNav.module.css';

export type BottomNavItem = {
  /** One or two words: it is always shown below the icon. */
  title: ReactNode;
  href: string;
  icon: IconLike;
  /** The page that is shown. */
  current?: boolean;
};

export type BottomNavProps = {
  /** The name of this part of the page: `Main pages`. */
  label: string;
  /** Two to five places: more do not fit a phone. */
  items: readonly BottomNavItem[];
};

/**
 * The main pages of an app as a bar at the bottom of a phone, where the thumb is. `AppLayout` takes it
 * as `tabs` and shows it in a narrow window only. They are links, so every one works with the keyboard.
 */
export function BottomNav({ label, items }: BottomNavProps) {
  return (
    <nav className={s['bottom-nav']} aria-label={label}>
      <ul>
        {items.map(({ title, href, icon, current = false }) => (
          <li key={href}>
            <a href={href} aria-current={current ? 'page' : undefined}>
              <Icon name={icon} />
              <span>{title}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
