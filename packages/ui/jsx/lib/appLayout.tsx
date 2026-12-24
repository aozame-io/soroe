/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronLeftIcon } from '#icons';
import { useId, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { ButtonLink } from '../button';
import { useAside, usePages } from './appLayoutSides';
import { useDrawerClosedWhenWide } from './appSides';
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
  /**
   * The button of the menu is in a wide window too, and hides the pages and shows them again. With
   * `rail` they are not hidden but become a narrow row of icons: give every item of the `NavList` an
   * `icon`.
   */
  navCollapsible?: boolean | 'rail';
  /** The edge of the pages can be dragged, and moved with the arrow keys: from 180px to 480px. */
  navResizable?: boolean;
  /** How wide the pages are, in px, where the app keeps that: with `onNavWidthChange`. */
  navWidth?: number;
  /** How wide they are at first: 220px. */
  defaultNavWidth?: number;
  onNavWidthChange?: (width: number) => void;
  /**
   * Beside the content, at the end: the details of what is chosen, settings, the headings of the
   * page, a chat. A button in the bar closes and opens it. On a small screen it is in a `Drawer`.
   */
  aside?: ReactNode;
  /** What `aside` is, for its button, for screen readers and for the drawer: `Details`. */
  asideLabel?: string;
  /** Whether `aside` is open, where the app keeps that: with `onAsideOpenChange`. */
  asideOpen?: boolean;
  /** Whether it is open at first, where the app does not keep that. Open unless this is `false`. */
  defaultAsideOpen?: boolean;
  onAsideOpenChange?: (open: boolean) => void;
  /** The edge of `aside` can be dragged, and moved with the arrow keys: from 240px to 640px. */
  asideResizable?: boolean;
  /** How wide `aside` is, in px, where the app keeps that: with `onAsideWidthChange`. */
  asideWidth?: number;
  /** How wide it is at first: 320px. */
  defaultAsideWidth?: number;
  onAsideWidthChange?: (width: number) => void;
  /**
   * The few main pages, as a `BottomNav`: a bar at the bottom of a narrow window, as phone apps have
   * it. A wide window does not show it, so the same pages belong in `nav` too.
   */
  tabs?: ReactNode;
  /** A link at the start of the bar that goes one level up: `{ href: '/orders', label: 'Orders' }`. */
  back?: { href: string; label: string };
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
  const { title, actions, nav, navCollapsible = false, width = 'l', center = false } = props;
  const { tabs, back } = props;
  const words = useWords();
  const id = useId();
  const [content, menu] = [`${id}-content`, `${id}-menu`];
  const hasNav = nav !== undefined;
  const hasAside = props.aside !== undefined;
  const pages = usePages({ ...props, id: `${id}-pages`, menu });
  const end = useAside({ ...props, id: `${id}-aside`, label: props.asideLabel ?? words.sidePanel });
  useDrawerClosedWhenWide(hasNav ? menu : undefined);
  const isMenuOnly =
    title === undefined &&
    actions === undefined &&
    back === undefined &&
    !hasAside &&
    navCollapsible === false;
  return (
    <div
      className={cx(
        s['app-layout'],
        hasNav && pages.isShown && s['has-nav'],
        hasAside && s['has-aside'],
      )}
    >
      {hasNav || hasAside || !isMenuOnly ? (
        <>
          <SkipLink to={content}>{words.skipToContent}</SkipLink>
          <header className={cx(s['bar'], isMenuOnly && s['is-menu-only'])}>
            {hasNav ? pages.buttons : null}
            {back === undefined ? null : (
              <ButtonLink
                className={s['back']}
                href={back.href}
                aria-label={back.label}
                title={back.label}
                quiet
              >
                <ChevronLeftIcon />
              </ButtonLink>
            )}
            <div className={s['title']}>{title}</div>
            {actions}
            {hasAside ? end.buttons : null}
          </header>
        </>
      ) : null}
      {hasNav ? pages.part : null}
      <main
        className={cx(s['content'], width !== 'l' && s[`is-${width}`], center && s['is-center'])}
        id={content}
        tabIndex={-1}
      >
        {props.children}
      </main>
      {hasAside ? end.part : null}
      {tabs === undefined ? null : <div className={s['tabs']}>{tabs}</div>}
      {hasNav ? (
        <Drawer id={menu} title={words.menu} side="start">
          {nav}
        </Drawer>
      ) : null}
    </div>
  );
}
