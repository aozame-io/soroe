/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useLayoutEffect, useRef, useState } from '#jsx';

import { Button } from '../button';
import { sendKeyOf, sends, type KeyOf } from './chatKeys';
import { ChatMentions, type MentionPerson } from './chatMentions';
import { useWords } from './context';
import { useSaving } from './saving';

import s from './comments.module.css';

type CommentFieldProps = {
  /** What the field is, for screen readers, and what it says while it is empty. */
  label: string;
  /** The text to start from. */
  value?: string;
  sendLabel: string;
  /** Told the text, without the space around it. The field is emptied once this went well. */
  onSend: (text: string) => unknown;
  onSent?: () => void;
  /** Without it there is no such button. */
  onCancel?: (() => void) | undefined;
  /** Takes the keyboard when it appears, and again whenever this is another object. */
  focus?: unknown;
  people?: readonly MentionPerson[] | undefined;
};

/** The field of a comment: Ctrl or ⌘ with Enter sends. What was written stays until it is saved. */
export function CommentField(props: CommentFieldProps) {
  const { label, value = '', sendLabel, onSend, onSent, onCancel, focus, people } = props;
  const words = useWords();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [isEmpty, setIsEmpty] = useState(value.trim() === '');
  const saving = useSaving();
  const firstRef = useRef(value);
  // Before anybody can write in it: an effect that comes a frame later would wipe the first letter
  useLayoutEffect(() => {
    // Set here: the frameworks do not agree on how the first text of a textarea is written
    if (fieldRef.current !== null) fieldRef.current.value = firstRef.current;
  }, []);
  useEffect(() => {
    const field = fieldRef.current;
    if (focus === undefined || field === null) return;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }, [focus]);
  const send = (): void => {
    const field = fieldRef.current;
    const text = field?.value.trim() ?? '';
    if (field === null || text === '') return;
    saving.run(
      () => onSend(text),
      () => {
        field.value = '';
        setIsEmpty(true);
        onSent?.();
      },
    );
  };
  const onKeyDown = (e: KeyOf & { preventDefault: () => void; stopPropagation: () => void }) => {
    const key = sendKeyOf(e);
    if (sends(key, 'mod-enter', false)) {
      e.preventDefault();
      send();
      return;
    }
    if (key.key !== 'Escape' || key.isComposing || onCancel === undefined) return;
    // Written text is not lost to one key: then only the button gives it up
    e.stopPropagation();
    e.preventDefault();
    if ((fieldRef.current?.value ?? '').trim() === value.trim()) onCancel();
  };
  const field = (
    <textarea
      ref={fieldRef}
      className={s['field']}
      aria-label={label}
      placeholder={label}
      rows={2}
      readOnly={saving.isBusy}
      onInput={() => setIsEmpty((fieldRef.current?.value ?? '').trim() === '')}
      onKeyDown={onKeyDown}
    />
  );
  return (
    <div className={s['write']}>
      {people === undefined || people.length === 0 ? (
        field
      ) : (
        <ChatMentions label={words.commentPeople} people={people}>
          {field}
        </ChatMentions>
      )}
      <div className={s['failed']} role="alert">
        {saving.hasFailed ? words.commentFailed : null}
      </div>
      {isEmpty && onCancel === undefined ? null : (
        <div className={s['buttons']}>
          {onCancel === undefined ? null : (
            <Button size="s" onClick={onCancel} disabled={saving.isBusy}>
              {words.cancel}
            </Button>
          )}
          <Button
            tone="primary"
            size="s"
            busy={saving.isBusy}
            aria-disabled={isEmpty ? 'true' : undefined}
            onClick={send}
          >
            {sendLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
