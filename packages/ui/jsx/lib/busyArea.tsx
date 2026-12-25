/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { BLOCKED, keepsWorking } from './busyEvents';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { Spinner } from './progress';

import s from './busyArea.module.css';

export type BusyAreaProps = {
  /** What the user did is under way: nothing in the area can be changed or pressed until it is over. */
  busy: boolean;
  /**
   * What is under way, said to screen readers at once and shown after 0.3 seconds: `Saving`. Left
   * out, the area only stops, for where a `Button` with `busy` beside it already says it.
   */
  label?: string;
  /** Shows a button that stops what is under way, and is called when it is pressed. */
  onCancel?: (() => void) | undefined;
  /** The words of that button: `Cancel`. */
  cancelLabel?: string;
  /**
   * Stops the whole page, with nothing inside it. Only for what must not be interrupted, such as a
   * payment: give it `onCancel` whenever stopping is possible. Escape presses that button.
   */
  page?: boolean;
  /** The form, or the part of the page, that waits. Not with `page`. */
  children?: ReactNode;
  className?: string | undefined;
};

/**
 * Keeps a form or a part of the page as it is while what the user did is under way: saving, sending.
 * What is typed stays, the focus stays where it is, and nothing can be sent twice. When it is over,
 * everything works again: say the result with a toast or a `Notice`, and after a failure the user
 * goes on where they were. For content that is being fetched, use `loading`.
 */
export function BusyArea(props: BusyAreaProps) {
  const words = useWords();
  const { busy, label, onCancel, cancelLabel = words.cancel, page = false, children } = props;
  const areaRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef(onCancel);
  useEffect(() => {
    cancelRef.current = onCancel;
  }, [onCancel]);
  // Listened to on the way down, before anything in the area hears of it: this works the same in
  // Preact, React and hono, and for a control that is not a form field. It reads the attribute,
  // which changes with the page itself: an effect comes a frame later, in which a second press
  // would get through, and the first key after the end would be lost
  useEffect(() => {
    const area = areaRef.current;
    if (page || area === null) return undefined;
    const stop = (e: Event): void => {
      if (area.getAttribute('aria-busy') !== 'true' || keepsWorking(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    BLOCKED.forEach((type) => {
      area.addEventListener(type, stop, true);
    });
    return () => {
      BLOCKED.forEach((type) => {
        area.removeEventListener(type, stop, true);
      });
    };
  }, [page]);
  // The browser keeps the rest of the page still, and gives the focus back when it is over
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!page || dialog === null) return undefined;
    if (!busy) {
      if (dialog.open) dialog.close();
      return undefined;
    }
    if (!dialog.open) dialog.showModal();
    // Refusing `cancel` is not enough: the browser lets a page do that only so often, and closes the
    // dialog on the third Escape. Stopped as a key, Escape never gets as far as `cancel`. On the
    // document: a press beside the sign leaves the focus on the page
    const onKey = (e: KeyboardEvent): void => {
      const isElsewhere =
        e.target instanceof Element && e.target !== document.body && !dialog.contains(e.target);
      if (e.key !== 'Escape' || isElsewhere) return;
      e.preventDefault();
      if (!e.repeat) cancelRef.current?.();
    };
    // What still asks, such as the back button of a phone, and what no longer asks
    const onAsk = (e: Event): void => {
      e.preventDefault();
      cancelRef.current?.();
    };
    const onClosed = (): void => {
      if (dialog.open) return;
      dialog.showModal();
      cancelRef.current?.();
    };
    document.addEventListener('keydown', onKey);
    dialog.addEventListener('cancel', onAsk);
    dialog.addEventListener('close', onClosed);
    return () => {
      document.removeEventListener('keydown', onKey);
      dialog.removeEventListener('cancel', onAsk);
      dialog.removeEventListener('close', onClosed);
    };
  }, [busy, page]);

  const sign =
    busy && (label !== undefined || onCancel !== undefined) ? (
      <div className={s['sign']} data-busy-works="">
        {label === undefined ? null : (
          <>
            <Spinner />
            <span aria-hidden="true">{label}</span>
          </>
        )}
        {onCancel === undefined ? null : (
          <Button size="s" onClick={onCancel}>
            {cancelLabel}
          </Button>
        )}
      </div>
    ) : null;
  if (page)
    return (
      <dialog ref={dialogRef} className={s['page']} aria-label={label ?? words.loading}>
        {sign}
        <VisuallyHidden status>{busy ? label : null}</VisuallyHidden>
      </dialog>
    );
  return (
    <div
      ref={areaRef}
      className={cx(s['area'], busy && s['is-busy'], props.className)}
      aria-busy={busy ? 'true' : undefined}
    >
      <div className={s['content']}>{children}</div>
      {sign}
      <VisuallyHidden status>{busy ? label : null}</VisuallyHidden>
    </div>
  );
}
