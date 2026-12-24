/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { PencilIcon } from '#icons';
import { useEffect, useId, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { TextField } from '../field';
import { Icon } from '../icon';
import { lookOf, type LookProps } from '../look';
import { useWords } from './context';
import { inputOf, type FieldEvent, type FieldKeyEvent } from './input';
import { isShown } from './moreParts';
import { Spinner } from './progress';

import s from './inlineEdit.module.css';

export type InlineEditProps = LookProps & {
  /** What the text is, for screen readers: `Title`. */
  label: string;
  value: string;
  /** Told the new text on Enter and when the focus leaves the field. Not on Escape, nor when nothing changed. */
  onSave: (value: string) => void;
  /** Shown while there is no text: `Add a title`. */
  placeholder?: string;
  /** The name of the button that starts it: `(label) => "Edit " + label`. */
  editLabel?: (label: string) => string;
  /** The new text is being saved: it shows already, and cannot be changed until that is over. */
  busy?: boolean;
  /**
   * Why it could not be saved, for the user. `value` shows again, and the field starts with the text
   * that was not saved.
   */
  error?: ReactNode;
};

/**
 * Text that turns into a field where it stands: a title, a name in a row. A press or Enter starts,
 * Enter or leaving the field saves, Escape takes the old text back.
 */
export function InlineEdit({
  label,
  value,
  onSave,
  placeholder = '',
  editLabel,
  busy = false,
  error,
  ...look
}: InlineEditProps) {
  const words = useWords();
  const errorId = useId();
  const [isEditing, setIsEditing] = useState(false);
  /** What was told last: it shows while it is saved, and is there again when that failed. */
  const [told, setTold] = useState<string | undefined>(undefined);
  /** The user left it as it was after an error, which says nothing to them any more. */
  const [isGivenUp, setIsGivenUp] = useState(false);
  const hasError = isShown(error) && !busy && !isGivenUp;
  const first = hasError ? (told ?? value) : value;
  const rootRef = useRef<HTMLSpanElement>(null);
  /** Where the focus goes once the other of the two is drawn. */
  const focusRef = useRef<'field' | 'button' | undefined>(undefined);
  useEffect(() => {
    // An effect may run late, after the next press: only once what gets the focus is drawn
    const to = focusRef.current;
    const target = rootRef.current?.querySelector(to === 'field' ? 'input' : 'button');
    if (to === undefined || target === undefined || target === null) return;
    focusRef.current = undefined;
    if (target instanceof HTMLInputElement) {
      // Set here: hono/jsx writes no `defaultValue`
      target.value = first;
      target.select();
    }
    target.focus();
  }, [isEditing, first]);
  const end = (next: string | undefined, to?: 'button'): void => {
    // Taking the field away makes it lose the focus, which would end it a second time
    if (!isEditing || focusRef.current === 'button') return;
    focusRef.current = to;
    setIsEditing(false);
    if (next === undefined || next === value) {
      if (hasError) setIsGivenUp(true);
      return;
    }
    setIsGivenUp(false);
    setTold(next);
    onSave(next);
  };
  const now = busy ? (told ?? value) : value;
  const shown = now === '' ? placeholder : now;
  const edit = (editLabel ?? words.edit)(label);
  return (
    <span ref={rootRef} {...lookOf(s['inline-edit'], look)}>
      {isEditing ? (
        <TextField
          aria-label={label}
          aria-describedby={hasError ? errorId : undefined}
          invalid={hasError}
          className={s['field']}
          onKeyDown={(e: FieldKeyEvent & FieldEvent) => {
            if (e.key !== 'Enter' && e.key !== 'Escape') return;
            // Not also the form or the dialog around it
            e.preventDefault();
            e.stopPropagation();
            end(e.key === 'Enter' ? inputOf(e)?.value : undefined, 'button');
          }}
          onBlur={(e: FieldEvent) => end(inputOf(e)?.value)}
        />
      ) : (
        <button
          type="button"
          className={cx(s['text'], now === '' && s['is-empty'], busy && s['is-busy'])}
          aria-label={shown === '' ? edit : `${shown}, ${edit}`}
          aria-describedby={hasError ? errorId : undefined}
          aria-busy={busy ? 'true' : undefined}
          aria-disabled={busy ? 'true' : undefined}
          onClick={() => {
            if (busy) return;
            focusRef.current = 'field';
            setIsEditing(true);
          }}
        >
          <span className={s['words']}>{shown}</span>
          {busy ? <Spinner size="s" /> : <Icon name={PencilIcon} />}
        </button>
      )}
      <span id={errorId} className={s['error']} role="alert">
        {hasError ? error : null}
      </span>
    </span>
  );
}
