/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The line at the end of a rule to add a property with, or several from the clipboard. */
import { useLayoutEffect, useRef, useState } from '#preact';

import { t } from '../../../client/i18n';
import type { ElementsAction } from '../shared';
import { CodeField } from './codeField';
import { isValid } from './declarations';
import { splitOutside } from './specificity';
import { propertyNames, valuesFor } from './suggest';

import s from './elements.module.css';

/** `a: b; c: d`, as copied from a file. */
const pastedLines = (text: string): [prop: string, value: string][] =>
  splitOutside(text.replaceAll(/\/\*[\s\S]*?\*\//gu, ''), ';').flatMap((line) => {
    const colon = line.indexOf(':');
    return colon === -1 ? [] : [[line.slice(0, colon).trim(), line.slice(colon + 1).trim()]];
  });

export function NewLine({
  rule,
  variables,
  act,
  done,
}: {
  rule: string;
  variables: string[];
  act: (action: ElementsAction) => void;
  done: () => void;
}) {
  const [prop, setProp] = useState('');
  const [value, setValue] = useState('');
  const nameField = useRef<HTMLInputElement>(null);
  const valueField = useRef<HTMLInputElement>(null);
  /** On to the next line: leaving the field does not end the adding. */
  const goesOnRef = useRef(false);
  useLayoutEffect(() => nameField.current?.focus(), []);
  const isKnown = prop.startsWith('--') || propertyNames().includes(prop);
  const add = (): boolean => {
    if (!isKnown || !isValid(prop, value)) return false;
    act({ type: 'setStyle', rule, prop, value });
    return true;
  };
  return (
    <li class={s['line']}>
      <CodeField
        label={t('Property')}
        value={prop}
        options={propertyNames}
        invalid={false}
        field={nameField}
        onInput={(next) => setProp(next.trim().toLowerCase())}
        onPaste={(e) => {
          const lines = pastedLines(e.clipboardData?.getData('text') ?? '');
          if (lines.length === 0) return;
          e.preventDefault();
          lines.forEach(([name, given]) => {
            act({ type: 'setStyle', rule, prop: name, value: given });
          });
          done();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') done();
          if ((e.key !== 'Enter' && e.key !== ':') || prop === '') return;
          e.preventDefault();
          valueField.current?.focus();
        }}
      />
      :{' '}
      <CodeField
        label={t('Value')}
        value={value}
        options={() => valuesFor(prop, variables)}
        invalid={value !== '' && !(isKnown && isValid(prop, value))}
        field={valueField}
        onInput={setValue}
        onKeyDown={(e) => {
          if (e.key === 'Escape') done();
          if (e.key !== 'Enter' || !add()) return;
          setProp('');
          setValue('');
          goesOnRef.current = true;
          nameField.current?.focus();
        }}
        onBlur={() => {
          if (!goesOnRef.current && add()) done();
          goesOnRef.current = false;
        }}
      />
    </li>
  );
}
