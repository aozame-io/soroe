/** The props of the selected part, as fields of the panel. */
import { h, icon } from '@soroe/soroe/manager';

import type { Field } from './layouts';
import type { Actions } from './panel';
import { fieldsOf, type Fields, selected, type State } from './state';
import { t, type Text } from './texts';
import { button } from './widgets';

import s from './panel.module.css';

type Row = { el: HTMLElement; show: (value: unknown, changed: boolean) => void };

/** The control of a field. It tells its value with `set`, and nothing for a text that is no JSON. */
function control(field: Field, id: string, set: (value: unknown) => void): Row {
  const common = { id, class: s['input'] };
  const { kind, options = [] } = field;
  if (kind === 'boolean') {
    const el = h('input', { id, type: 'checkbox' });
    el.addEventListener('change', () => {
      set(el.checked);
    });
    return {
      el,
      show: (value) => {
        el.checked = value === true;
      },
    };
  }
  if (kind === 'select') {
    const el = h(
      'select',
      common,
      options.map((option, i) => h('option', { value: String(i) }, String(option))),
    );
    el.addEventListener('change', () => {
      set(options[Number(el.value)]);
    });
    return {
      el,
      show: (value) => {
        el.value = String(options.indexOf(unsafeChoice(value)));
      },
    };
  }
  if (kind === 'json') {
    const el = h('textarea', { ...common, rows: 4, spellcheck: 'false' });
    el.addEventListener('input', () => {
      let value: unknown;
      try {
        value = JSON.parse(el.value);
        el.setCustomValidity('');
      } catch {
        el.setCustomValidity(t('This is not valid JSON.'));
      }
      el.setAttribute('aria-invalid', String(!el.validity.valid));
      if (el.validity.valid) set(value);
    });
    return {
      el,
      show: (value) => {
        el.value = value === undefined ? '' : JSON.stringify(value, null, 2);
        el.setCustomValidity('');
        el.removeAttribute('aria-invalid');
      },
    };
  }
  const el = h('input', { ...common, type: kind === 'number' ? 'number' : 'text' });
  el.addEventListener('input', () => {
    if (kind === 'text') set(el.value);
    else if (el.value !== '' && Number.isFinite(el.valueAsNumber)) set(el.valueAsNumber);
  });
  return {
    el,
    show: (value) => {
      el.value = typeof value === 'number' || typeof value === 'string' ? String(value) : '';
    },
  };
}

/** Our own arrow over a `<select>`: some browsers draw theirs right at the border. */
const withArrow = (select: HTMLElement): HTMLElement =>
  h('span', { class: s['select'] }, select, icon('chevron'));

/** `indexOf` wants the type of the options; a value of another type is just not among them. */
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 上のとおり、比べるだけ
const unsafeChoice = (value: unknown): boolean | number | string => value as string;

export type PropsView = { key: string; rows: Map<string, Row>; nodes: Node[] };

const NOTES: Record<NonNullable<Fields['why']>, Text> = {
  custom: 'This story draws itself, so its props cannot be changed here.',
  missing: 'There is no story "{id}"',
  none: 'Nothing to change here.',
};

export function propsView(state: State, key: string, actions: Actions): PropsView {
  const node = selected(state);
  const { fields, why } = fieldsOf(state, node);
  const rows = new Map<string, Row>();
  if ('story' in node.part && state.parts[node.part.story] === undefined && why === undefined)
    return { key, rows, nodes: [h('p', { class: s['note'] }, t('Drawing the screen…'))] };
  if (why !== undefined) {
    const id = 'story' in node.part ? node.part.story : '';
    return { key, rows, nodes: [h('p', { class: s['note'] }, t(NOTES[why], { id }))] };
  }
  const nodes = fields.map((field) => {
    const id = `soroe-compose-${field.name}`;
    const row = control(field, id, (value) => {
      actions.setProp(field.name, value);
    });
    const reset = button(t('Reset {name}', { name: field.name }), {
      class: s['reset'],
      onClick: () => {
        actions.setProp(field.name, undefined);
        row.el.focus();
      },
    });
    rows.set(field.name, {
      el: row.el,
      show: (value, changed) => {
        // What is being typed stays as typed: `1.` is on its way to `1.5`
        if (document.activeElement !== row.el || row.el instanceof HTMLSelectElement)
          row.show(value, changed);
        reset.hidden = !changed;
      },
    });
    const el = field.kind === 'select' ? withArrow(row.el) : row.el;
    return h('div', { class: s['field'] }, h('label', { for: id }, field.name), el, reset);
  });
  return { key, rows, nodes };
}
