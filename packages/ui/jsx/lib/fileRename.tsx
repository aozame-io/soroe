/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef } from '#jsx';

import { TextField } from '../field';
import { isComposing } from '../listNav';
import { useWords } from './context';
import { endingAt } from './files';
import { inputOf, type FieldEvent, type FieldKeyEvent } from './input';

export type FileRenameProps = {
  name: string;
  className?: string | undefined;
  /** The new name, or undefined to leave it. `isByKey`: the focus goes back to the file. */
  onEnd: (name: string | undefined, isByKey: boolean) => void;
};

/** The field a name turns into. What is before the ending is chosen, to type over it. */
export function FileRename({ name, className, onEnd }: FileRenameProps) {
  const words = useWords();
  const boxRef = useRef<HTMLSpanElement>(null);
  const isEndedRef = useRef(false);
  useEffect(() => {
    const input = boxRef.current?.querySelector('input');
    if (input === undefined || input === null) return;
    // Set here: hono/jsx writes no `defaultValue`
    input.value = name;
    input.focus();
    input.setSelectionRange(0, endingAt(name));
    // Only once: a list that is drawn again does not take back what is typed
    // oxlint-disable-next-line react/exhaustive-deps -- 打っている途中の名前を、描き直しで戻さない
  }, []);
  const end = (next: string | undefined, isByKey: boolean): void => {
    // Taking the field away makes it lose the focus, which would end it a second time
    if (isEndedRef.current) return;
    isEndedRef.current = true;
    const text = next?.trim();
    onEnd(text === '' || text === name ? undefined : text, isByKey);
  };
  return (
    <span ref={boxRef} className={className}>
      <TextField
        aria-label={words.fileName}
        autoComplete="off"
        onKeyDown={(e: FieldKeyEvent & FieldEvent) => {
          // The keys are the field's: neither the list nor the dialog around it does something
          e.stopPropagation();
          if (isComposing(e) || (e.key !== 'Enter' && e.key !== 'Escape')) return;
          e.preventDefault();
          end(e.key === 'Enter' ? inputOf(e)?.value : undefined, true);
        }}
        onBlur={(e: FieldEvent) => end(inputOf(e)?.value, false)}
      />
    </span>
  );
}
