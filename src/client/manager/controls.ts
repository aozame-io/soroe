import type { ArgType, Args, ControlConfig } from '../../types';
import { h, icon } from './dom';

export type ControlsProps = {
  args: Args;
  initialArgs: Args;
  argTypes: Record<string, ArgType>;
  onChange: (patch: Args) => void;
  onReset: (keys?: string[]) => void;
}

export function renderControls(p: ControlsProps): HTMLElement {
  const rows = Object.entries(p.argTypes).filter(([, at]) => !at.table?.disable);
  if (rows.length === 0)
    return h(
      'div',
      { class: 'wc-empty' },
      'This story has no args. Add ',
      h('code', null, 'args'),
      ' to get interactive controls.',
    );

  const groups = new Map<string, [string, ArgType][]>();
  for (const row of rows) {
    const cat = row[1].table?.category ?? '';
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat)!.push(row);
  }

  const table = h(
    'table',
    { class: 'wc-controls' },
    h(
      'thead',
      null,
      h(
        'tr',
        null,
        h('th', null, 'Name'),
        h('th', null, 'Description'),
        h('th', null, 'Control'),
        h(
          'th',
          { class: 'wc-col-reset' },
          h(
            'button',
            { class: 'wc-icon-btn', title: 'Reset all controls', onClick: () => p.onReset() },
            icon('reset'),
          ),
        ),
      ),
    ),
  );
  for (const [cat, items] of groups) {
    const body = h('tbody');
    if (cat) body.append(h('tr', { class: 'wc-category' }, h('td', { colspan: '4' }, cat)));
    for (const [key, at] of items) {
      const changed =
        !Object.is(p.args[key], p.initialArgs[key]) &&
        JSON.stringify(p.args[key]) !== JSON.stringify(p.initialArgs[key]);
      const required = typeof at.type === 'object' && at.type?.required;
      body.append(
        h(
          'tr',
          { class: changed ? 'is-changed' : '' },
          h(
            'td',
            { class: 'wc-col-name' },
            h('span', null, key),
            required ? h('span', { class: 'wc-required', title: 'Required' }, '*') : null,
          ),
          h(
            'td',
            { class: 'wc-col-desc' },
            at.description ?? '',
            typeSummary(at)
              ? h('div', { class: 'wc-type' }, h('code', null, typeSummary(at)))
              : null,
          ),
          h(
            'td',
            { class: 'wc-col-control' },
            controlFor(key, at, p.args[key], (v) => p.onChange({ [key]: v })),
          ),
          h(
            'td',
            { class: 'wc-col-reset' },
            changed
              ? h(
                  'button',
                  { class: 'wc-icon-btn', title: `Reset ${key}`, onClick: () => p.onReset([key]) },
                  icon('reset'),
                )
              : null,
          ),
        ),
      );
    }
    table.append(body);
  }
  return table;
}

function typeSummary(at: ArgType): string {
  if (at.table?.type?.summary) return at.table.type.summary;
  if (at.options) return at.options.map((o) => JSON.stringify(o)).join(' | ');
  return typeof at.type === 'string' ? at.type : (at.type?.name ?? '');
}

