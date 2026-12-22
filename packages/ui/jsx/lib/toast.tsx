/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon } from '#icons';
import { useEffect, useRef, useState } from '#jsx';

import { IconButton } from '../button';
import { useWords } from './context';
import { Notice, type NoticeProps } from './notice';

export type ToastProps = NoticeProps & {
  /** Take it out of the `NoticeArea`: its time is over, or the user closed it. */
  onClose: () => void;
  /** The name of the button that closes it: `Close`. */
  closeLabel?: string;
  /** How long it stays, in seconds. The time stops while the pointer or the focus is on it. */
  seconds?: number;
};

/**
 * A `Notice` in a `NoticeArea` that goes by itself. One with `actions`, or one that says that
 * something failed, stays until it is closed: nobody can be sure to read or reach it in time.
 */
export function Toast({ onClose, closeLabel, seconds = 6, actions, ...props }: ToastProps) {
  const words = useWords();
  const [held, setHeld] = useState(false);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  const stays = held || actions !== undefined || props.tone === 'danger';
  useEffect(() => {
    if (stays) return undefined;
    const timer = setTimeout(() => closeRef.current(), seconds * 1000);
    return () => clearTimeout(timer);
  }, [stays, seconds]);
  return (
    <div
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={() => setHeld(false)}
    >
      <Notice
        {...props}
        actions={
          <>
            {actions}
            <IconButton icon={<CloseIcon />} label={closeLabel ?? words.close} onClick={onClose} />
          </>
        }
      />
    </div>
  );
}
