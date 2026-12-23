/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ArrowUpIcon, CloseIcon, PaperclipIcon, StopIcon } from '#icons';
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { Icon } from '../icon';
import { lookOf, type LookProps } from '../look';
import { accepts } from './accepts';
import { sendKeyOf, sends, typesOnScreen, type KeyOf, type SendOn } from './chatKeys';
import { useWords } from './context';

import s from './chatInput.module.css';

export type ChatInputProps = Omit<LookProps, 'size'> & {
  /** What the field is, for screen readers: `Message`. */
  label: string;
  placeholder?: string;
  /**
   * Told the text, without the space around it, on Enter and on the button. The field is emptied.
   * Not told for an empty text, unless there are `attachments`.
   */
  onSend: (text: string) => void;
  /** The text, where the app keeps it: for a draft, or to fill it from a suggestion. */
  value?: string;
  /** Told every change of the text. With `value`, also the empty text after a message is sent. */
  onChange?: (value: string) => void;
  /** A reply is coming in: nothing is sent, and with `onStop` the button stops the reply. */
  busy?: boolean;
  onStop?: () => void;
  disabled?: boolean;
  /**
   * `enter`: Enter sends and Shift+Enter is a new line. `mod-enter`: Enter is a new line and Ctrl or ⌘
   * with Enter sends, for long texts. On a phone Enter is always a new line.
   */
  sendOn?: SendOn;
  /** Told the files that are chosen with the button, pasted or dropped. With it, the button shows. */
  onFiles?: (files: File[]) => void;
  /** The kinds of files, as in HTML: `image/*,.pdf`. */
  accept?: string;
  /** What is attached and not yet sent, above the field: `ChatAttachment`s. */
  attachments?: ReactNode;
  /** More buttons beside the one for files: a microphone, a menu. */
  tools?: ReactNode;
  /** The names of the buttons: `Send`, `Stop`, `Attach files`. */
  sendLabel?: string;
  stopLabel?: string;
  attachLabel?: string;
};

/** What is used of the events, which each framework types in its own way. */
type Stoppable = { preventDefault: () => void };
type PasteOf = Stoppable & { clipboardData: DataTransfer | null };
type DropOf = Stoppable & { dataTransfer: DataTransfer | null };
const hasFiles = (data: DataTransfer | null): boolean => data?.types.includes('Files') === true;

/** As high as its text, up to the most that the styles allow. */
function fit(field: HTMLTextAreaElement | null): void {
  if (field === null) return;
  field.style.height = 'auto';
  field.style.height = `${String(field.scrollHeight)}px`;
}

/**
 * The field of a chat: it grows with the text, Enter sends, and the Enter that ends a conversion of
 * Japanese or Chinese does not. While a reply comes in, the button to send becomes the one to stop.
 */
