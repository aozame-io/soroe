/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useMemo, useState, type ReactNode } from '#jsx';

import { Button } from '../button';
import { NoticeArea } from './notice';
import { Toast } from './toast';
import { ToastContext, type ShowToast, type ToastOptions } from './useToast';

type Shown = ToastOptions & { id: number; text: ReactNode };

/**
 * The modal dialog that is open now. All behind it is inert: screen readers do not read what appears
 * there, and its buttons cannot be pressed.
 */
/** How long after a dialog closes a toast shows, in milliseconds. */
const AFTER_DIALOG = 300;

function openModal(): Element | null {
  try {
    return document.querySelector('dialog:modal');
  } catch {
    // No `:modal` here
    return null;
  }
}

/** Shows what `useToast` says, for all that is in it. Once in the app, inside `UiProvider`. */
export function Toasts({ children }: { children?: ReactNode }) {
  const [state, setState] = useState<{ last: number; shown: readonly Shown[] }>({
    last: 0,
    shown: [],
  });
  // The same function always, so that showing a toast draws nothing else again
  const show = useMemo(
    (): ShowToast => (text, options) => {
      const add = (): void =>
        setState(({ last, shown }) => ({
          last: last + 1,
          shown: [...shown, { ...options, id: last + 1, text }],
        }));
      // The button that confirms in a dialog runs its `onClick` before the dialog closes. A toast
      // shown then would be behind the dialog, so it waits until the dialog is closed, and a moment
      // more: a screen reader has to see the page again first, to notice that something appears
      const modal = openModal();
      if (modal === null) add();
      else {
        const later = (): void => {
          setTimeout(add, AFTER_DIALOG);
        };
        modal.addEventListener('close', later, { once: true });
      }
    },
    [],
  );
  const close = (id: number): void =>
    setState(({ last, shown }) => ({ last, shown: shown.filter((one) => one.id !== id) }));
  return (
    <ToastContext.Provider value={show}>
      {children}
      <NoticeArea>
        {state.shown.map(({ id, text, tone = 'info', action, seconds }) => (
          <Toast
            key={id}
            tone={tone}
            onClose={() => close(id)}
            {...(seconds === undefined ? {} : { seconds })}
            {...(action === undefined
              ? {}
              : {
                  actions: (
                    <Button
                      onClick={() => {
                        action.onPress();
                        close(id);
                      }}
                    >
                      {action.label}
                    </Button>
                  ),
                })}
          >
            {text}
          </Toast>
        ))}
      </NoticeArea>
    </ToastContext.Provider>
  );
}
