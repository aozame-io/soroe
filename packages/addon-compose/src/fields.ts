/** The props of the selected part, as fields of the panel. */
import { h } from '@soroe/soroe/manager';
import { muted, selectField, setInvalid, switchField, textArea, textField } from '@soroe/soroe/ui';

import type { Field } from './layouts';
import { anyJson } from './model/values';
import type { Actions } from './panel';
import { fieldsOf, type Fields, selected, type State } from './state';
import { t, type Text } from './texts';
import { button } from './widgets';

import s from './panel.module.css';

/** `box`: what goes on the panel, where the control is only a part of it. */
type Row = { el: HTMLElement; box?: HTMLElement; show: (value: unknown, changed: boolean) => void };

/** The control of a field. It tells its value with `set`, and nothing for a text that is no JSON. */
function control(field: Field, id: string, set: (value: unknown) => void): Row {
  const { kind, options = [] } = field;
  if (kind === 'boolean') {
    const box = switchField({ id, checked: false, onChange: set });
    const el = box.querySelector('input') ?? h('input');
    return {
      el,
      box,
      show: (value) => {
        el.checked = value === true;
      },
    };
  }
  if (kind === 'select') {
    const el = selectField(
      { id },
      ...options.map((option, i) => h('option', { value: String(i) }, String(option))),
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
    const el = textArea({ id, code: true, rows: 4, spellcheck: 'false' });
    el.addEventListener('input', () => {
      const typed = anyJson(el.value);
      el.setCustomValidity(typed === undefined ? t('This is not valid JSON.') : '');
      setInvalid(el, typed === undefined);
      if (typed !== undefined) set(typed.value);
    });
    return {
      el,
      show: (value) => {
        el.value = value === undefined ? '' : JSON.stringify(value, null, 2);
        el.setCustomValidity('');
        setInvalid(el, false);
      },
    };
  }
  const el = textField({ id, type: kind === 'number' ? 'number' : 'text' });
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
    return { key, rows, nodes: [muted(t('Drawing the screen…'))] };
  if (why !== undefined) {
    const id = 'story' in node.part ? node.part.story : '';
    return { key, rows, nodes: [muted(t(NOTES[why], { id }))] };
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
    return h(
      'div',
      { class: s['field'] },
      h('label', { for: id }, field.name),
      row.box ?? row.el,
      reset,
    );
  });
  return { key, rows, nodes };
}
