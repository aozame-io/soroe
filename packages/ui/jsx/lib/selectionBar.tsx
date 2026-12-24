/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon } from '#icons';
import { useEffect, useRef, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { useWords } from './context';
import { VisuallyHidden } from './layout';

import s from './selectionBar.module.css';

export type SelectionBarProps = {
  /** How many are chosen. With 0 the bar shows `idle`. */
  count: number;
  /** Lets go of all of them. */
  onClear: () => void;
  /** What can be done with them: quiet `Button`s, or a `Menu` for what has no room. */
  children?: ReactNode;
  /** What stands in the same place while nothing is chosen, such as the filters. */
  idle?: ReactNode;
  className?: string | undefined;
};

/**
 * How many rows or files are chosen, and what can be done with them. Put it over a `FileBrowser` or a
 * `DataTable`, always: it keeps its height, so that nothing jumps when the first one is chosen.
 */
export function SelectionBar({ count, onClear, children, idle, className }: SelectionBarProps) {
  const words = useWords();
  const barRef = useRef<HTMLDivElement>(null);
  const hadFocusRef = useRef(false);
  const isOn = count > 0;
  useEffect(() => {
    const bar = barRef.current;
    const onPress = (): void => {
      hadFocusRef.current = true;
    };
    bar?.addEventListener('click', onPress);
    return () => bar?.removeEventListener('click', onPress);
  }, []);
  // The button that was pressed goes away with the bar, and the focus would fall to the page
  useEffect(() => {
    if (isOn || !hadFocusRef.current) return;
    hadFocusRef.current = false;
    if (document.activeElement === document.body) barRef.current?.focus();
  }, [isOn]);
  return (
    <div ref={barRef} className={cx(s['bar'], isOn && s['is-on'], className)} tabIndex={-1}>
      {isOn ? (
        <>
          <IconButton icon={<CloseIcon />} label={words.clearSelection} onClick={onClear} />
          <span className={s['count']} aria-hidden="true">
            {words.selectedCount(count)}
          </span>
          <span className={s['actions']}>{children}</span>
        </>
      ) : (
        idle
      )}
      <VisuallyHidden status>{isOn ? words.selectedCount(count) : ''}</VisuallyHidden>
    </div>
  );
}
