/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useMemo, useState, type ReactNode } from '#jsx';

import { Button } from '../button';
import { NoticeArea } from './notice';
import { Toast } from './toast';
import { ToastContext, type ShowToast, type ToastOptions } from './useToast';

type Shown = ToastOptions & { id: number; text: ReactNode };

/** Shows what `useToast` says, for all that is in it. Once in the app, inside `UiProvider`. */
export function Toasts({ children }: { children?: ReactNode }) {
  const [state, setState] = useState<{ last: number; shown: readonly Shown[] }>({
    last: 0,
    shown: [],
  });
  // The same function always, so that showing a toast draws nothing else again
  const show = useMemo(
    (): ShowToast => (text, options) =>
      setState(({ last, shown }) => ({
        last: last + 1,
        shown: [...shown, { ...options, id: last + 1, text }],
      })),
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
