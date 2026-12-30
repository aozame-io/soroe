/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The HTML of a whole element, written in the place of its lines. */
import { useLayoutEffect, useRef, useState } from '#preact';
import { Muted, TextArea } from '#ui/jsx';

import { t } from '../../../common/i18n';
import { isWhole } from './htmlParts';

import s from './elements.module.css';

export function HtmlEditor({
  html,
  write,
  close,
}: {
  html: string;
  write: (html: string) => void;
  close: () => void;
}) {
  const [text, setText] = useState(html);
  /** What the page has. */
  const [written, setWritten] = useState(html);
  const doneRef = useRef(false);
  const field = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => field.current?.focus(), []);
  const send = (next: string): void => {
    if (next === written) return;
    setWritten(next);
    write(next);
  };
  const end = (next: string | undefined): void => {
    if (doneRef.current) return;
    doneRef.current = true;
    if (next !== undefined) send(next);
    close();
  };
  const waits = text !== written;
  return (
    <span class={s['editor']} data-writing="">
      <TextArea
        ref={field}
        aria-label="HTML"
        code
        grows
        rows={3}
        value={text}
        spellcheck={false}
        onInput={(e) => {
          const { value } = e.currentTarget;
          setText(value);
          if (!e.isComposing && isWhole(value)) send(value);
        }}
        // Preact would listen for "CompositionEnd" otherwise: browsers have no `oncompositionend` to go by
        {...{
          oncompositionend: () => {
            const { value } = field.current ?? { value: '' };
            if (isWhole(value)) send(value);
            setText(value);
          },
        }}
        onBlur={() => {
          // Half a tag stays, to go on with
          if (!waits) end(undefined);
        }}
        onKeyDown={(e) => {
          // The keys of the catalog and of the tree do not fire while writing
          e.stopPropagation();
          if (e.isComposing) return;
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            end(text);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            end(html);
          }
        }}
      />
      <Muted>
        {waits
          ? t('Not on the page yet: a tag is not finished. {keys} writes it as it is.', {
              keys: 'Ctrl/⌘ + Enter',
            })
          : t('Shows at once. Esc takes it back.')}
      </Muted>
    </span>
  );
}