export function ChatInput({
  label,
  placeholder,
  onSend,
  value,
  onChange,
  busy = false,
  onStop,
  disabled = false,
  sendOn = 'enter',
  onFiles,
  accept = '',
  attachments,
  tools,
  sendLabel,
  stopLabel,
  attachLabel,
  ...look
}: ChatInputProps) {
  const words = useWords();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);
  const [isEmpty, setIsEmpty] = useState((value ?? '').trim() === '');
  const [isOver, setIsOver] = useState(false);
  useEffect(() => {
    // Set here: the frameworks do not agree on how the attribute is written
    fieldRef.current?.setAttribute('enterkeyhint', sendOn === 'enter' ? 'send' : 'enter');
  }, [sendOn]);
  useEffect(() => {
    const field = fieldRef.current;
    if (field === null) return;
    // Set here: hono/jsx writes the value of a textarea only as its first text
    if (value !== undefined && field.value !== value) field.value = value;
    setIsEmpty(field.value.trim() === '');
    fit(field);
  }, [value]);
  const hasAttachments = attachments !== undefined && attachments !== null && attachments !== false;
  const canSend = !disabled && !busy && (!isEmpty || hasAttachments);
  const isStop = busy && onStop !== undefined;
  const heard = (): void => {
    const field = fieldRef.current;
    if (field === null) return;
    setIsEmpty(field.value.trim() === '');
    fit(field);
    onChange?.(field.value);
  };
  const send = (): void => {
    const field = fieldRef.current;
    if (field === null || !canSend) return;
    const text = field.value.trim();
    field.value = '';
    heard();
    onSend(text);
  };
  const take = (list: FileList | undefined): void => {
    const files = [...(list ?? [])].filter((file) => accepts(file, accept));
    if (files.length > 0) onFiles?.(files);
  };
  const canAttach = onFiles !== undefined && !disabled;
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- 落とすのはマウスだけの近道。キーと読み上げは添付のボタンを使う
    <form
      {...lookOf(cx(s['chat-input'], isOver && s['is-over'], disabled && s['is-off']), look)}
      onSubmit={(e: Stoppable) => {
        e.preventDefault();
        if (isStop) onStop();
        else send();
      }}
      onDragOver={(e: DropOf) => {
        if (!canAttach || !hasFiles(e.dataTransfer)) return;
        e.preventDefault(); // else the browser does not let it be dropped
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(e: DropOf) => {
        if (!hasFiles(e.dataTransfer)) return;
        e.preventDefault(); // else the browser leaves the page to open the file
        setIsOver(false);
        if (canAttach) take(e.dataTransfer?.files);
      }}
    >
      {hasAttachments ? (
        <div className={s['attached']} role="group" aria-label={words.attached}>
          {attachments}
        </div>
      ) : null}
      <div className={s['row']}>
        {onFiles === undefined ? null : (
          <>
            <input
              ref={filesRef}
              type="file"
              hidden
              multiple
              accept={accept === '' ? undefined : accept}
              tabIndex={-1}
              aria-hidden="true"
              onChange={() => {
                const input = filesRef.current;
                take(input?.files ?? undefined);
                if (input !== null) input.value = ''; // so that the same file can be chosen again
              }}
            />
            <IconButton
              icon={<PaperclipIcon />}
              label={attachLabel ?? words.attach}
              disabled={disabled}
              onClick={() => filesRef.current?.click()}
            />
          </>
        )}
        {tools}
        <textarea
          ref={fieldRef}
          className={s['field']}
          rows={1}
          aria-label={label}
          placeholder={placeholder}
          disabled={disabled}
          onInput={heard}
          onKeyDown={(e: KeyOf & Stoppable) => {
            if (!sends(sendKeyOf(e), sendOn, typesOnScreen())) return;
            e.preventDefault();
            send();
          }}
          onPaste={(e: PasteOf) => {
            if (!canAttach || !hasFiles(e.clipboardData)) return;
            e.preventDefault(); // else the name of the file is typed
            take(e.clipboardData?.files);
          }}
        />
        <span className={s['ring']} />
        <button
          type="submit"
          className={cx(s['send'], isStop && s['is-stop'])}
          title={isStop ? (stopLabel ?? words.stop) : (sendLabel ?? words.send)}
          aria-label={isStop ? (stopLabel ?? words.stop) : (sendLabel ?? words.send)}
          // Not `disabled`: it keeps the focus when the text is sent with it
          aria-disabled={isStop || canSend ? undefined : 'true'}
        >
          <Icon name={isStop ? StopIcon : ArrowUpIcon} />
        </button>
      </div>
    </form>
  );
}

export type ChatAttachmentProps = {
  /** The name of the file. */
  name: string;
  /** More about it: the size, or that it is still on its way. */
  detail?: ReactNode;
  /** A small picture of it. Without one, a paperclip shows. */
  src?: string;
  /** With it, a button takes the file away: before the message is sent. */
  onRemove?: () => void;
  /** A link to open or to save it: in a message that was sent. */
  href?: string;
};

/** A file that goes with a message: in the field before it is sent, and in the message after. */
export function ChatAttachment({ name, detail, src, onRemove, href }: ChatAttachmentProps) {
  const words = useWords();
  const title =
    href === undefined ? (
      <span className={s['file-name']}>{name}</span>
    ) : (
      <a className={s['file-name']} href={href}>
        {name}
      </a>
    );
  return (
    <span className={s['file']}>
      {src === undefined ? (
        <span className={s['file-icon']}>
          <Icon name={PaperclipIcon} />
        </span>
      ) : (
        <img className={s['file-icon']} src={src} alt="" />
      )}
      <span className={s['file-text']}>
        {title}
        {detail === undefined ? null : <span className={s['file-detail']}>{detail}</span>}
      </span>
      {onRemove === undefined ? null : (
        <IconButton icon={<CloseIcon />} label={words.remove(name)} onClick={onRemove} />
      )}
    </span>
  );
}
