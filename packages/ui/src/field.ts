import { checkedOf, cx, h, type Attrs, type Child } from './dom';

import s from './field.module.css';

/** Attributes of a field. Give it an `id` with a `<label for>`, or an `aria-label`. */
type FieldAttrs = Omit<Attrs, 'class'>;

/** A text, number, date or range field: any `<input>` that takes a value. */
export const textField = (attrs: FieldAttrs): HTMLInputElement =>
  h('input', { type: 'text', ...attrs, class: s['input'] });

/** Several lines. `code` for JSON and the like. */
export const textArea = (attrs: FieldAttrs, code = false): HTMLTextAreaElement =>
  h('textarea', { rows: '3', ...attrs, class: cx(s['input'], code && s['is-code']) });

export const selectField = (attrs: FieldAttrs, ...options: Child[]): HTMLSelectElement =>
  h('select', { ...attrs, class: s['input'] }, ...options);

/** Marks a field whose value cannot be used, for the eye and for screen readers. */
export function setInvalid(field: HTMLElement, invalid: boolean): void {
  field.classList.toggle(s['is-invalid'] ?? 'is-invalid', invalid);
  if (invalid) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
}

/** On or off, at once. In a form that is sent later, use a checkbox (`choice`). */
export function switchField(o: {
  label: Child;
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string | undefined;
}): HTMLElement {
  return h(
    'label',
    { class: s['switch'] },
    h('input', {
      type: 'checkbox',
      role: 'switch',
      id: o.id,
      checked: o.checked,
      onChange: (e) => o.onChange(checkedOf(e)),
    }),
    h('span', { class: s['switch-track'] }),
    o.label,
  );
}

/** A radio button or a checkbox with its label. Radio buttons of one question share a `name`. */
export function choice(o: {
  type: 'radio' | 'checkbox';
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  name?: string | undefined;
  value?: string | undefined;
  /** The language of the label, when it is not the UI's. */
  lang?: string | undefined;
}): HTMLElement {
  return h(
    'label',
    { class: s['option'], lang: o.lang },
    h('input', {
      type: o.type,
      name: o.name,
      value: o.value,
      checked: o.checked,
      onChange: (e) => o.onChange(checkedOf(e)),
    }),
    h('span', null, o.label),
  );
}

/** The choices of one question, below or next to each other. */
export function choices(
  o: { inline?: boolean | undefined; role?: 'group' | 'radiogroup'; label?: string | undefined },
  ...children: Child[]
): HTMLElement {
  return h(
    'div',
    {
      class: cx(s['options'], o.inline === true && s['is-inline']),
      role: o.role,
      'aria-label': o.label,
    },
    ...children,
  );
}
