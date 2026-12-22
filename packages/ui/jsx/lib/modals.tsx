/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import { Dialog, DialogActions, type DialogProps } from '../dialog';
import { useWords } from './context';

import s from './modals.module.css';

export type DrawerProps = DialogProps & {
  side?: 'start' | 'end';
  /** The name of the button that closes it: `Close`. */
  closeLabel?: string;
};

/** A `Dialog` at the side of the window, for a menu on small screens or the details of a row. */
export function Drawer({ side = 'end', closeLabel, className, children, ...props }: DrawerProps) {
  const closes: Record<string, string> = { command: 'close', commandfor: props.id };
  const words = useWords();
  return (
    <Dialog {...props} className={cx(s['drawer'], side === 'start' && s['is-start'], className)}>
      <span className={s['close']}>
        <IconButton icon={<CloseIcon />} label={closeLabel ?? words.close} {...closes} />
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
  onConfirm: () => void;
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
    tone = 'danger',
  } = props;
  return (
    <Dialog id={id} role="alertdialog" title={title} description={description}>
      <DialogActions>
        <Button closes={id}>{cancelLabel}</Button>
        <Button tone={tone} closes={id} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
