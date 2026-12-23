/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { MenuIcon, PanelRightIcon } from '#icons';
import { useId, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import {
  ASIDE_LIMITS,
  useAsideWidth,
  useDrawerClosedWhenWide,
  useSide,
  useSideDrawer,
} from './appSides';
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
  /** The button of the menu is in a wide window too, and hides the pages and shows them again. */
  navCollapsible?: boolean;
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
  /** How wide the content gets: 400px for a sign-in, 720px for a form or a text, 1100px, or all there is. */
  width?: 's' | 'm' | 'l' | 'full';
  /** In the middle of the window, for a page with one small thing on it. */
  center?: boolean;
  /** The page itself. */
  children?: ReactNode;
};

type AsideProps = Pick<
  AppLayoutProps,
  | 'aside'
  | 'asideOpen'
  | 'defaultAsideOpen'
  | 'onAsideOpenChange'
  | 'asideResizable'
  | 'asideWidth'
  | 'defaultAsideWidth'
  | 'onAsideWidthChange'
> & { id: string; label: string };

/** The side at the end with its two buttons, one for a wide window and one for a narrow one. */
function useAside(props: AsideProps) {
  const { id, label, aside, asideResizable = false } = props;
  const words = useWords();
  const drawer = `${id}-drawer`;
  const { isOpen, setOpen, partRef, buttonRef } = useSide<HTMLElement>(
    props.asideOpen,
    props.defaultAsideOpen ?? true,
    props.onAsideOpenChange,
  );
  const { width, handleRef } = useAsideWidth(
    props.asideWidth,
    props.defaultAsideWidth,
    props.onAsideWidthChange,
    asideResizable,
  );
  useSideDrawer(drawer, isOpen, setOpen);
  const buttons = (
    <>
      <span ref={buttonRef} className={cx(s['wide-only'], s['aside-button'])}>
        <IconButton
          icon={<PanelRightIcon />}
          label={label}
          size="l"
          aria-expanded={isOpen ? 'true' : 'false'}
          aria-controls={id}
          onClick={() => setOpen(!isOpen)}
        />
      </span>
      <span className={cx(s['narrow-only'], s['aside-button'])}>
        <IconButton icon={<PanelRightIcon />} label={label} opens={drawer} size="l" />
      </span>
    </>
  );
  const part = (
    <>
      <aside
        ref={partRef}
        id={id}
        className={cx(s['aside'], !isOpen && s['is-closed'])}
        aria-label={label}
        style={{ width: `${String(width)}px` }}
      >
        {asideResizable ? (
          <div
            ref={handleRef}
            className={s['aside-handle']}
            role="separator"
            tabIndex={0}
            aria-label={words.resize(label)}
            aria-controls={id}
            aria-orientation="vertical"
            aria-valuenow={width}
            aria-valuemin={ASIDE_LIMITS.min}
            aria-valuemax={ASIDE_LIMITS.max}
          />
        ) : null}
        <div className={s['aside-body']}>{aside}</div>
      </aside>
      <Drawer id={drawer} title={label} side="end">
        {aside}
      </Drawer>
    </>
  );
  return { buttons, part };
}

/**
 * The page around an app, with nothing else to style: the background, the text, a bar on top, the
 * pages at the side, and the content as `<main>`. Once, inside `UiProvider`.
 */
export function AppLayout(props: AppLayoutProps) {
  const { title, actions, nav, navCollapsible = false, width = 'l', center = false } = props;
  const words = useWords();
  const id = useId();
  const [content, menu, pagesId] = [`${id}-content`, `${id}-menu`, `${id}-pages`];
  const hasNav = nav !== undefined;
  const hasAside = props.aside !== undefined;
  const pages = useSide<HTMLDivElement>(undefined, true);
  const [pagesRef, pagesButtonRef] = [pages.partRef, pages.buttonRef];
  const end = useAside({ ...props, id: `${id}-aside`, label: props.asideLabel ?? words.sidePanel });
  useDrawerClosedWhenWide(hasNav ? menu : undefined);
  const isMenuOnly = title === undefined && actions === undefined && !hasAside && !navCollapsible;
  const isPagesOpen = pages.isOpen || !navCollapsible;
  return (
    <div
      className={cx(
        s['app-layout'],
        hasNav && isPagesOpen && s['has-nav'],
        hasAside && s['has-aside'],
      )}
    >
      {hasNav || hasAside || !isMenuOnly ? (
        <>
          <SkipLink to={content}>{words.skipToContent}</SkipLink>
          <header className={cx(s['bar'], isMenuOnly && s['is-menu-only'])}>
            {hasNav ? (
              <span className={s['opener']}>
                <IconButton icon={<MenuIcon />} label={words.menu} opens={menu} size="l" />
              </span>
            ) : null}
            {hasNav && navCollapsible ? (
              <span ref={pagesButtonRef} className={s['wide-only']}>
                <IconButton
                  icon={<MenuIcon />}
                  label={words.menu}
                  size="l"
                  aria-expanded={isPagesOpen ? 'true' : 'false'}
                  aria-controls={pagesId}
                  onClick={() => pages.setOpen(!isPagesOpen)}
                />
              </span>
            ) : null}
            <div className={s['title']}>{title}</div>
            {actions}
            {hasAside ? end.buttons : null}
          </header>
        </>
      ) : null}
      {hasNav ? (
        <div ref={pagesRef} id={pagesId} className={cx(s['side'], !isPagesOpen && s['is-closed'])}>
          {nav}
        </div>
      ) : null}
      <main
        className={cx(s['content'], width !== 'l' && s[`is-${width}`], center && s['is-center'])}
        id={content}
        tabIndex={-1}
      >
        {props.children}
      </main>
      {hasAside ? end.part : null}
      {hasNav ? (
        <Drawer id={menu} title={words.menu} side="start">
          {nav}
        </Drawer>
      ) : null}
    </div>
  );
}
