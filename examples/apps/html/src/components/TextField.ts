import { h, uid } from '../dom';

export type TextFieldProps = {
  label: string;
  name?: string | undefined;
  type?: 'text' | 'email' | 'password' | undefined;
  value?: string | undefined;
  placeholder?: string | undefined;
  hint?: string | undefined;
  error?: string | undefined;
  onInput?: ((value: string) => void) | undefined;
};

export function TextField({
  label,
  name,
  type = 'text',
  value,
  placeholder,
  hint,
  error,
  onInput,
}: TextFieldProps) {
  const id = uid('field');
  const note = h('span', {});
  const input = h('input', {
    className: 'field__input',
    name,
    type,
    value,
    placeholder,
    oninput: () => onInput?.(input.value),
  });
  const root = h(
    'label',
    { className: 'field' },
    h('span', { className: 'field__label' }, label),
    input,
    note,
  );
  /** Shows an error (or the hint) under the input; the form calls it after validating. */
  const setError = (message?: string) => {
    note.id = message === undefined ? `${id}-hint` : `${id}-error`;
    note.className = message === undefined ? 'field__hint' : 'field__error';
    note.textContent = message ?? hint ?? '';
    note.hidden = note.textContent === '';
    if (message === undefined) {
      input.removeAttribute('aria-invalid');
    } else {
      input.setAttribute('aria-invalid', 'true');
    }
    if (note.hidden) input.removeAttribute('aria-describedby');
    else input.setAttribute('aria-describedby', note.id);
  };
  setError(error);
  return Object.assign(root, { setError, input });
}
