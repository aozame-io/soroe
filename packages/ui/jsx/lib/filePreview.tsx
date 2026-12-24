/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from '#icons';
import { useEffect, useRef, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { useWords } from './context';
import { FileContent } from './fileContent';
import { viewerFor, type FileSource, type FileViewer } from './fileReading';
import { kindOf, type FileItem } from './files';
import { FileThumbnail } from './fileThumbnail';
import { VisuallyHidden } from './layout';
import { isShown } from './moreParts';

import m from '../../src/motion.module.css';
import s from './filePreview.module.css';

export type FilePreviewProps<T extends FileItem> = {
  /** The files to go through, in the order of the list. Folders are passed over. */
  items: readonly T[];
  /** The id of the file that is shown. Left out, the preview is closed. */
  current?: string | undefined;
  /** Another file is asked for, or `undefined` when it is closed. */
  onCurrent: (id: string | undefined) => void;
  /**
   * What is in the file, by its kind: an `Image`, a `Video`, a `PdfViewer`. Return nothing for one
   * that cannot be shown: its sign and a few words stand there then.
   */
  children?: (item: T) => ReactNode;
  /** What opens the files that `children` returns nothing for, by the ends of their names. The first that fits is used. */
  viewers?: readonly FileViewer[];
  /** Where the `viewers` get a file from: its address, a function that fetches it, or a `Blob`. */
  source?: (item: T) => FileSource | undefined;
  /** The buttons at the top, such as to download and to share. */
  actions?: (item: T) => ReactNode;
};

type Key = { key: string; preventDefault: () => void; target: EventTarget | null };

/** What takes the arrow keys itself: a field, a player, a page that scrolls to the side. */
const TAKES_ARROWS =
  'input, textarea, select, video, audio, iframe, [contenteditable], [role="slider"], [role="grid"], [role="menu"], [tabindex="0"]';

/**
 * A file over the whole window, and the way to the next one: with the buttons or the arrow keys.
 * Escape closes it. It draws the frame; what is in the file is drawn by the app.
 */
export function FilePreview<T extends FileItem>(props: FilePreviewProps<T>) {
  const { items, current, onCurrent, children, viewers, source, actions } = props;
  const words = useWords();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const files = items.filter((item) => kindOf(item) !== 'folder');
  const at = files.findIndex(({ id }) => id === current);
  const item = files[at];
  const isOpen = item !== undefined;
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null || dialog.open === isOpen) return;
    if (isOpen) dialog.showModal();
    else dialog.close();
  }, [isOpen]);
  const step = (by: 1 | -1): void => {
    const next = files[at + by];
    if (next !== undefined) onCurrent(next.id);
  };
  const onKeyDown = (e: Key): void => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (!(e.target instanceof Element) || e.target.closest(TAKES_ARROWS) !== null) return;
    e.preventDefault();
    const isRtl = getComputedStyle(e.target).direction === 'rtl';
    step((e.key === 'ArrowRight') === isRtl ? -1 : 1);
  };
  const content = item === undefined ? undefined : children?.(item);
  const viewer = item === undefined || isShown(content) ? undefined : viewerFor(item.name, viewers);
  const from = item === undefined || viewer === undefined ? undefined : source?.(item);
  const place = words.outOf(at + 1, files.length);
  return (
    <dialog
      ref={dialogRef}
      className={cx(s['preview'], m['pops'])}
      aria-label={item?.name}
      onKeyDown={onKeyDown}
      onClose={() => {
        if (isOpen) onCurrent(undefined);
      }}
    >
      {item === undefined ? null : (
        <>
          <div className={s['top']}>
            <IconButton
              icon={<CloseIcon />}
              label={words.close}
              size="l"
              onClick={() => dialogRef.current?.close()}
            />
            <FileThumbnail name={item.name} kind={item.kind} size="s" />
            <span className={s['name']}>{item.name}</span>
            <span className={s['actions']}>{actions?.(item)}</span>
          </div>
          {/* Another file is another element: a player stops, and the page starts at its top */}
          <div key={item.id} className={cx(s['content'], from !== undefined && s['is-filled'])}>
            {isShown(content) ? (
              content
            ) : from !== undefined && viewer !== undefined ? (
              <FileContent file={item} source={from} viewer={viewer} />
            ) : (
              <div className={s['none']}>
                <FileThumbnail name={item.name} kind={item.kind} src={item.src} size="l" />
                <p>{words.noPreview}</p>
              </div>
            )}
          </div>
          {files.length < 2 ? null : (
            <div className={s['turn']}>
              <IconButton
                icon={<ChevronLeftIcon />}
                className={s['arrow']}
                label={words.previousFile}
                size="l"
                aria-disabled={at === 0 ? 'true' : undefined}
                onClick={() => step(-1)}
              />
              <span className={s['place']} aria-hidden="true">
                {place}
              </span>
              <IconButton
                icon={<ChevronRightIcon />}
                className={s['arrow']}
                label={words.nextFile}
                size="l"
                aria-disabled={at === files.length - 1 ? 'true' : undefined}
                onClick={() => step(1)}
              />
            </div>
          )}
          <VisuallyHidden status>{`${item.name}, ${place}`}</VisuallyHidden>
        </>
      )}
    </dialog>
  );
}
