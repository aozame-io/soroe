import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { PAGES, type Page } from '../lib/pages';
import { OpenLink } from './OpenLink';

export type AppBarProps = {
  appName: string;
  /** The page you are on. Left out on pages that are not in the menu */
  current?: Page;
  onOpen?: ((page: Page) => void) | undefined;
  /** Stands at the end of the bar */
  children?: ReactNode;
};

/** The top of every page: the app's name and the menu. */
export function AppBar({ appName, current, onOpen, children }: AppBarProps) {
  const { t } = useTranslation();
  return (
    <header className="bar">
      <strong>{appName}</strong>
      <nav aria-label={t('mainMenu')}>
        {PAGES.map((page) => (
          <OpenLink
            key={page}
            className="bar__link"
            current={page === current}
            onOpen={() => onOpen?.(page)}
          >
            {t(page)}
          </OpenLink>
        ))}
      </nav>
      {children}
    </header>
  );
}
