import { useId } from 'preact/hooks';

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
  const id = useId();
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={id}>
        <h2 id={id} className="modal__title">
          {title}
        </h2>
        <p>{body}</p>
        <div className="modal__footer">
          <Button label="Cancel" onClick={onClose} />
          <Button
            label={confirmLabel}
            variant={destructive ? 'danger' : 'primary'}
            onClick={onConfirm}
          />
        </div>
      </div>
    </div>
  );
}
