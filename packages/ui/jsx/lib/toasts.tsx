/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useMemo, useRef, useState, type ReactNode } from '#jsx';

import { Button } from '../button';
import { leave } from '../motion';
import { AREA } from './noticeArea';
import { Toast } from './toast';
import { useGlide } from './useGlide';
import { ToastContext, type ShowToast, type ToastOptions } from './useToast';

type Shown = ToastOptions & { id: number; text: ReactNode };

/** How long after a dialog closes a toast shows, in milliseconds. */
const AFTER_DIALOG = 300;

/**
 * The modal dialog that is open now. All behind it is inert: screen readers do not read what appears
 * there, and its buttons cannot be pressed.
 */
function openModal(): Element | null {
  return document.querySelector('dialog:modal');
}

/**
 * Runs it once no modal dialog is open: at once, or a moment after the last one closed. A dialog that
 * the app takes off the page without closing it says nothing, so its place is watched too.
 */
function afterModals(run: () => void): void {
  const modal = openModal();
  if (modal === null) {
    run();
    return;
  }
  const over = (): void => {
    watch.disconnect();
    modal.removeEventListener('close', over);
    setTimeout(() => afterModals(run), AFTER_DIALOG);
  };
  const watch = new MutationObserver(() => {
    if (!modal.isConnected) over();
  });
  modal.addEventListener('close', over);
  watch.observe(document, { childList: true, subtree: true });
}

/** Shows what `useToast` says, for all that is in it. Once in the app, inside `UiProvider`. */
export function Toasts({ children }: { children?: ReactNode }) {
  const [state, setState] = useState<{ last: number; shown: readonly Shown[] }>({
    last: 0,
    shown: [],
  });
  const areaRef = useRef<HTMLDivElement>(null);
  const hold = useGlide(areaRef, state.shown.map(({ id }) => id).join(' '));
  // The same function always, so that showing a toast draws nothing else again
  const show = useMemo(
    (): ShowToast => (text, options) => {
      const add = (): void => {
        hold();
        setState(({ last, shown }) => ({
          last: last + 1,
          shown: [...shown, { ...options, id: last + 1, text }],
        }));
      };
      // The button that confirms in a dialog runs its `onClick` before the dialog closes. A toast
      // shown then would be behind the dialog, so it waits until the dialog is closed, and a moment
      // more: a screen reader has to see the page again first, to notice that something appears
      afterModals(add);
    },
    [hold],
  );
  const close = (id: number): void => {
    hold();
    setState(({ last, shown }) => ({ last, shown: shown.filter((one) => one.id !== id) }));
  };
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div {...AREA} ref={areaRef}>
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
                      onClick={(e: { currentTarget: EventTarget | null }) => {
                        action.onPress();
                        const { currentTarget } = e;
                        const toast =
                          currentTarget instanceof Element
                            ? currentTarget.closest<HTMLElement>('[data-toast]')
                            : null;
                        leave(toast, () => close(id));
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
      </div>
    </ToastContext.Provider>
  );
}
