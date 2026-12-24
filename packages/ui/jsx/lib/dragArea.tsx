/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { GripIcon } from '#icons';
import { useContext, useRef, useState, type ReactNode } from '#jsx';

import { dragHandle, type DragChoices, type DragOptions, type DragStep } from '../../drag/index';
import { cx } from '../../src/dom';
import { Icon } from '../icon';
import { MenuBody, MenuDetails, MenuItem, MenuSeparator } from '../menu';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { DragContext, useDragArea } from './useDragArea';

import b from '../../src/button.module.css';
import s from './dragArea.module.css';

export type DragAreaProps = {
  /**
   * What is in it: any elements, marked with `dragList`, `dragItem` and `dropPlace`, and a
   * `DragHandle` in the items that have a button to drag them by.
   */
  children: ReactNode;
  /**
   * Called when items come to another place in their list, or to another list. `moveItems`,
   * `moveBetween` and `moveInTree` make the new data of it.
   */
  onMove?: DragOptions['onMove'];
  /** Called when items come onto a `dropPlace`, with where in it: a folder, a bin, a canvas. */
  onDrop?: DragOptions['onDrop'];
  /** The ids of the selected items: who drags one of them takes all along. */
  selected?: readonly string[];
  /** Whether these items may go to the list or the place with this id. Left out, all may. */
  canDrop?: (ids: string[], to: string) => boolean;
  /**
   * How it shows where an item goes. `room`: the item follows the pointer, and the others make way.
   * `line`: nothing moves until it is let go, for long texts. A table always has the line.
   */
  look?: 'room' | 'line';
  className?: string | undefined;
};

/**
 * What is in it can be moved: with the mouse, a finger, the keys, or the menu of a handle. It changes
 * nothing itself: `onMove` and `onDrop` say what happened, and the app changes its data.
 */
export function DragArea({ children, className, ...options }: DragAreaProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { area, said } = useDragArea(ref, options);
  return (
    <DragContext.Provider value={area}>
      <div ref={ref} className={cx(s['area'], className)}>
        {children}
        <VisuallyHidden status>{said}</VisuallyHidden>
      </div>
    </DragContext.Provider>
  );
}

export type DragHandleProps = {
  /** What it moves: `Buy milk`. The button is called `Move Buy milk`. */
  title: string;
  /** The whole name of the button instead. */
  label?: string;
};

const NOWHERE: DragChoices = { previous: false, next: false, inRows: false, others: [] };

/**
 * The button an item is dragged by. The arrow keys on it move the item too, and a press opens a menu
 * with all places it can go to, for those who can neither drag nor type.
 */
export function DragHandle({ title, label }: DragHandleProps) {
  const words = useWords();
  const area = useContext(DragContext);
  const [choices, setChoices] = useState(NOWHERE);
  const ref = useRef<HTMLElement>(null);
  const idNow = (): string =>
    ref.current?.closest<HTMLElement>('[data-drag-item]')?.dataset['dragItem'] ?? '';
  // Asked before the menu opens: only the page knows what is beside the item now
  const ask = (): void => setChoices(area.choices(idNow()));
  const go = (step: DragStep) => () => {
    area.move(idNow(), step);
  };
  const name = label ?? words.move(title);
  const { previous, next, inRows, others } = choices;
  const [earlier, later] = inRows
    ? [words.moveEarlier, words.moveLater]
    : [words.moveUp, words.moveDown];
  return (
    <MenuDetails floats="start">
      <summary
        ref={ref}
        {...dragHandle(title)}
        className={cx(b['icon-btn'], s['handle'])}
        title={name}
        aria-label={name}
        aria-haspopup="menu"
        onFocus={ask}
        onPointerDown={ask}
        onClick={ask}
      >
        <Icon name={GripIcon} />
      </summary>
      <MenuBody aria-label={name}>
        {previous ? <MenuItem title={earlier} onClick={go('previous')} /> : null}
        {next ? <MenuItem title={later} onClick={go('next')} /> : null}
        {(previous || next) && others.length > 0 ? <MenuSeparator /> : null}
        {others.map(({ id, label: to }) => (
          <MenuItem key={id} title={words.moveTo(to)} onClick={go({ to: id })} />
        ))}
      </MenuBody>
    </MenuDetails>
  );
}
