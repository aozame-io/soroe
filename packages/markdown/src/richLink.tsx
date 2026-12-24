/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { Button, TextField } from '#soroe-ui';

import type { RichTextEditorWords } from './editorWords';
import { isComposing, type FieldKeyEvent } from './field';

import s from './richTextEditor.module.css';

type RichLinkProps = {
  id: string;
  words: RichTextEditorWords;
  address: string;
  /** The address cannot be that of a link. */
  isWrong: boolean;
  /** There is a link at the caret, which can be taken away. */
  hasLink: boolean;
  onType: (address: string) => void;
  onApply: () => void;
  onRemove: () => void;
  onClose: () => void;
};

/** Where the address of a link is typed: Enter applies it, Escape goes back to the text. */
export function RichLink({
  id,
  words,
  address,
  isWrong,
  hasLink,
  onType,
  onApply,
  onRemove,
  onClose,
}: RichLinkProps) {
  const onKey = (e: FieldKeyEvent): void => {
    // Enter that ends a composition is not the one that applies
    if (isComposing(e)) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      onApply();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };
  return (
    <div className={s['link-row']} role="group" aria-label={words.link}>
      <div className={s['address']}>
        <TextField
          id={id}
          type="url"
          aria-label={words.linkAddress}
          placeholder="https://"
          value={address}
          invalid={isWrong}
          onInput={(e: { currentTarget: HTMLInputElement }) => onType(e.currentTarget.value)}
          onKeyDown={onKey}
        />
      </div>
      <Button type="button" onClick={onApply}>
        {words.apply}
      </Button>
      {hasLink ? (
        <Button type="button" onClick={onRemove}>
          {words.removeLink}
        </Button>
      ) : null}
      <Button type="button" onClick={onClose}>
        {words.cancel}
      </Button>
    </div>
  );
}
