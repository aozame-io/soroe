/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { MenuIcon } from '#icons';
import { useId, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { useWords } from './context';
import { Drawer } from './modals';
import { SkipLink } from './navigation';

import s from './appLayout.module.css';

export type AppLayoutProps = {
  /** The name of the app, at the start of the bar on top. */
  title?: ReactNode;
  /** At the end of the bar: a theme switch, a menu of the account. */
  actions?: ReactNode;
  /** The pages, as a `NavList`: at the side, and on a small screen in a `Drawer` behind a button. */
  nav?: ReactNode;
  /** How wide the content gets: 400px for a sign-in, 720px for a form or a text, 1100px, or all there is. */
  width?: 's' | 'm' | 'l' | 'full';
  /** In the middle of the window, for a page with one small thing on it. */
  center?: boolean;
  /** The page itself. */
  children?: ReactNode;
};

/**
 * The page around an app, with nothing else to style: the background, the text, a bar on top, the
 * pages at the side, and the content as `<main>`. Once, inside `UiProvider`.
 */
export function AppLayout(props: AppLayoutProps) {
  const { title, actions, nav, width = 'l', center = false, children } = props;
  const words = useWords();
  const id = useId();
  const [content, menu] = [`${id}-content`, `${id}-menu`];
  const hasNav = nav !== undefined;
  const hasBar = title !== undefined || actions !== undefined;
  return (
    <div className={cx(s['app-layout'], hasNav && s['has-nav'])}>
      {hasNav || hasBar ? (
        <>
          <SkipLink to={content}>{words.skipToContent}</SkipLink>
          <header className={cx(s['bar'], !hasBar && s['is-menu-only'])}>
            {hasNav ? (
              <span className={s['opener']}>
                <IconButton icon={<MenuIcon />} label={words.menu} opens={menu} size="l" />
              </span>
            ) : null}
            <div className={s['title']}>{title}</div>
            {actions}
          </header>
        </>
      ) : null}
      {hasNav ? <div className={s['side']}>{nav}</div> : null}
      <main
        className={cx(s['content'], width !== 'l' && s[`is-${width}`], center && s['is-center'])}
        id={content}
        tabIndex={-1}
      >
        {children}
      </main>
      {hasNav ? (
        <Drawer id={menu} title={words.menu} side="start">
          {nav}
        </Drawer>
      ) : null}
    </div>
  );
}
