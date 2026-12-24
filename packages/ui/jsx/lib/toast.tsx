/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, useState } from '#jsx';

import { leave } from '../motion';
import { Notice, type NoticeProps } from './notice';

export type ToastProps = NoticeProps & {
  /** Take it out of the `NoticeArea`: its time is over, or the user closed it. */
  onClose: () => void;
  /** How long it stays, in seconds. The time stops while the pointer or the focus is on it. */
  seconds?: number;
};

/**
 * A `Notice` in a `NoticeArea` that goes by itself. One with `actions`, or one that says that
 * something failed, stays until it is closed: nobody can be sure to read or reach it in time.
 */
export function Toast({ onClose, seconds = 6, actions, ...props }: ToastProps) {
  const [held, setHeld] = useState(false);
  const closeRef = useRef(onClose);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    closeRef.current = onClose;
  });
  const close = (): void => leave(ref.current, () => closeRef.current());
  const stays = held || actions !== undefined || props.tone === 'danger';
  useEffect(() => {
    if (stays) return undefined;
    const timer = setTimeout(close, seconds * 1000);
    return () => clearTimeout(timer);
  }, [stays, seconds]);
  return (
    <div
      ref={ref}
      data-toast=""
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={() => setHeld(false)}
    >
      <Notice {...props} actions={actions} onClose={close} />
    </div>
  );
}
