/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon } from '#icons';
import { useEffect, useRef, type ComponentProps, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import { Dialog, DialogActions, type DialogProps } from '../dialog';
import { useWords } from './context';
import { linkOf } from './follow';

import s from './modals.module.css';

export type DrawerProps = DialogProps & {
  side?: 'start' | 'end';
  /** The name of the button that closes it: `Close`. */
  closeLabel?: string;
};

/**
 * A `Dialog` at the side of the window, for a menu on small screens or the details of a row. Following
 * a link in it closes it, as the page may change without being loaded.
 */
export function Drawer({ side = 'end', closeLabel, className, children, ...props }: DrawerProps) {
  const words = useWords();
  const closeRef = useRef<HTMLSpanElement>(null);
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
    <Dialog {...props} className={cx(s['drawer'], side === 'start' && s['is-start'], className)}>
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
};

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
  } = props;
  const confirm = onConfirm === undefined ? {} : { onClick: onConfirm };
  return (
    <Dialog id={id} role="alertdialog" title={title} description={description}>
      {action === undefined ? (
        <DialogActions>
          <Button closes={id}>{cancelLabel}</Button>
          <Button tone={tone} closes={id} {...confirm}>
            {confirmLabel}
          </Button>
        </DialogActions>
      ) : (
        <form
          action={action}
          {...(typeof action === 'string' ? { method: 'post' } : {})}
          onSubmit={(e: { currentTarget: unknown }) => {
            if (e.currentTarget instanceof Element) e.currentTarget.closest('dialog')?.close();
          }}
        >
          {children}
          <DialogActions>
            <Button closes={id}>{cancelLabel}</Button>
            <Button tone={tone} type="submit" {...confirm}>
              {confirmLabel}
            </Button>
          </DialogActions>
        </form>
      )}
    </Dialog>
  );
}
