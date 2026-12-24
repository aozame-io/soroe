/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon } from '#icons';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import { Dialog, DialogActions, type DialogProps } from '../dialog';
import { useWords } from './context';
import { linkOf } from './follow';
import { isShown } from './moreParts';
import { aboveKeyboard, pullToClose } from './sheet';

import s from './modals.module.css';

export type DrawerProps = DialogProps & {
  /**
   * `bottom` is a sheet that comes up from the bottom, as on phones: as high as what is in it, and
   * pulling its handle down closes it, as the close button does.
   */
  side?: 'start' | 'end' | 'bottom';
  /** The name of the button that closes it: `Close`. */
  closeLabel?: string;
};

/**
 * A `Dialog` at an edge of the window, for a menu on small screens, the details of a row, or at the
 * bottom the choices of a phone app. Following a link in it closes it, as the page may change without
 * being loaded.
 */
export function Drawer({ side = 'end', closeLabel, className, children, ...props }: DrawerProps) {
  const words = useWords();
  const closeRef = useRef<HTMLSpanElement>(null);
  const handleRef = useRef<HTMLSpanElement>(null);
  const isSheet = side === 'bottom';
  useEffect(() => {
    const handle = handleRef.current;
    const dialog = handle?.closest('dialog');
    if (handle === null || dialog === null || dialog === undefined) return undefined;
    const stopPull = pullToClose(handle, dialog);
    const stopKeyboard = aboveKeyboard(dialog);
    return () => {
      stopPull();
      stopKeyboard();
    };
  }, [isSheet]);
  useEffect(() => {
    const dialog = closeRef.current?.closest('dialog');
    if (dialog === null || dialog === undefined) return undefined;
    const onClick = (e: MouseEvent): void => {
      if (linkOf(e) !== undefined) dialog.close();
    };
    dialog.addEventListener('click', onClick);
    return () => dialog.removeEventListener('click', onClick);
  }, []);
  return (
    <Dialog
      {...props}
      className={cx(
        s['drawer'],
        side === 'start' && s['is-start'],
        isSheet && s['is-bottom'],
        className,
      )}
    >
      {/* Only for a finger or the mouse: the button beside it closes the sheet for everyone */}
      {isSheet ? <span ref={handleRef} className={s['handle']} aria-hidden="true" /> : null}
      <span ref={closeRef} className={s['close']}>
        <IconButton icon={<CloseIcon />} label={closeLabel ?? words.close} closes={props.id} />
      </span>
      {children}
    </Dialog>
  );
}

export type ConfirmDialogProps = {
  /** What the `opens` of a `Button` names. */
  id: string;
  /** The question, with what it is about: `Delete “Report”?`. */
  title: string;
  /** What happens, and whether it can be undone. */
  description: ReactNode;
  /** What the button does, not `OK` or `Yes`: `Delete`. */
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  /**
   * Sends a form instead: the address it is posted to, which works without client JavaScript, or in
   * React a server action.
   */
  action?: ComponentProps<'form'>['action'];
  /** What the form sends along, as hidden fields. */
  children?: ReactNode;
  tone?: 'primary' | 'danger';
  /**
   * What was confirmed is under way. Left out, the dialog closes when it is confirmed. Given, `false`
   * too, it stays: while it is `true` nothing in it can be pressed, and once it is over the dialog
   * closes by itself, or stays when there is an `error`.
   */
  busy?: boolean | undefined;
  /** Why it did not work, for the user. It shows over the buttons, and is read at once. */
  error?: ReactNode;
};

/** Keeps the dialog around `ref` open while what was confirmed is under way, and closes it after. */
function useWaiting(busy: boolean | undefined, hasError: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const wasBusyRef = useRef(false);
  /** An error that the user has closed the dialog on: it is not shown when they come back. */
  const [isSeen, setIsSeen] = useState(false);
  useEffect(() => {
    const dialog = ref.current?.closest('dialog') ?? null;
    if (dialog === null) return undefined;
    const isOver = wasBusyRef.current && busy !== true;
    wasBusyRef.current = busy === true;
    if (isOver && !hasError) dialog.close();
    if (busy !== true) {
      const onClose = (): void => setIsSeen(true);
      dialog.addEventListener('close', onClose);
      return () => dialog.removeEventListener('close', onClose);
    }
    setIsSeen(false);
    // Escape asks twice: the key, and the `cancel` that phones have for going back. A browser may
    // close the dialog at the second `cancel` whatever the page says, so the key is stopped too
    const stay = (e: Event): void => {
      if (e.type === 'cancel' || (e instanceof KeyboardEvent && e.key === 'Escape'))
        e.preventDefault();
    };
    dialog.addEventListener('cancel', stay);
    dialog.addEventListener('keydown', stay);
    return () => {
      dialog.removeEventListener('cancel', stay);
      dialog.removeEventListener('keydown', stay);
    };
  }, [busy, hasError]);
  return { ref, isSeen };
}

/** Asks before something that cannot be undone. The focus starts on the button that does nothing. */
export function ConfirmDialog(props: ConfirmDialogProps) {
  const words = useWords();
  const {
    id,
    title,
    description,
    confirmLabel,
    cancelLabel = words.cancel,
    onConfirm,
    action,
    children,
    tone = 'danger',
    busy,
    error,
  } = props;
  const confirm = onConfirm === undefined ? {} : { onClick: onConfirm };
  const isBusy = busy === true;
  const hasError = isShown(error) && !isBusy;
  const { ref, isSeen } = useWaiting(busy, hasError);
  const actions = (
    <DialogActions>
      <Button closes={id} disabled={isBusy}>
        {cancelLabel}
      </Button>
      <Button
        tone={tone}
        busy={isBusy}
        {...(action === undefined ? {} : { type: 'submit' as const })}
        {...(action === undefined && busy === undefined ? { closes: id } : {})}
        {...confirm}
      >
        {confirmLabel}
      </Button>
    </DialogActions>
  );
  return (
    <Dialog id={id} role="alertdialog" title={title} description={description}>
      <div ref={ref} className={s['failed']} role="alert">
        {hasError && !isSeen ? error : null}
      </div>
      {action === undefined ? (
        actions
      ) : (
        <form
          action={action}
          {...(typeof action === 'string' ? { method: 'post' } : {})}
          onSubmit={(e: { currentTarget: unknown }) => {
            if (busy === undefined && e.currentTarget instanceof Element)
              e.currentTarget.closest('dialog')?.close();
          }}
        >
          {children}
          {actions}
        </form>
      )}
    </Dialog>
  );
}
