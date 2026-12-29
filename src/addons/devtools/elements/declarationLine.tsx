/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** A declaration of a rule. What is typed over its value shows on the canvas at once. */
import { useState } from '#preact';
import { UndoIcon } from '#ui/icons';
import { IconButton } from '#ui/jsx';

import { t } from '../../../client/i18n';
import type { Declaration, ElementsAction } from '../shared';
import { CodeField } from './codeField';
import { isValid } from './declarations';
import { stepNumber, valuesFor } from './suggest';

import s from './elements.module.css';

/** How far an arrow key goes, as in the DevTools of browsers. */
function stepOf(e: KeyboardEvent): number {
  const size = e.shiftKey ? 10 : e.altKey ? 0.1 : 1;
  if (e.key === 'ArrowUp') return size;
  return e.key === 'ArrowDown' ? -size : 0;
}

export function DeclarationLine({
  rule,
  line,
  variables,
  act,
}: {
  rule: string;
  line: Declaration;
  variables: string[];
  act: (action: ElementsAction) => void;
}) {
  const { prop, value, over, edit } = line;
  /** What is typed, while it is: it need not be a value yet. */
  const [draft, setDraft] = useState<string>();
  const [first, setFirst] = useState(value);
  const shown = draft ?? value;
  const write = (next: string): void => {
    if (draft === undefined) setFirst(value);
    setDraft(next);
    if (isValid(prop, next)) act({ type: 'setStyle', rule, prop, value: next });
  };
  return (
    <li
      class={s['line']}
      data-over={over || undefined}
      data-edited={edit !== undefined || undefined}
    >
      <span class={s['prop']}>{prop}</span>:{' '}
      <CodeField
        label={prop}
        value={shown}
        options={() => valuesFor(prop, variables)}
        invalid={draft !== undefined && !isValid(prop, draft)}
        onInput={write}
        onBlur={() => {
          // An emptied field is how to say: as it was
          if (draft?.trim() === '' && edit !== undefined) act({ type: 'undo', edit });
          setDraft(undefined);
        }}
        onKeyDown={(e, input) => {
          if (e.key === 'Enter') input.blur();
          if (e.key === 'Escape') {
            if (draft !== undefined) act({ type: 'setStyle', rule, prop, value: first });
            setDraft(undefined);
            e.preventDefault();
          }
          const step = stepOf(e);
          const next = step === 0 ? undefined : stepNumber(shown, input.selectionStart ?? 0, step);
          if (next === undefined) return;
          e.preventDefault();
          write(next.value);
          input.value = next.value;
          input.setSelectionRange(next.start, next.end);
        }}
      />
      {edit === undefined ? null : (
        <span class={s['undo']}>
          <IconButton
            icon={<UndoIcon />}
            label={t('Undo the change of {name}', { name: prop })}
            onClick={() => act({ type: 'undo', edit })}
          />
        </span>
      )}
    </li>
  );
}