function controlFor(key: string, at: ArgType, value: any, set: (v: unknown) => void): HTMLElement {
  if (at.action)
    return h(
      'span',
      { class: 'wc-muted' },
      'action → ',
      h('code', null, typeof at.action === 'string' ? at.action : key),
    );
  const c = at.control as ControlConfig | false | undefined;
  if (!c) return h('span', { class: 'wc-muted' }, '—');
  const id = `ctl-${key}`;
  const opts = at.options ?? [];
  const label = (o: unknown) => c.labels?.[String(o)] ?? String(o);

  switch (c.type) {
    case 'boolean': {
      return h(
        'label',
        { class: 'wc-switch' },
        h('input', {
          type: 'checkbox',
          id,
          checked: !!value,
          onChange: (e: Event) => set((e.target as HTMLInputElement).checked),
        }),
        h('span', { class: 'wc-switch-track' }),
        h('span', { class: 'wc-switch-label' }, value ? 'True' : 'False'),
      );
    }
    case 'number':
    case 'range': {
      const input = h('input', {
        type: c.type === 'range' ? 'range' : 'number',
        id,
        class: 'wc-input',
        value: value ?? '',
        min: c.min,
        max: c.max,
        step: c.step ?? (c.type === 'range' ? 1 : undefined),
        onInput: (e: Event) => {
          const raw = (e.target as HTMLInputElement).value;
          set(raw === '' ? undefined : Number(raw));
          if (out) out.textContent = raw;
        },
      });
      const out =
        c.type === 'range' ? h('output', { class: 'wc-range-value' }, String(value ?? '')) : null;
      return h('div', { class: 'wc-row' }, input, out);
    }
    case 'color': {
      const hex = typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000';
      const text = h('input', {
        class: 'wc-input',
        value: value ?? '',
        placeholder: '#rrggbb',
        onChange: (e: Event) => set((e.target as HTMLInputElement).value),
      });
      return h(
        'div',
        { class: 'wc-row wc-color' },
        h('input', {
          type: 'color',
          value: hex,
          onInput: (e: Event) => {
            const v = (e.target as HTMLInputElement).value;
            text.value = v;
            set(v);
          },
        }),
        text,
        ...(c.presetColors ?? []).map((pc) =>
          h('button', {
            class: 'wc-swatch',
            style: `background:${pc}`,
            title: pc,
            onClick: () => set(pc),
          }),
        ),
      );
    }
    case 'date': {
      const d = value ? new Date(value) : undefined;
      const v = d && !isNaN(Number(d)) ? d.toISOString().slice(0, 10) : '';
      return h('input', {
        type: 'date',
        class: 'wc-input',
        value: v,
        onChange: (e: Event) => set(new Date((e.target as HTMLInputElement).value).getTime()),
      });
    }
    case 'select':
    case 'multi-select': {
      const multi = c.type === 'multi-select';
      const sel = h(
        'select',
        {
          class: 'wc-input',
          id,
          multiple: multi,
          onChange: (e: Event) => {
            const el = e.target as HTMLSelectElement;
            const picked = [...el.selectedOptions].map((o) => opts[Number(o.value)]);
            set(multi ? picked : picked[0]);
          },
        },
        multi
          ? null
          : h('option', { value: '-1', selected: value === undefined }, 'Choose option…'),
        ...opts.map((o, i) =>
          h(
            'option',
            { value: String(i), selected: multi ? (value ?? []).includes(o) : Object.is(o, value) },
            label(o),
          ),
        ),
      );
      return sel;
    }
    case 'radio':
    case 'inline-radio':
    case 'check':
    case 'inline-check': {
      const isCheck = c.type.includes('check');
      const current: unknown[] = isCheck ? (Array.isArray(value) ? value : []) : [value];
      return h(
        'div',
        { class: `wc-options ${c.type.startsWith('inline') ? 'is-inline' : ''}` },
        ...opts.map((o) =>
          h(
            'label',
            { class: 'wc-option' },
            h('input', {
              type: isCheck ? 'checkbox' : 'radio',
              name: id,
              checked: current.some((x) => Object.is(x, o)),
              onChange: (e: Event) => {
                if (!isCheck) {  set(o);; return; }
                const on = (e.target as HTMLInputElement).checked;
                set(on ? [...current, o] : current.filter((x) => !Object.is(x, o)));
              },
            }),
            h('span', null, label(o)),
          ),
        ),
      );
    }
    case 'object': {
      const area = h('textarea', { class: 'wc-input wc-json', spellcheck: 'false', rows: '3' });
      area.value = value === undefined ? '' : JSON.stringify(value, null, 2);
      area.addEventListener('change', () => {
        try {
          set(area.value.trim() === '' ? undefined : JSON.parse(area.value));
          area.classList.remove('is-invalid');
        } catch {
          area.classList.add('is-invalid');
        }
      });
      return area;
    }
    case 'text':
    default: {
      const multiline = typeof value === 'string' && value.includes('\n');
      const input = multiline
        ? h('textarea', { class: 'wc-input', rows: '3' })
        : h('input', { class: 'wc-input', id, type: 'text' });
      input.value = value ?? '';
      input.placeholder = value === undefined ? 'Edit string…' : '';
      input.addEventListener('input', () => set(input.value));
      return input;
    }
  }
}
