/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { PencilIcon } from '#icons';
import { useEffect, useRef, useState } from '#jsx';

import { cx } from '../../src/dom';
import { TextField } from '../field';
import { Icon } from '../icon';
import { lookOf, type LookProps } from '../look';
import { useWords } from './context';
import { inputOf, type FieldEvent, type FieldKeyEvent } from './input';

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
  ...look
}: InlineEditProps) {
  const words = useWords();
  const [isEditing, setIsEditing] = useState(false);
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
      target.value = value;
      target.select();
    }
    target.focus();
  }, [isEditing, value]);
  const end = (next: string | undefined, to?: 'button'): void => {
    // Taking the field away makes it lose the focus, which would end it a second time
    if (!isEditing || focusRef.current === 'button') return;
    focusRef.current = to;
    setIsEditing(false);
    if (next !== undefined && next !== value) onSave(next);
  };
  const shown = value === '' ? placeholder : value;
  const edit = (editLabel ?? words.edit)(label);
  return (
    <span ref={rootRef} {...lookOf(s['inline-edit'], look)}>
      {isEditing ? (
        <TextField
          aria-label={label}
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
          className={cx(s['text'], value === '' && s['is-empty'])}
          aria-label={shown === '' ? edit : `${shown}, ${edit}`}
          onClick={() => {
            focusRef.current = 'field';
            setIsEditing(true);
          }}
        >
          <span className={s['words']}>{shown}</span>
          <Icon name={PencilIcon} />
        </button>
      )}
    </span>
  );
}
