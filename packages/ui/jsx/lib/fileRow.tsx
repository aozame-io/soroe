/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { EllipsisIcon } from '#icons';
import { useRef, type ReactNode } from '#jsx';

import { checkedOf, cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { IconButton } from '../button';
import type { ListKeyEvent } from '../listNav';
import { useWords } from './context';
import { choosingOf, type Choosing } from './fileChoices';
import { FileRename } from './fileRename';
import type { FileItem } from './files';
import { FileThumbnail } from './fileThumbnail';
import { ProgressCircle, Spinner } from './progress';
import type { PressEvent } from './useFileDrag';

import s from './fileBrowser.module.css';

export type FileCell = { id: string; end: boolean; content: ReactNode };

export type FileRowProps<T extends FileItem> = {
  item: T;
  isTile: boolean;
  /** Whether Tab leads to it. */
  isHere: boolean;
  /** Undefined where files cannot be chosen. */
  isSelected: boolean | undefined;
  /** Whether any is chosen: a tap then chooses too. */
  isChoosing: boolean;
  isDragged: boolean;
  isOver: boolean;
  isRenaming: boolean;
  cells: readonly FileCell[];
  /** What a tile or a narrow list shows below the name. */
  detail: string;
  onHere: () => void;
  onOpen: (() => void) | undefined;
  onChoose: (how: Choosing) => void;
  onKey: (e: ListKeyEvent) => void;
  onPress: (e: PressEvent) => void;
  isDragEnding: () => boolean;
  onRename: (name: string | undefined, isByKey: boolean) => void;
  /** Undefined where a file has no actions. */
  onMenu: ((x: number, y: number) => void) | undefined;
};

type RowKeyEvent = ListKeyEvent & { target: EventTarget | null; currentTarget: EventTarget | null };
type ClickEvent = Pick<MouseEvent, 'ctrlKey' | 'metaKey' | 'shiftKey' | 'detail' | 'target'>;

/** A file of a FileBrowser: a row of the list, or a tile. */
export function FileRow<T extends FileItem>(props: FileRowProps<T>) {
  const { item, isTile, isHere, isSelected, cells, detail, onOpen, onChoose, onMenu } = props;
  const { name, kind, src, marks, busy = false, progress } = item;
  const words = useWords();
  /** What pressed last. Not every browser says it of a click. */
  const pointerRef = useRef('');
  const isWithShiftRef = useRef(false);
  const open = busy ? undefined : onOpen;
  const isTouch = (): boolean => pointerRef.current === 'touch';
  const onClick = (e: ClickEvent): void => {
    const isOwn = e.target instanceof Element && e.target.closest('button, input, a') === null;
    if (!isOwn || props.isDragEnding()) return;
    if (isTouch() && !(props.isChoosing && isSelected !== undefined)) open?.();
    else if (isTouch()) onChoose('toggle');
    // The second press of a double click, which the three frameworks name differently
    else if (e.detail === 2) open?.();
    else if (isSelected !== undefined) onChoose(choosingOf(e));
  };
  return (
    <div
      role="row"
      data-file={item.id}
      className={cx(
        s['file'],
        isSelected === true && s['is-selected'],
        props.isDragged && s['is-dragged'],
        props.isOver && s['is-over'],
      )}
      tabIndex={isHere ? 0 : -1}
      aria-selected={isSelected === undefined ? undefined : ariaBool(isSelected)}
      aria-busy={busy ? 'true' : undefined}
      onFocus={props.onHere}
      onClick={onClick}
      onKeyDown={(e: RowKeyEvent) => {
        // A press leaves the focus on the box or the name, and the keys go on from there. Only what
        // presses these themselves is theirs, and the button and the field keep all their keys
        const isOnPart =
          e.target instanceof Element && e.target.matches('[type="checkbox"], [title]');
        const isPress = e.key === ' ' || e.key === 'Enter';
        if (e.target === e.currentTarget || (isOnPart && !isPress)) props.onKey(e);
      }}
      onPointerDown={(e: PressEvent) => {
        pointerRef.current = e.pointerType;
        const isOther =
          e.target instanceof Element && e.target.closest('input, [data-more]') !== null;
        if (!isOther) props.onPress(e);
      }}
    >
      {isSelected === undefined ? null : (
        <div role="gridcell" className={s['box']}>
          <input
            type="checkbox"
            tabIndex={-1}
            aria-label={words.chooseFile(name)}
            checked={isSelected}
            onClick={(e: ClickEvent) => {
              isWithShiftRef.current = e.shiftKey;
            }}
            onChange={(e: { target: EventTarget | null }) =>
              onChoose(isWithShiftRef.current && checkedOf(e) ? 'range' : 'toggle')
            }
          />
        </div>
      )}
      <div role="rowheader" className={s['main']}>
        <span className={s['picture']}>
          <FileThumbnail name={name} kind={kind} src={src} size={isTile ? 'l' : 'm'} />
          {busy ? (
            <span className={s['busy']}>
              {progress === undefined ? (
                <Spinner label={words.sendingFile(name)} />
              ) : (
                <ProgressCircle label={words.sendingFile(name)} value={progress} max={1} />
              )}
            </span>
          ) : null}
        </span>
        <span className={s['text']}>
          {props.isRenaming ? (
            <FileRename name={name} className={s['rename']} onEnd={props.onRename} />
          ) : (
            <span className={s['line']}>
              {open === undefined ? (
                <span className={s['name']} title={name}>
                  {name}
                </span>
              ) : (
                // Enter on the row does the same, so Tab passes it over
                <button
                  type="button"
                  className={s['name']}
                  title={name}
                  tabIndex={-1}
                  onClick={(e: ClickEvent) => {
                    if (props.isDragEnding()) return;
                    const how = choosingOf(e);
                    if (isSelected !== undefined && how !== 'only') onChoose(how);
                    else open();
                  }}
                >
                  {name}
                </button>
              )}
              {marks === undefined ? null : <span className={s['marks']}>{marks}</span>}
            </span>
          )}
          {detail === '' ? null : <span className={s['detail']}>{detail}</span>}
        </span>
      </div>
      {cells.map(({ id, end, content }) => (
        <div key={id} role="gridcell" className={cx(s['cell'], end && s['is-end'])}>
          {content}
        </div>
      ))}
      {onMenu === undefined ? null : (
        <div role="gridcell" className={s['more']}>
          <IconButton
            icon={<EllipsisIcon />}
            label={words.fileActions(name)}
            data-more=""
            tabIndex={isHere ? 0 : -1}
            aria-haspopup="menu"
            onClick={(e: { currentTarget: unknown }) => {
              if (!(e.currentTarget instanceof Element)) return;
              const { left, bottom } = e.currentTarget.getBoundingClientRect();
              onMenu(left, bottom);
            }}
          />
        </div>
      )}
    </div>
  );
}
