import { checkedOf, h, valueOf } from '#ui/dom';

/** One input per control type. Values coming from the preview are untrusted, so everything is narrowed here. */
import type { ArgType, ControlConfig } from '../../types';
import { t } from '../i18n';

type Set = (value: unknown) => void;
type Input = {
  id: string;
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

function booleanInput({ id, value, set }: Input): HTMLElement {
  const words = h('span', { class: 'soroe-switch-label' }, value === true ? 'True' : 'False');
  return h(
    'label',
    { class: 'soroe-switch' },
    h('input', {
      type: 'checkbox',
      id,
      checked: value === true,
      onChange: (e) => {
        words.textContent = checkedOf(e) ? 'True' : 'False';
        set(checkedOf(e));
      },
    }),
    h('span', { class: 'soroe-switch-track' }),
    words,
  );
}

function numberInput({ id, value, config, set }: Input): HTMLElement {
  const range = config.type === 'range';
  const out = range ? h('output', { class: 'soroe-range-value' }, text(value)) : null;
  const input = h('input', {
    type: range ? 'range' : 'number',
    id,
    class: 'soroe-input',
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
  return h('div', { class: 'soroe-row' }, input, out);
}

function colorInput({ value, config, set }: Input): HTMLElement {
  const hex = typeof value === 'string' && HEX.test(value) ? value : '#000000';
  const field = h('input', {
    class: 'soroe-input',
    value: text(value),
    placeholder: '#rrggbb',
    onChange: (e) => set(valueOf(e)),
  });
  const picker = h('input', {
    type: 'color',
    value: hex,
    onInput: (e) => {
      field.value = valueOf(e);
      set(field.value);
    },
  });
  const swatches = (config.presetColors ?? []).map((pc) => {
    const { color, title } = typeof pc === 'string' ? { color: pc, title: pc } : pc;
    return h('button', {
      class: 'soroe-swatch',
      style: `background:${color}`,
      title: title ?? color,
      'aria-label': title ?? color,
      onClick: () => set(color),
    });
  });
  return h('div', { class: 'soroe-row soroe-color' }, picker, field, ...swatches);
}

function dateInput({ value, set }: Input): HTMLElement {
  const d =
    typeof value === 'number' || typeof value === 'string' || value instanceof Date
      ? new Date(value)
      : undefined;
  const v = d !== undefined && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : '';
  return h('input', {
    type: 'date',
    class: 'soroe-input',
    value: v,
    onChange: (e) => set(new Date(valueOf(e)).getTime()),
  });
}

function selectInput({ id, value, config, options, set }: Input): HTMLElement {
  const multi = config.type === 'multi-select';
  const selected = Array.isArray(value) ? (value as unknown[]) : [value];
  return h(
    'select',
    {
      class: 'soroe-input',
      id,
      multiple: multi,
      onChange: (e) => {
        if (!(e.target instanceof HTMLSelectElement)) return;
        const picked = [...e.target.selectedOptions].map((o) => options[Number(o.value)]);
        set(multi ? picked : picked[0]);
      },
    },
    multi ? null : h('option', { value: '-1', selected: value === undefined }, t('Choose option…')),
    ...options.map((o, i) =>
      h(
        'option',
        { value: String(i), selected: selected.some((x) => Object.is(x, o)) },
        label(config, o),
      ),
    ),
  );
}

function optionsInput({ id, value, config, options, set }: Input): HTMLElement {
  const isCheck = config.type.includes('check');
  // Kept up to date here: the inputs stay on the page while the user goes through them
  let current: unknown[] = isCheck ? (Array.isArray(value) ? (value as unknown[]) : []) : [value];
  const toggle = (o: unknown, on: boolean): void => {
    if (isCheck) current = on ? [...current, o] : current.filter((x) => !Object.is(x, o));
    set(isCheck ? current : o);
  };
  return h(
    'div',
    { class: `soroe-options ${config.type.startsWith('inline') ? 'is-inline' : ''}` },
    ...options.map((o) =>
      h(
        'label',
        { class: 'soroe-option' },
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

function objectInput({ value, set }: Input): HTMLElement {
  const area = h('textarea', { class: 'soroe-input soroe-json', spellcheck: 'false', rows: '3' });
  area.value = value === undefined ? '' : JSON.stringify(value, null, 2);
  area.addEventListener('change', () => {
    try {
      const parsed: unknown = area.value.trim() === '' ? undefined : JSON.parse(area.value);
      set(parsed);
      area.classList.remove('is-invalid');
    } catch {
      area.classList.add('is-invalid');
    }
  });
  return area;
}

function textInput({ id, value, set }: Input): HTMLElement {
  const input =
    typeof value === 'string' && value.includes('\n')
      ? h('textarea', { class: 'soroe-input', rows: '3' })
      : h('input', { class: 'soroe-input', id, type: 'text' });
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
    return h(
      'span',
      { class: 'soroe-muted' },
      'action → ',
      h('code', null, typeof at.action === 'string' ? at.action : key),
    );
  }
  const config = configOf(at.control);
  if (config === undefined) return h('span', { class: 'soroe-muted' }, '—');
  return INPUTS[config.type]({
    id: `ctl-${idPrefix}${key}`,
    value,
    config,
    options: at.options ?? [],
    set,
  });
}
