/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { EllipsisIcon } from '#icons';
import { useEffect, useId, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton, type ButtonTone } from '../button';
import { Icon, type IconLike } from '../icon';
import { swipeToShow } from './swipe';

import s from './swipeActions.module.css';

export type SwipeAction = {
  /** What it does, in a word or two: `Archive`. */
  label: string;
  icon?: IconLike;
  /** `danger` for what takes something away. */
  tone?: ButtonTone;
  onPress: () => void;
};

export type SwipeActionsProps = {
  /** The name of the button that shows the actions, with what they are for: `Actions for Buy milk`. */
  label: string;
  /** One to three, the most used one last: it is at the edge. */
  actions: readonly SwipeAction[];
  /** The row itself. */
  children?: ReactNode;
};

/**
 * A row of a list with actions behind it, as phone apps have them: pushing the row aside with a
 * finger shows them. The button at its end shows them too, for the mouse, the keyboard and screen
 * readers, so nothing here needs a swipe. Escape puts the row back.
 */
export function SwipeActions({ label, actions, children }: SwipeActionsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();
  const contentRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const isOpenRef = useRef(isOpen);
  useEffect(() => {
    isOpenRef.current = isOpen;
    // How far the row moves: as wide as what is behind it
    const width = actionsRef.current?.offsetWidth ?? 0;
    contentRef.current?.parentElement?.style.setProperty('--shown', `${String(width)}px`);
  });
  useEffect(() => {
    const [content, panel] = [contentRef.current, actionsRef.current];
    if (content === null || panel === null) return undefined;
    return swipeToShow({
      content,
      actions: panel,
      isOpen: () => isOpenRef.current,
      setOpen: setIsOpen,
    });
  }, []);
  const close = (): void => {
    setIsOpen(false);
    contentRef.current?.querySelector<HTMLElement>('[aria-expanded]')?.focus();
  };
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Escape from the buttons inside: the row itself takes no key
    <div
      className={cx(s['swipe'], isOpen && s['is-open'])}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !isOpen) return;
        e.stopPropagation();
        close();
      }}
    >
      <div ref={contentRef} className={s['swipe-content']}>
        <div className={s['swipe-body']}>{children}</div>
        <IconButton
          icon={<EllipsisIcon />}
          label={label}
          aria-expanded={isOpen ? 'true' : 'false'}
          aria-controls={id}
          onClick={() => setIsOpen(!isOpen)}
        />
      </div>
      <div ref={actionsRef} id={id} className={s['swipe-actions']}>
        {actions.map(({ label: name, icon, tone = 'neutral', onPress }) => (
          <Button
            key={name}
            tone={tone}
            onClick={() => {
              onPress();
              close();
            }}
          >
            {icon === undefined ? null : <Icon name={icon} />}
            {name}
          </Button>
        ))}
      </div>
    </div>
  );
}
