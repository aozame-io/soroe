import { checkedOf, cx, h, toggleClass, valueOf } from '#ui/dom';
import { muted } from '#ui/feedback';

/** One input per control type. Values coming from the preview are untrusted, so everything is narrowed here. */
import type { ArgType, ControlConfig } from '../../types';
import { t, uiLang } from '../i18n';

import f from '#ui/field.module.css';
import s from './controls.module.css';

type Set = (value: unknown) => void;
type Input = {
  id: string;
  /** The name of the arg, which is in another cell. */
  name: string;
  value: unknown;
  config: ControlConfig;
  options: readonly unknown[];
  set: Set;
};

const HEX = /^#[0-9a-f]{6}$/iu;

function text(value: unknown): string {
  if (value === undefined || value === null) return '';
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function label(config: ControlConfig, option: unknown): string {
  const key = String(option);
  return config.labels?.[key] ?? key;
}

function booleanInput({ id, name, value, set }: Input): HTMLElement {
  const words = h('span', null, value === true ? 'True' : 'False');
  return h(
    'label',
    { class: f['switch'] },
    h('input', {
      type: 'checkbox',
      id,
      'aria-label': name,
      checked: value === true,
      onChange: (e) => {
        words.textContent = checkedOf(e) ? 'True' : 'False';
        set(checkedOf(e));
      },
    }),
    h('span', { class: f['switch-track'] }),
    words,
  );
}

function numberInput({ id, name, value, config, set }: Input): HTMLElement {
  const range = config.type === 'range';
  const out = range ? h('output', { class: s['range-value'] }, text(value)) : null;
  const input = h('input', {
    type: range ? 'range' : 'number',
    id,
    'aria-label': name,
    class: f['input'],
    value: text(value),
    min: config.min,
    max: config.max,
    step: config.step ?? (range ? 1 : undefined),
    onInput: (e) => {
      const raw = valueOf(e);
      set(raw === '' ? undefined : Number(raw));
      if (out !== null) out.textContent = raw;
    },
  });
  return h('div', { class: s['row'] }, input, out);
}

function colorInput({ id, name, value, config, set }: Input): HTMLElement {
  const hex = typeof value === 'string' && HEX.test(value) ? value : '#000000';
  const field = h('input', {
    id,
    'aria-label': name,
    class: f['input'],
    value: text(value),
    placeholder: '#rrggbb',
    onChange: (e) => set(valueOf(e)),
  });
  const picker = h('input', {
    type: 'color',
    'aria-label': t('Color picker for {name}', { name }),
    ...uiLang(),
    value: hex,
    onInput: (e) => {
      field.value = valueOf(e);
      set(field.value);
    },
  });
  const swatches = (config.presetColors ?? []).map((pc) => {
    const { color, title } = typeof pc === 'string' ? { color: pc, title: pc } : pc;
    return h('button', {
      type: 'button',
      class: s['swatch'],
      style: `background:${color}`,
      title: title ?? color,
      'aria-label': title ?? color,
      onClick: () => set(color),
    });
  });
  return h('div', { class: cx(s['row'], s['color']) }, picker, field, ...swatches);
}

function dateInput({ id, name, value, set }: Input): HTMLElement {
  const d =
    typeof value === 'number' || typeof value === 'string' || value instanceof Date
      ? new Date(value)
      : undefined;
  const v = d !== undefined && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : '';
  return h('input', {
    type: 'date',
    id,
    'aria-label': name,
    class: f['input'],
    value: v,
    onChange: (e) => set(new Date(valueOf(e)).getTime()),
  });
}

function selectInput({ id, name, value, config, options, set }: Input): HTMLElement {
  const multi = config.type === 'multi-select';
  const selected = Array.isArray(value) ? (value as unknown[]) : [value];
  return h(
    'select',
    {
      class: f['input'],
      id,
      'aria-label': name,
      multiple: multi,
      onChange: (e) => {
        if (!(e.target instanceof HTMLSelectElement)) return;
        const picked = [...e.target.selectedOptions].map((o) => options[Number(o.value)]);
        set(multi ? picked : picked[0]);
      },
    },
    multi
      ? null
      : h(
          'option',
          { value: '-1', selected: value === undefined, ...uiLang() },
          t('Choose option…'),
        ),
    ...options.map((o, i) =>
      h(
        'option',
        { value: String(i), selected: selected.some((x) => Object.is(x, o)) },
        label(config, o),
      ),
    ),
  );
}

function optionsInput({ id, name, value, config, options, set }: Input): HTMLElement {
  const isCheck = config.type.includes('check');
  // Kept up to date here: the inputs stay on the page while the user goes through them
  let current: unknown[] = isCheck ? (Array.isArray(value) ? (value as unknown[]) : []) : [value];
  const toggle = (o: unknown, on: boolean): void => {
    if (isCheck) current = on ? [...current, o] : current.filter((x) => !Object.is(x, o));
    set(isCheck ? current : o);
  };
  return h(
    'div',
    {
      class: cx(f['options'], config.type.startsWith('inline') && f['is-inline']),
      role: isCheck ? 'group' : 'radiogroup',
      'aria-label': name,
    },
    ...options.map((o) =>
      h(
        'label',
        { class: f['option'] },
        h('input', {
          type: isCheck ? 'checkbox' : 'radio',
          name: id,
          checked: current.some((x) => Object.is(x, o)),
          onChange: (e) => toggle(o, checkedOf(e)),
        }),
        h('span', null, label(config, o)),
      ),
    ),
  );
}

function objectInput({ id, name, value, set }: Input): HTMLElement {
  const area = h('textarea', {
    class: cx(f['input'], f['is-code']),
    id,
    'aria-label': name,
    'aria-describedby': `${id}-error`,
    spellcheck: 'false',
    rows: '3',
  });
  const error = h('div', { id: `${id}-error`, class: s['error'], role: 'alert', ...uiLang() });
  const mark = (invalid: boolean): void => {
    toggleClass(area, f['is-invalid'], invalid);
    area.ariaInvalid = String(invalid);
    error.textContent = invalid ? t('This is not valid JSON, so it was not applied.') : '';
  };
  area.value = value === undefined ? '' : JSON.stringify(value, null, 2);
  area.addEventListener('change', () => {
    try {
      const parsed: unknown = area.value.trim() === '' ? undefined : JSON.parse(area.value);
      set(parsed);
      mark(false);
    } catch {
      mark(true);
    }
  });
  return h('div', null, area, error);
}

function textInput({ id, name, value, set }: Input): HTMLElement {
  const input =
    typeof value === 'string' && value.includes('\n')
      ? h('textarea', { class: f['input'], id, 'aria-label': name, rows: '3' })
      : h('input', { class: f['input'], id, 'aria-label': name, type: 'text' });
  input.value = text(value);
  input.placeholder = value === undefined ? t('Edit string…') : '';
  input.addEventListener('input', () => set(input.value));
  return input;
}

const INPUTS: Record<ControlConfig['type'], (input: Input) => HTMLElement> = {
  boolean: booleanInput,
  number: numberInput,
  range: numberInput,
  color: colorInput,
  date: dateInput,
  select: selectInput,
  'multi-select': selectInput,
  radio: optionsInput,
  'inline-radio': optionsInput,
  check: optionsInput,
  'inline-check': optionsInput,
  object: objectInput,
  text: textInput,
};

function configOf(control: ArgType['control']): ControlConfig | undefined {
  if (control === undefined || control === false) return undefined;
  return typeof control === 'string' ? { type: control } : control;
}

export function controlFor(
  key: string,
  at: ArgType,
  value: unknown,
  set: Set,
  idPrefix = '',
): HTMLElement {
  if (at.action !== undefined && at.action !== false) {
    return muted('action → ', h('code', null, typeof at.action === 'string' ? at.action : key));
  }
  const config = configOf(at.control);
  if (config === undefined) return muted('—');
  return INPUTS[config.type]({
    id: `ctl-${idPrefix}${key}`,
    name: at.name ?? key,
    value,
    config,
    options: at.options ?? [],
    set,
  });
}
