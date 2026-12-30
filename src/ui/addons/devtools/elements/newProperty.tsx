/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The two fields to add a property with, or several from the clipboard. */
import { type ComponentChildren, useLayoutEffect, useRef, useState } from '#preact';

import { t } from '../../../common/i18n';
import type { ElementsAction } from '../shared';
import { CodeField } from './codeField';
import { isValid } from './declarations';
import { splitOutside } from './specificity';
import { propertyNames, valuesFor } from './suggest';

/** `a: b; c: d`, as copied from a file. */
const pastedLines = (text: string): [prop: string, value: string][] =>
  splitOutside(text.replaceAll(/\/\*[\s\S]*?\*\//gu, ''), ';').flatMap((line) => {
    const colon = line.indexOf(':');
    return colon === -1 ? [] : [[line.slice(0, colon).trim(), line.slice(colon + 1).trim()]];
  });

/** `children` puts the two in a line or in a row. */
export function NewProperty({
  rule,
  variables,
  act,
  done,
  children,
}: {
  rule: string;
  variables: string[];
  act: (action: ElementsAction) => void;
  done: () => void;
  children: (name: ComponentChildren, value: ComponentChildren) => ComponentChildren;
}) {
  const [prop, setProp] = useState('');
  const [value, setValue] = useState('');
  const nameField = useRef<HTMLInputElement>(null);
  const valueField = useRef<HTMLInputElement>(null);
  /** Enter and Esc have said what becomes of it: leaving the field then says nothing. */
  const saidRef = useRef(false);
  useLayoutEffect(() => nameField.current?.focus(), []);
  const isKnown = prop.startsWith('--') || propertyNames().includes(prop);
  const add = (): boolean => {
    if (!isKnown || !isValid(prop, value)) return false;
    act({ type: 'setStyle', rule, prop, value });
    return true;
  };
  return (
    <>
      {children(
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
        />,
        <CodeField
          label={t('Value')}
          value={value}
          options={() => valuesFor(prop, variables)}
          invalid={value !== '' && !(isKnown && isValid(prop, value))}
          field={valueField}
          onInput={setValue}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              saidRef.current = true;
              done();
            }
            if (e.key !== 'Enter' || !add()) return;
            setProp('');
            setValue('');
            saidRef.current = true;
            nameField.current?.focus();
          }}
          onBlur={() => {
            if (!saidRef.current && add()) done();
            saidRef.current = false;
          }}
        />,
      )}
    </>
  );
}
