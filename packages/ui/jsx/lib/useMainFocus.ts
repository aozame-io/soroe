/** Keeps the focus on the main button of a part whose buttons take each other's place. */
import { useEffect, useRef } from '#jsx';

export type MainFocus = {
  rootRef: { current: HTMLDivElement | null };
  /** Before the main button gives way to another: the focus goes along, if it was in here. */
  hold: () => void;
};

/** The focus follows the main button (`data-main`) that was pressed to the one that takes its place. */
export function useMainFocus(): MainFocus {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fromRef = useRef<Element | null | undefined>(undefined);
  const mainOf = (): HTMLElement | null =>
    rootRef.current?.querySelector<HTMLElement>('[data-main]') ?? null;
  useEffect(() => {
    const main = mainOf();
    if (fromRef.current === undefined || main === null || main === fromRef.current) return;
    if (main.getAttribute('aria-busy') === 'true') return;
    fromRef.current = undefined;
    main.focus();
  });
  return {
    rootRef,
    hold: () => {
      if (rootRef.current?.contains(document.activeElement) === true) fromRef.current = mainOf();
    },
  };
}
