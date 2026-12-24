/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/** The two sides of `AppLayout`: the pages at the start and `aside` at the end, with their buttons. */
import { MenuIcon, PanelRightIcon } from '#icons';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import type { AppLayoutProps } from './appLayout';
import { ASIDE, PAGES, useSide, useSideDrawer, useSideWidth } from './appSides';
import { NavCompactContext, useWords } from './context';
import { Drawer } from './modals';
import { SideHandle } from './sideHandle';

import s from './appLayout.module.css';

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
export function useAside(props: AsideProps) {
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
export function usePages(props: PagesProps) {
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
