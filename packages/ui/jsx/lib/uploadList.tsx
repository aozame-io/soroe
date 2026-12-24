/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon, FileIcon } from '#icons';
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import { Icon } from '../icon';
import { useLocale, useWords } from './context';
import { VisuallyHidden } from './layout';
import { isShown } from './moreParts';
import { Progress, Spinner } from './progress';

import s from './uploadList.module.css';

/** A file in an `UploadList`: waiting for nothing, on its way (`busy`), or not sent (`error`). */
export type Upload = {
  id: string;
  /** The name of the file. */
  name: string;
  /** More about it, such as the size. */
  detail?: ReactNode;
  /** A small picture of it. Without one, the sign of a file shows. */
  src?: string;
  /** It is on its way. */
  busy?: boolean;
  /** How much of it has arrived, from 0 to 1. Left out, a ring turns in place of the bar. */
  progress?: number;
  /** Why it did not arrive, for the user: `The connection was lost.` */
  error?: ReactNode;
};

export type UploadListProps<T extends Upload = Upload> = {
  /** What the files are, for screen readers: `Attachments`. */
  label: string;
  items: readonly T[];
  /** With it, a file that is on its way can be stopped. */
  onCancel?: (item: T) => void;
  /** With it, a file with an `error` gets a button that sends it again. */
  onRetry?: (item: T) => void;
  /** With it, a file that is not on its way can be taken off the list. */
  onRemove?: (item: T) => void;
  className?: string | undefined;
};

/** The row that takes the focus when the button that has it goes away. */
function focusBeside(button: unknown): void {
  const row = button instanceof Element ? button.closest('li') : null;
  const next = row?.nextElementSibling ?? row?.previousElementSibling;
  const target = next?.querySelector('button') ?? row?.parentElement;
  target?.focus();
}

type Pressed = { currentTarget: unknown };

/**
 * The files that were chosen, below a `DropZone` or a `FileField`: how far each has come, which ones
 * failed, and buttons to stop, to try again and to take away. It sends nothing: the app does.
 */
export function UploadList<T extends Upload>(props: UploadListProps<T>) {
  const { label, items, onCancel, onRetry, onRemove, className } = props;
  const words = useWords();
  const percent = new Intl.NumberFormat(useLocale(undefined), { style: 'percent' });
  const wereBusyRef = useRef<ReadonlySet<string>>(new Set());
  const [ended, setEnded] = useState<readonly string[]>([]);
  // What came to its end since the last time is said once, all together
  useEffect(() => {
    const wereBusy = wereBusyRef.current;
    wereBusyRef.current = new Set(items.filter(({ busy }) => busy === true).map(({ id }) => id));
    const now = items.filter(({ id, busy }) => busy !== true && wereBusy.has(id));
    if (now.length > 0) setEnded(now.map(({ id }) => id));
  }, [items]);

  return (
    <div className={className}>
      <ul className={s['uploads']} aria-label={label} tabIndex={-1}>
        {items.map((item) => {
          const { id, name, detail, src, busy = false, progress, error } = item;
          const hasError = isShown(error) && !busy;
          const end = busy ? onCancel : onRemove;
          return (
            <li key={id} className={cx(s['upload'], hasError && s['is-failed'])}>
              {src === undefined || (busy && progress === undefined) ? (
                <span className={s['sign']}>
                  {busy && progress === undefined ? (
                    <Spinner label={words.uploading(name)} />
                  ) : (
                    <Icon name={FileIcon} />
                  )}
                </span>
              ) : (
                <img className={s['sign']} src={src} alt="" />
              )}
              <span className={s['text']}>
                <span className={s['name']}>{name}</span>
                {hasError ? (
                  <span className={s['error']}>{error}</span>
                ) : isShown(detail) || (busy && progress !== undefined) ? (
                  <span className={s['detail']}>
                    {detail}
                    {busy && progress !== undefined ? (
                      // The bar says it to screen readers
                      <span aria-hidden="true">{percent.format(progress)}</span>
                    ) : null}
                  </span>
                ) : null}
                {busy && progress !== undefined ? (
                  <Progress label={words.uploading(name)} value={progress} max={1} />
                ) : null}
              </span>
              {hasError && onRetry !== undefined ? (
                <Button
                  size="s"
                  aria-label={`${words.retry}, ${name}`}
                  onClick={(e: Pressed) => {
                    // This button goes away: on to the one that stays, or to the list
                    const { currentTarget } = e;
                    if (currentTarget instanceof HTMLElement) {
                      const beside = currentTarget.nextElementSibling;
                      if (beside instanceof HTMLElement && onCancel !== undefined) beside.focus();
                      else currentTarget.closest('ul')?.focus();
                    }
                    onRetry(item);
                  }}
                >
                  {words.retry}
                </Button>
              ) : null}
              {end === undefined ? null : (
                <IconButton
                  icon={<CloseIcon />}
                  label={(busy ? words.cancelUpload : words.remove)(name)}
                  onClick={(e: Pressed) => {
                    if (!busy) focusBeside(e.currentTarget);
                    end(item);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
      <VisuallyHidden status>
        {items
          .filter(({ id, busy }) => busy !== true && ended.includes(id))
          .map(({ id, name, error }) => (
            <span key={id}>
              {isShown(error) ? `${name}: ` : words.uploaded(name)}
              {isShown(error) ? error : null}{' '}
            </span>
          ))}
      </VisuallyHidden>
    </div>
  );
}
