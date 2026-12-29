import { checkedOf, cx, h, toggleClass, valueOf, muted } from '#ui';
import f from '#ui/styles/field';
import { unknown } from '#vendor/valibot.js';

/** One input per control type. Values coming from the preview are untrusted, so everything is narrowed here. */
import { readJson } from '../../model/read';
import type { ArgType, ControlConfig } from '../../types';
import { t, uiLang } from '../i18n';
import { functionInput, type FunctionInput } from './functionInput';
import { objectTree } from './objectTree';
import { dateInput, fileInput, type Input, type Set } from './pickers';
import { unsetButton } from './unset';

import s from './controls.module.css';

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
    { class: f.switch },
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
  // Without a value the thumb is at the start and the number is `--`, as in Storybook
  const out = range
    ? h('output', { class: s['range-value'] }, value === undefined ? '--' : text(value))
    : null;
  const input = h('input', {
    type: range ? 'range' : 'number',
    id,
    'aria-label': name,
    class: f.input,
    value: range && value === undefined ? String(config.min ?? 0) : text(value),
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
    class: f.input,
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

function selectInput({ id, name, value, config, options, set }: Input): HTMLElement {
  const multi = config.type === 'multi-select';
  const selected = Array.isArray(value) ? (value as unknown[]) : [value];
  return h(
    'select',
    {
      class: f.input,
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
      class: cx(f.options, config.type.startsWith('inline') && f['is-inline']),
      role: isCheck ? 'group' : 'radiogroup',
      'aria-label': name,
    },
    ...options.map((o) =>
      h(
        'label',
        { class: f.option },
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
    class: cx(f.input, f['is-code']),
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
    const isEmpty = area.value.trim() === '';
    // The value is the user's own: any JSON is right, and none of it is `undefined`
    const typed = readJson(unknown(), area.value);
    const invalid = !isEmpty && typed === undefined;
    if (!invalid) set(typed);
    mark(invalid);
  });
  return h('div', null, area, error);
}

function textInput({ id, name, value, set }: Input): HTMLElement {
  const input =
    typeof value === 'string' && value.includes('\n')
      ? h('textarea', { class: f.input, id, 'aria-label': name, rows: '3' })
      : h('input', { class: f.input, id, 'aria-label': name, type: 'text' });
  input.value = text(value);
  input.placeholder = value === undefined ? t('Edit string…') : '';
  input.addEventListener('input', () => set(input.value));
  return input;
}

const INPUTS: Record<Exclude<ControlConfig['type'], 'function'>, (input: Input) => HTMLElement> = {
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
  object: (input) => objectTree(input, objectInput),
  text: textInput,
  file: fileInput,
};

function configOf(control: ArgType['control']): ControlConfig | undefined {
  if (control === undefined || control === false) return undefined;
  return typeof control === 'string' ? { type: control } : control;
}

type Written = { idPrefix?: string | undefined } & Pick<FunctionInput, 'code' | 'write' | 'reset'>;

const NOTHING_WRITTEN: Written = { write: () => undefined, reset: () => undefined };

/** `written`: for the args that are functions, the code of this one and what to do with other code. */
export function controlFor(
  key: string,
  at: ArgType,
  value: unknown,
  set: Set,
  { idPrefix = '', ...written }: Written = NOTHING_WRITTEN,
): HTMLElement {
  const config = configOf(at.control);
  const id = `ctl-${idPrefix}${key}`;
  const name = at.name ?? key;
  const listed = at.action !== undefined && at.action !== false;
  const action = listed ? (typeof at.action === 'string' ? at.action : key) : undefined;
  if (config?.type === 'function')
    return functionInput({
      arg: key,
      id,
      name,
      action,
      readonly: at.table?.readonly === true,
      ...written,
    });
  if (action !== undefined) return muted('action → ', h('code', null, action));
  if (config === undefined) return muted('—');
  // The type comes from the project's argTypes: one that isn't known gets a text field instead of an error
  const input: (input: Input) => HTMLElement = Object.hasOwn(INPUTS, config.type)
    ? INPUTS[config.type]
    : textInput;
  const given: Input = {
    id,
    name,
    value,
    config,
    options: at.options ?? [],
    set,
  };
  const el = unsetButton(given, at.type, input) ?? input(given);
  if (at.table?.readonly === true) lock(el);
  return el;
}

/** `table.readonly`: the value is shown and can't be changed. */
function lock(el: HTMLElement): void {
  const fields = el.matches('input,select,textarea,button')
    ? [el]
    : [...el.querySelectorAll('input,select,textarea,button')];
  fields.forEach((field) => {
    field.setAttribute('disabled', '');
  });
}
