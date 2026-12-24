/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CheckIcon, CopyIcon } from '#icons';
import type { ReactNode } from '#jsx';

import { Button } from '../button';
import { Icon } from '../icon';
import type { CopyError, CopyImage, CopyText } from './clipboard';
import { useWords } from './context';
import { useCopy } from './useCopy';
import type { Words } from './words';

import s from './device.module.css';

const copyWords = (words: Words): Record<CopyError, string> => ({
  denied: words.copyDenied,
  unsupported: words.copyUnsupported,
  failed: words.copyFailed,
});

export type CopyButtonProps = {
  /** The text that is copied, or a function that makes it once the button is pressed. */
  text?: CopyText;
  /** The picture that is copied: a file, an address, or a function that makes the file. It is copied as a PNG. With `text` too, the place it is pasted into takes the one it can show. */
  image?: CopyImage;
  /** Else `Copy`. */
  label?: string;
  /** Shown, and said, once it is done: `Copied`. */
  copiedLabel?: string;
  /** Told when it is on the clipboard. */
  onCopy?: () => void;
  /** Told what the browser said when nothing was copied, and what that means: `denied`, `unsupported` or `failed`. The words are shown here already. */
  onError?: (error: unknown, reason: CopyError) => void;
  /** Other words for the reasons: `{ unsupported: 'Select the address and copy it.' }`. */
  errors?: Partial<Record<CopyError, ReactNode>>;
};

/** Copies a text or a picture, and says that it did, or why it could not. */
export function CopyButton(props: CopyButtonProps) {
  const { text, image, label, copiedLabel, onCopy, onError, errors } = props;
  const words = useWords();
  const { state, error, copy } = useCopy({ onCopy, onError });
  const isCopied = state === 'copied';
  return (
    <span className={s['device']}>
      <Button
        // A text is there at once: nothing turns for it
        busy={state === 'copying' && image !== undefined}
        onClick={() => copy({ text, image })}
      >
        <Icon name={isCopied ? CheckIcon : CopyIcon} />
        {label ?? words.copy}
      </Button>
      {/* The name of the button stays: what changes in it is not read for sure */}
      <span className={s['said']} role="status">
        {isCopied ? (copiedLabel ?? words.copied) : null}
      </span>
      {error === undefined ? null : (
        <span className={s['error']} role="alert">
          {errors?.[error] ?? copyWords(words)[error]}
        </span>
      )}
    </span>
  );
}
