import { h, uid } from '../dom';
import { Button } from './Button';

export type ModalProps = {
  title: string;
  body: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm?: () => void;
  onClose?: () => void;
};

export function Modal({
  title,
  body,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
  onClose,
}: ModalProps) {
  const id = uid('modal');
  return h(
    'div',
    { className: 'modal-backdrop' },
    h(
      'div',
      { className: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id },
      h('h2', { id, className: 'modal__title' }, title),
      h('p', {}, body),
      h(
        'div',
        { className: 'modal__footer' },
        Button({ label: 'Cancel', onClick: onClose }),
        Button({
          label: confirmLabel,
          variant: destructive ? 'danger' : 'primary',
          onClick: onConfirm,
        }),
      ),
    ),
  );
}
