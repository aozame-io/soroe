/** The parts at the sides of an `AppLayout`: open or closed, how wide, and where the focus goes. */
import { useEffect, useRef, useState } from '#jsx';

import {
  holdSideWidth,
  widthWithin,
  type Side,
  type SideSize,
  type WidthLimits,
} from './sideWidth';

/** Up to this width the sides are in a `Drawer`. The same number as in appLayout.module.css. */
const NARROW = '(width <= 760px)';
const isNarrow = (): boolean => typeof matchMedia === 'function' && matchMedia(NARROW).matches;

const dialogOf = (id: string): HTMLDialogElement | undefined => {
  const el = document.querySelector(`#${CSS.escape(id)}`);
  return el instanceof HTMLDialogElement ? el : undefined;
};

/**
 * A side that a button opens and closes. Kept here where the app does not keep it. When it closes
 * with the focus in it, the focus goes to its button and not to nowhere.
 */
export function useSide<T extends HTMLElement>(
  given: boolean | undefined,
  initial: boolean,
  tell?: (isOpen: boolean) => void,
  /** Closed, it is still there to be used, as a narrow row of icons: the focus stays in it. */
  staysUsable = false,
) {
  const [isOwnOpen, setIsOwnOpen] = useState(initial);
  const isOpen = given ?? isOwnOpen;
  const partRef = useRef<T>(null);
  const buttonRef = useRef<HTMLSpanElement>(null);
  const isInsideRef = useRef(false);
  useEffect(() => {
    const onFocus = (e: FocusEvent): void => {
      isInsideRef.current =
        e.target instanceof Node && partRef.current?.contains(e.target) === true;
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  }, []);
  useEffect(() => {
    if (isOpen || staysUsable || !isInsideRef.current) return;
    isInsideRef.current = false;
    buttonRef.current?.querySelector('button')?.focus();
  }, [isOpen, staysUsable]);
  const setOpen = (next: boolean): void => {
    setIsOwnOpen(next);
    tell?.(next);
  };
  return { isOpen, setOpen, partRef, buttonRef };
}

/** A `Drawer` that holds a side in a narrow window is closed when the window gets wide. */
export function useDrawerClosedWhenWide(id: string | undefined): void {
  useEffect(() => {
    if (id === undefined || typeof matchMedia !== 'function') return undefined;
    const query = matchMedia(NARROW);
    const onChange = (): void => {
      if (!query.matches) dialogOf(id)?.close();
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [id]);
}

/**
 * In a narrow window the side is a `Drawer`, and open and closed mean the drawer: the app opens it
 * the same way in both. Only not when the page comes up: nothing lies over a page that was just
 * loaded.
 */
export function useSideDrawer(id: string, isOpen: boolean, setOpen: (isOpen: boolean) => void) {
  const wasOpenRef = useRef(isOpen);
  const setRef = useRef(setOpen);
  useEffect(() => {
    setRef.current = setOpen;
  });
  useEffect(() => {
    if (wasOpenRef.current === isOpen) return;
    wasOpenRef.current = isOpen;
    const dialog = dialogOf(id);
    if (dialog === undefined || !isNarrow()) return;
    if (isOpen && !dialog.open) dialog.showModal();
    else if (!isOpen && dialog.open) dialog.close();
  }, [id, isOpen]);
  useEffect(() => {
    const dialog = dialogOf(id);
    if (dialog === undefined) return undefined;
    const onClose = (): void => {
      if (isNarrow()) setRef.current(false);
    };
    dialog.addEventListener('close', onClose);
    return () => dialog.removeEventListener('close', onClose);
  }, [id]);
  useDrawerClosedWhenWide(id);
}

export type SideShape = { side: Side; limits: WidthLimits; width: number };
/** The part beside the content, and the pages: where they are, and how wide they are and may get. */
export const ASIDE: SideShape = { side: 'end', limits: { min: 240, max: 640 }, width: 320 };
export const PAGES: SideShape = { side: 'start', limits: { min: 180, max: 480 }, width: 220 };

/** The width of a side, kept here where the app does not keep it, and the handle that changes it. */
export function useSideWidth(
  shape: SideShape,
  given: number | undefined,
  initial: number | undefined,
  tell: ((width: number) => void) | undefined,
  isResizable: boolean,
) {
  const [ownWidth, setOwnWidth] = useState(initial ?? shape.width);
  const width = widthWithin(given ?? ownWidth, shape.limits);
  const handleRef = useRef<HTMLDivElement>(null);
  // The listeners stay; they read what is drawn last
  const sizeRef = useRef<SideSize & { tell: (width: number) => void }>(undefined);
  useEffect(() => {
    sizeRef.current = {
      ...shape.limits,
      side: shape.side,
      width,
      tell: (next) => {
        setOwnWidth(next);
        tell?.(next);
      },
    };
  });
  useEffect(() => {
    const read = (): SideSize =>
      sizeRef.current ?? { ...shape.limits, side: shape.side, width: shape.width };
    return handleRef.current === null
      ? undefined
      : holdSideWidth(handleRef.current, read, (next) => sizeRef.current?.tell(next));
  }, [isResizable, shape]);
  return { width, handleRef };
}
