/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { useWords } from './context';
import { useMiniWindowStore, useSnapshot } from './miniWindow';

import s from './miniWindow.module.css';

export type MiniWindowSlotProps = {
  /** The `name` of the content whose place this is. */
  name: string;
  /** The shape of the place, as `16 / 9`. */
  ratio?: string | undefined;
  /** What is here while that content is not shown: a button that starts it. */
  children?: ReactNode;
  className?: string | undefined;
};

/**
 * The place on the page of what `useMiniWindow` shows. While half of it is on the screen the content sits
 * here. Scrolled away, or on another page, the content goes on in the corner.
 */
export function MiniWindowSlot({
  name,
  ratio = '16 / 9',
  children,
  className,
}: MiniWindowSlotProps) {
  const words = useWords();
  const store = useMiniWindowStore();
  const { shown, docked } = useSnapshot(store);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current !== null) store.place(name, ref.current);
    return () => store.place(name, undefined);
  }, [name, store]);
  const here = shown?.name === name;
  return (
    <div
      ref={ref}
      className={cx(s['slot'], here && s['is-anchor'], className)}
      style={{ aspectRatio: ratio }}
    >
      {here ? (
        <button
          type="button"
          className={cx(s['jump'], docked && s['is-shown'])}
          onClick={() => store.box?.focus()}
        >
          {docked ? words.inSmallWindow(shown.title) : words.goTo(shown.title)}
        </button>
      ) : (
        children
      )}
    </div>
  );
}
