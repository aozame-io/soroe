/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useId, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';

import s from './fieldset.module.css';

export type FieldsetProps = {
  /** What the fields have in common, or the question that the choices answer. */
  legend: ReactNode;
  hint?: ReactNode;
  /** What is wrong with them together. For one field, use the `error` of its `FormField`. */
  error?: ReactNode;
  /** Turns all of them off. */
  disabled?: boolean;
  children: ReactNode;
};

const isShown = (text: ReactNode): boolean =>
  text !== undefined && text !== null && text !== false && text !== '';

/** Fields that belong together, under a name that screen readers say with each of them. */
export function Fieldset({ legend, hint, error, disabled = false, children }: FieldsetProps) {
  const id = useId();
  const hasHint = isShown(hint);
  return (
    <fieldset
      className={s['fieldset']}
      disabled={disabled}
      aria-describedby={cx(hasHint && `${id}-hint`, isShown(error) && `${id}-error`)}
    >
      <legend className={s['legend']}>{legend}</legend>
      {hasHint ? (
        <p className={s['note']} id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
      {children}
      {/* Always there, so that a screen reader reads the error when it appears */}
      <div className={cx(s['note'], s['is-error'])} id={`${id}-error`} aria-live="polite">
        {error}
      </div>
    </fieldset>
  );
}
