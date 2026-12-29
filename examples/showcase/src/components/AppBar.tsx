import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { PAGES, type Page } from '../lib/pages';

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
          <a
            key={page}
            className="bar__link"
            href="#root"
            aria-current={page === current ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              onOpen?.(page);
            }}
          >
            {t(page)}
          </a>
        ))}
      </nav>
      {children}
    </header>
  );
}
