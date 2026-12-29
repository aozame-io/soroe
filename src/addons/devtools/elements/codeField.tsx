/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** A place to write in the middle of a line of code. */
import { type RefObject, useId, useRef, useState } from '#preact';

import s from './elements.module.css';

/** In ms. */
const JUST_NOW = 20;

/** A field as wide as what is in it, with a list to choose from. */
export function CodeField({
  label,
  value,
  options,
  invalid,
  field,
  onInput,
  onKeyDown,
  onBlur,
  onPaste,
}: {
  label: string;
  value: string;
  options: () => string[];
  invalid: boolean;
  field?: RefObject<HTMLInputElement | null>;
  /** `composing`: the letters are still being turned into Japanese or Chinese words. */
  onInput: (value: string, composing: boolean) => void;
  onKeyDown?: (e: KeyboardEvent, input: HTMLInputElement) => void;
  onBlur?: () => void;
  onPaste?: (e: ClipboardEvent) => void;
}) {
  const list = useId();
  const [focused, setFocused] = useState(false);
  const composedAtRef = useRef(-JUST_NOW);
  return (
    <>
      {/* oxlint-disable-next-line react/forbid-elements -- コードの行の中で打つ欄。部品の枠や高さがあると、ルールの形に読めない */}
      <input
        class={s['field']}
        aria-label={label}
        aria-invalid={invalid}
        title={value}
        value={value}
        size={Math.max(4, value.length)}
        list={list}
        spellcheck={false}
        autocomplete="off"
        autocapitalize="off"
        ref={field ?? null}
        onFocus={(e) => {
          setFocused(true);
          e.currentTarget.select();
        }}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        onInput={(e) => onInput(e.currentTarget.value, e.isComposing)}
        // Preact would listen for "CompositionEnd" otherwise: browsers have no `oncompositionend` to go by
        {...{
          oncompositionend: (e: CompositionEvent) => {
            composedAtRef.current = e.timeStamp;
            if (e.target instanceof HTMLInputElement) onInput(e.target.value, false);
          },
        }}
        onKeyDown={(e) => {
          // The keys of the catalog do not fire while writing
          e.stopPropagation();
          // The Enter that ends a composition is not for the field. Safari sends it right after the end
          if (e.isComposing || e.timeStamp - composedAtRef.current < JUST_NOW) return;
          onKeyDown?.(e, e.currentTarget);
        }}
        onPaste={onPaste}
      />
      {/* Always there, if empty: Chrome 161 crashes when a list comes in while its field gets the focus */}
      <datalist id={list}>
        {focused
          ? options().map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))
          : null}
      </datalist>
    </>
  );
}
