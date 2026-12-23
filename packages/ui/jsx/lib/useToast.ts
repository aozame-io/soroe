import { createContext, useContext, type ReactNode } from '#jsx';

import type { NoticeTone } from './notice';

export type ToastOptions = {
  tone?: NoticeTone;
  /** A button in it, such as `{ label: 'Undo', onPress: undo }`. The toast then stays until it is closed. */
  action?: { label: string; onPress: () => void };
  /** How long it stays, in seconds. */
  seconds?: number;
};

/** Says that something is done: `toast('The order is archived.')`. */
export type ShowToast = (text: ReactNode, options?: ToastOptions) => void;

export const ToastContext = /* @__PURE__ */ createContext<ShowToast | undefined>(undefined);

/** What shows a toast. It needs a `Toasts` around it. */
export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (show === undefined) throw new Error('useToast needs <Toasts> around the app');
  return show;
}
