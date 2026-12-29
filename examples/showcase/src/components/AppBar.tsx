import { ButtonLink, Stack } from '@najimu/ui/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { PAGES, type Page } from '../lib/pages';
import { Mark } from './Mark';
import { opens } from './opens';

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
      <Stack row gap="m">
        <Mark />
        <strong className="bar__name">{appName}</strong>
      </Stack>
      <nav aria-label={t('mainMenu')}>
        <Stack row gap="s">
          {PAGES.map((page) => (
            <ButtonLink
              key={page}
              emphasis="quiet"
              className="bar__link"
              aria-current={page === current ? 'page' : undefined}
              {...opens(() => onOpen?.(page))}
            >
              {t(page)}
            </ButtonLink>
          ))}
        </Stack>
      </nav>
      {children}
    </header>
  );
}
