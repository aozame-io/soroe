/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronLeftIcon, ChevronRightIcon, ThumbsDownIcon, ThumbsUpIcon } from '#icons';
import { useEffect, useRef, useState, type ReactElement } from '#jsx';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { Button, IconButton } from '../button';
import { sendKeyOf, sends, type KeyOf } from './chatKeys';
import { useWords } from './context';
import { VisuallyHidden } from './layout';

import s from './chatReply.module.css';

export type ChatBranchProps = {
  /** Which version shows, from 0. */
  index: number;
  /** How many there are. With one, nothing is drawn. */
  count: number;
  /** Told the version to show. */
  onChange: (index: number) => void;
  /** What they are, for screen readers, in place of `Versions of this reply`. */
  label?: string;
};

/**
 * Goes through the versions of one message: the replies an assistant wrote when it was asked
 * again, or the texts of a question that was edited. For the `actions` of a `ChatMessage`.
 */
export function ChatBranch({ index, count, onChange, label }: ChatBranchProps) {
  const words = useWords();
  if (count < 2) return null;
  // At an end a button stays where it is and keeps the focus; it only does nothing
  const step = (to: number, name: string, icon: ReactElement) => {
    const isOff = to < 0 || to >= count;
    return (
      <IconButton
        icon={icon}
        label={name}
        size="s"
        aria-disabled={isOff ? 'true' : undefined}
        onClick={() => {
          if (!isOff) onChange(to);
        }}
      />
    );
  };
  return (
    <div className={s['branch']} role="group" aria-label={label ?? words.replyVersions}>
      {step(index - 1, words.previousVersion, <ChevronLeftIcon />)}
      <span className={s['place']}>
        <span aria-hidden="true">
          {index + 1} / {count}
        </span>
        <VisuallyHidden status>{words.outOf(index + 1, count)}</VisuallyHidden>
      </span>
      {step(index + 1, words.nextVersion, <ChevronRightIcon />)}
    </div>
  );
}

export type ChatRating = 'good' | 'bad';

export type ChatFeedbackProps = {
  /** What the person chose, if anything. */
  value?: ChatRating | undefined;
  /** Told the choice. Pressing the chosen one again takes it back: `undefined`. */
  onChange: (value: ChatRating | undefined) => void;
  goodLabel?: string;
  badLabel?: string;
};

/** Whether a reply was good or bad, as two buttons. For the `actions` of a `ChatMessage`. */
export function ChatFeedback({ value, onChange, goodLabel, badLabel }: ChatFeedbackProps) {
  const words = useWords();
  const one = (rating: ChatRating, name: string, icon: ReactElement) => (
    <IconButton
      icon={icon}
      label={name}
      size="s"
      className={cx(value === rating && s['is-chosen'])}
      aria-pressed={ariaBool(value === rating)}
      onClick={() => onChange(value === rating ? undefined : rating)}
    />
  );
  return (
    <span className={s['rating']}>
      {one('good', goodLabel ?? words.goodReply, <ThumbsUpIcon />)}
      {one('bad', badLabel ?? words.badReply, <ThumbsDownIcon />)}
    </span>
  );
}

export type ChatEditProps = {
  /** What the field is, for screen readers: `Edit message`. */
  label: string;
  /** The text as it was sent. */
  value: string;
  /** Told the new text, without the space around it. Not told for an empty one. */
  onSave: (text: string) => void;
  /** Told on the button and on Escape. */
  onCancel: () => void;
  /** The names of the buttons, in place of `Send` and `Cancel`. */
  saveLabel?: string;
  cancelLabel?: string;
};

/**
 * A message of the person, open for changes, in the place of the message. Ctrl or ⌘ with Enter
 * sends it and Escape leaves it as it was. The focus starts in the field.
 */
export function ChatEdit({
  label,
  value,
  onSave,
  onCancel,
  saveLabel,
  cancelLabel,
}: ChatEditProps) {
  const words = useWords();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(value);
  useEffect(() => {
    const field = fieldRef.current;
    if (field === null) return;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }, []);
  const save = (): void => {
    const said = text.trim();
    if (said !== '') onSave(said);
  };
  const onKeyDown = (e: KeyOf & { preventDefault: () => void }): void => {
    const key = sendKeyOf(e);
    if (key.key === 'Escape' && !key.isComposing) {
      e.preventDefault();
      onCancel();
    } else if (sends(key, 'mod-enter', false)) {
      e.preventDefault();
      save();
    }
  };
  return (
    <div className={s['edit']}>
      <textarea
        ref={fieldRef}
        className={s['field']}
        aria-label={label}
        rows={3}
        value={text}
        onInput={() => setText(fieldRef.current?.value ?? '')}
        onKeyDown={onKeyDown}
      />
      <div className={s['buttons']}>
        <Button size="s" onClick={onCancel}>
          {cancelLabel ?? words.cancel}
        </Button>
        <Button
          tone="primary"
          size="s"
          aria-disabled={text.trim() === '' ? 'true' : undefined}
          onClick={save}
        >
          {saveLabel ?? words.send}
        </Button>
      </div>
    </div>
  );
}
