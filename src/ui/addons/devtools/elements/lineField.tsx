/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** A part of a line of HTML while it is written in. */
import { useLayoutEffect, useRef, useState } from '#preact';

import { CodeField } from './codeField';

/** Where to go from here: nowhere, back to the line, or on to the part before or after. */
export type Leave = 'blur' | 'stay' | 'next' | 'previous';

const NONE = (): string[] => [];

const leaveBy = (e: KeyboardEvent): Leave | undefined => {
  if (e.key === 'Enter') return 'stay';
  if (e.key !== 'Tab') return undefined;
  return e.shiftKey ? 'previous' : 'next';
};

export function LineField({
  label,
  value,
  write,
  commit,
  leave,
}: {
  label: string;
  value: string;
  /** While typing. Without it, only what is there in the end counts. */
  write?: ((value: string) => void) | undefined;
  /** In the end, when something was typed. */
  commit: (value: string) => void;
  leave: (how: Leave) => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string>();
  /** What is there after Escape. */
  const firstRef = useRef(value);
  const doneRef = useRef(false);
  useLayoutEffect(() => field.current?.focus(), []);
  const end = (how: Leave): void => {
    // The field also loses the focus because it goes
    if (doneRef.current) return;
    doneRef.current = true;
    // The rest was written while it was typed
    if (draft !== undefined && (write === undefined || draft === '')) commit(draft);
    leave(how);
  };
  return (
    <CodeField
      label={label}
      value={draft ?? value}
      options={NONE}
      invalid={false}
      field={field}
      onInput={(next, composing) => {
        setDraft(next);
        // An emptied one is mostly on its way to other words
        if (!composing && next !== '') write?.(next);
      }}
      onBlur={() => end('blur')}
      onKeyDown={(e) => {
        const how = leaveBy(e);
        if (how !== undefined) {
          e.preventDefault();
          end(how);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          doneRef.current = true;
          if (draft !== undefined) write?.(firstRef.current);
          leave('stay');
        }
      }}
    />
  );
}
