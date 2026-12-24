/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon, ExpandIcon, MoveIcon, ShrinkIcon, UndoIcon } from '#icons';
import { useEffect, useMemo, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { useWords } from './context';
import {
  cornerAt,
  createMiniWindowStore,
  MiniWindowContext,
  nextCorner,
  useSnapshot,
  type MiniWindowCorner,
  type MiniWindowStore,
} from './miniWindow';
import { anchors, dragBox, useOnScreen, useOver } from './miniWindowPlace';

import s from './miniWindow.module.css';

export type MiniWindowHostProps = {
  /** The corner the small window starts in. The person can move it. */
  corner?: MiniWindowCorner | undefined;
  children?: ReactNode;
};

function Window({ store, first }: { store: MiniWindowStore; first: MiniWindowCorner }) {
  const words = useWords();
  const { shown, placed } = useSnapshot(store);
  const [box, setBox] = useState<HTMLElement | null>(null);
  const [corner, setCorner] = useState(first);
  const [large, setLarge] = useState(false);
  // The same function always: a new one would be called again with nothing, then with the box
  const keep = useMemo(
    () =>
      (el: HTMLElement | null): void => {
        Object.assign(store, { box: el });
        setBox(el);
      },
    [store],
  );

  const slot = shown !== undefined && placed?.name === shown.name ? placed.slot : undefined;
  const over = useOnScreen(slot);
  const docked = shown !== undefined && !over;
  useOver(box, slot, over);
  useEffect(() => store.setDocked(docked), [store, docked]);

  if (shown === undefined) return null;
  const back = (): void => {
    if (slot === undefined) shown.onReturn?.();
    else slot.scrollIntoView({ block: 'center' });
    box?.focus();
  };
  return (
    <section
      ref={keep}
      tabIndex={-1}
      aria-label={shown.title}
      className={cx(
        s['window'],
        docked ? s['is-docked'] : s['is-over'],
        docked && s[`is-${corner}`],
        docked && large && s['is-large'],
        !docked && anchors() && s['is-anchored'],
      )}
    >
      <div
        className={s['bar']}
        hidden={!docked}
        onPointerDown={(event) => {
          if (box === null || !(event.target instanceof Element)) return;
          if (event.target.closest('button') !== null) return;
          const start = {
            pointerId: event.pointerId,
            clientX: event.clientX,
            clientY: event.clientY,
          };
          dragBox(box, start, (middle) =>
            setCorner(
              cornerAt(
                middle,
                { width: window.innerWidth, height: window.innerHeight },
                getComputedStyle(box).direction === 'rtl',
              ),
            ),
          );
        }}
      >
        <span className={s['title']}>{shown.title}</span>
        {slot === undefined && shown.onReturn === undefined ? null : (
          <IconButton icon={<UndoIcon />} label={words.backToPlace} onClick={back} />
        )}
        <IconButton
          icon={<MoveIcon />}
          label={words.moveCorner}
          onClick={() => setCorner(nextCorner)}
        />
        <IconButton
          icon={large ? <ShrinkIcon /> : <ExpandIcon />}
          label={large ? words.smaller : words.larger}
          onClick={() => setLarge((was) => !was)}
        />
        <IconButton
          icon={<CloseIcon />}
          label={words.close}
          onClick={() => {
            shown.onClose?.();
            store.close();
          }}
        />
      </div>
      <div
        key={shown.name}
        className={s['content']}
        style={docked && shown.ratio !== undefined ? { aspectRatio: shown.ratio } : undefined}
      >
        {shown.content}
      </div>
    </section>
  );
}

/**
 * Shows what `useMiniWindow` gives it, for all that is in it. Once in the app, inside `UiProvider` and
 * around the pages, so that it stays while the pages change.
 */
export function MiniWindowHost({ corner = 'bottom-end', children }: MiniWindowHostProps) {
  const store = useMemo(createMiniWindowStore, []);
  return (
    <MiniWindowContext.Provider value={store}>
      {children}
      <Window store={store} first={corner} />
    </MiniWindowContext.Provider>
  );
}
