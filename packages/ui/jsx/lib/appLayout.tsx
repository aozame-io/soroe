/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { MenuIcon, PanelRightIcon } from '#icons';
import { useId, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import {
  ASIDE,
  PAGES,
  useDrawerClosedWhenWide,
  useSide,
  useSideDrawer,
  useSideWidth,
  type SideShape,
} from './appSides';
import { NavCompactContext, useWords } from './context';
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
  /** How wide the content gets: 400px for a sign-in, 720px for a form or a text, 1100px, or all there is. */
  width?: 's' | 'm' | 'l' | 'full';
  /** In the middle of the window, for a page with one small thing on it. */
  center?: boolean;
  /** The page itself. */
  children?: ReactNode;
};

type HandleProps = {
  handleRef: { current: HTMLDivElement | null };
  shape: SideShape;
  /** The id of the side it resizes, and what that side is called. */
  controls: string;
  label: string;
  width: number;
};

/** The edge of a side, to drag and to move with the keys. */
function SideHandle({ handleRef, shape, controls, label, width }: HandleProps) {
  const words = useWords();
  return (
    <div
      ref={handleRef}
      className={cx(s['handle'], shape.side === 'start' && s['is-start'])}
      role="separator"
      tabIndex={0}
      aria-label={words.resize(label)}
      aria-controls={controls}
      aria-orientation="vertical"
      aria-valuenow={width}
      aria-valuemin={shape.limits.min}
      aria-valuemax={shape.limits.max}
    />
  );
}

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
  const drawer = `${id}-drawer`;
  const { isOpen, setOpen, partRef, buttonRef } = useSide<HTMLElement>(
    props.asideOpen,
    props.defaultAsideOpen ?? true,
    props.onAsideOpenChange,
  );
  const { width, handleRef } = useSideWidth(
    ASIDE,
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
          <SideHandle
            handleRef={handleRef}
            shape={ASIDE}
            controls={id}
            label={label}
            width={width}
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

type PagesProps = Pick<
  AppLayoutProps,
  'nav' | 'navCollapsible' | 'navResizable' | 'navWidth' | 'defaultNavWidth' | 'onNavWidthChange'
> & { id: string; menu: string };

/** The pages at the start: their button in a wide window, and they themselves, whole or as icons. */
function usePages(props: PagesProps) {
  const { id, menu, nav, navCollapsible = false, navResizable = false } = props;
  const words = useWords();
  const isRailKind = navCollapsible === 'rail';
  const { isOpen, setOpen, partRef, buttonRef } = useSide<HTMLDivElement>(
    undefined,
    true,
    undefined,
    isRailKind,
  );
  const isWhole = isOpen || navCollapsible === false;
  const isRail = !isWhole && isRailKind;
  // Folded, the handle is gone, and the one that comes back has to be listened to again
  const hasHandle = navResizable && isWhole;
  const { width, handleRef } = useSideWidth(
    PAGES,
    props.navWidth,
    props.defaultNavWidth,
    props.onNavWidthChange,
    hasHandle,
  );
  const buttons = (
    <>
      <span className={s['opener']}>
        <IconButton icon={<MenuIcon />} label={words.menu} opens={menu} size="l" />
      </span>
      {navCollapsible === false ? null : (
        <span ref={buttonRef} className={s['wide-only']}>
          <IconButton
            icon={<MenuIcon />}
            label={words.menu}
            size="l"
            aria-expanded={isWhole ? 'true' : 'false'}
            aria-controls={id}
            onClick={() => setOpen(!isWhole)}
          />
        </span>
      )}
    </>
  );
  const part = (
    <div
      ref={partRef}
      id={id}
      className={cx(s['side'], isRail && s['is-rail'], !isWhole && !isRail && s['is-closed'])}
      style={hasHandle ? { width: `${String(width)}px` } : undefined}
    >
      <NavCompactContext.Provider value={isRail}>{nav}</NavCompactContext.Provider>
      {hasHandle ? (
        <SideHandle
          handleRef={handleRef}
          shape={PAGES}
          controls={id}
          label={words.menu}
          width={width}
        />
      ) : null}
    </div>
  );
  return { buttons, part, isShown: isWhole || isRail };
}

/**
 * The page around an app, with nothing else to style: the background, the text, a bar on top, the
 * pages at the side, and the content as `<main>`. Once, inside `UiProvider`.
 */
export function AppLayout(props: AppLayoutProps) {
  const { title, actions, nav, navCollapsible = false, width = 'l', center = false } = props;
  const words = useWords();
  const id = useId();
  const [content, menu] = [`${id}-content`, `${id}-menu`];
  const hasNav = nav !== undefined;
  const hasAside = props.aside !== undefined;
  const pages = usePages({ ...props, id: `${id}-pages`, menu });
  const end = useAside({ ...props, id: `${id}-aside`, label: props.asideLabel ?? words.sidePanel });
  useDrawerClosedWhenWide(hasNav ? menu : undefined);
  const isMenuOnly =
    title === undefined && actions === undefined && !hasAside && navCollapsible === false;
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
      {hasNav ? (
        <Drawer id={menu} title={words.menu} side="start">
          {nav}
        </Drawer>
      ) : null}
    </div>
  );
}
