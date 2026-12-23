/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronDownIcon, ChevronUpIcon, CloseIcon } from '#icons';
import { useEffect, useRef } from '#jsx';
import { ToolButton } from '#soroe-ui';

import type { Found } from './finder';
import type { PdfWords } from './words';

import s from './pdf.module.css';

/** How long typing has to pause before the file is searched, in ms: each search reads every page. */
const PAUSE = 150;

type FieldEvent = { currentTarget: EventTarget | null };
type KeyEvent = FieldEvent & { key: string; shiftKey: boolean; preventDefault: () => void };

export type FindBarProps = {
  words: PdfWords;
  found: Found;
  onFind: (query: string) => void;
  onStep: (by: 1 | -1) => void;
  onClose: () => void;
};

/** What the status beside the field says. */
function statusOf(words: PdfWords, found: Found): string {
  if (found.query.trim() === '') return '';
  if (found.count > 0) return words.matches(found.current, found.count);
  return found.searching ? words.searching : words.noMatches;
}

/**
 * The row that searches the file: a field, how many places were found, and buttons to go from one to the
 * next. It takes the keyboard when it appears; Enter goes on, Shift+Enter back, Escape closes it.
 */
export function FindBar({ words, found, onFind, onStep, onClose }: FindBarProps) {
  const fieldRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    fieldRef.current?.focus();
    return () => {
      clearTimeout(timerRef.current);
    };
  }, []);

  const typed = (event: FieldEvent): void => {
    const field = event.currentTarget;
    if (!(field instanceof HTMLInputElement)) return;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onFind(field.value);
    }, PAUSE);
  };
  const key = (event: KeyEvent): void => {
    if (event.key === 'Escape') onClose();
    else if (event.key === 'Enter') onStep(event.shiftKey ? -1 : 1);
    else return;
    event.preventDefault();
  };
  const none = found.count === 0;

  return (
    <div className={s['find']} role="search" aria-label={words.find}>
      <input
        ref={fieldRef}
        className={s['query']}
        type="search"
        autoComplete="off"
        aria-label={words.findField}
        placeholder={words.findField}
        onInput={typed}
        onKeyDown={key}
      />
      <span className={s['count']} role="status">
        {statusOf(words, found)}
      </span>
      <ToolButton
        icon={<ChevronUpIcon />}
        label={words.findPrevious}
        disabled={none}
        onClick={() => {
          onStep(-1);
        }}
      />
      <ToolButton
        icon={<ChevronDownIcon />}
        label={words.findNext}
        disabled={none}
        onClick={() => {
          onStep(1);
        }}
      />
      <ToolButton icon={<CloseIcon />} label={words.closeFind} onClick={onClose} />
    </div>
  );
}
