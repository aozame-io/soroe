/** The Controls panel: one row per arg, grouped by `table.category`. */
import { includeConditionalArg } from '../../argTypes';
import type { ArgType, Args, Globals } from '../../types';
import { controlFor } from './controlInputs';
import { h, icon } from './dom';

export type ControlsProps = {
  args: Args;
  initialArgs: Args;
  argTypes: Record<string, ArgType>;
  globals: Globals;
  onChange: (patch: Args) => void;
  onReset: (keys?: string[]) => void;
};

/** Same comparison the panel uses to mark a row as changed. */
export function isChanged(value: unknown, initial: unknown): boolean {
  return !Object.is(value, initial) && JSON.stringify(value) !== JSON.stringify(initial);
}

function typeSummary(at: ArgType): string {
  const summary = at.table?.type?.summary;
  if (summary !== undefined && summary !== '') return summary;
  if (at.options !== undefined) return at.options.map((o) => JSON.stringify(o)).join(' | ');
  return typeof at.type === 'string' ? at.type : (at.type?.name ?? '');
}

function groupByCategory(rows: [string, ArgType][]): Map<string, [string, ArgType][]> {
  const groups = new Map<string, [string, ArgType][]>();
  for (const entry of rows) {
    const cat = entry[1].table?.category ?? '';
    groups.set(cat, [...(groups.get(cat) ?? []), entry]);
  }
  return groups;
}

function resetButton(title: string, onClick: () => void): HTMLElement {
  return h('button', { class: 'wc-icon-btn', title, onClick }, icon('reset'));
}

function row(p: ControlsProps, key: string, at: ArgType): HTMLElement {
  const value: unknown = p.args[key];
  const changed = isChanged(value, p.initialArgs[key]);
  const required = typeof at.type === 'object' && at.type.required === true;
  const type = typeSummary(at);
  return h(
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
      type === '' ? null : h('div', { class: 'wc-type' }, h('code', null, type)),
    ),
    h(
      'td',
      { class: 'wc-col-control' },
      controlFor(key, at, value, (v) => p.onChange({ [key]: v })),
    ),
    h(
      'td',
      { class: 'wc-col-reset' },
      // Always rendered and shown by CSS: while typing, only the row's is-changed class is updated.
      resetButton(`Reset ${key}`, () => p.onReset([key])),
    ),
  );
}

/** Rows the panel shows: hidden tables and unmet `if` conditions are left out. */
export function visibleRows(
  p: Pick<ControlsProps, 'args' | 'argTypes' | 'globals'>,
): [string, ArgType][] {
  return Object.entries(p.argTypes).filter(
    ([, at]) => at.table?.disable !== true && includeConditionalArg(at, p.args, p.globals),
  );
}

export function renderControls(p: ControlsProps): HTMLElement {
  const rows = visibleRows(p);
  if (rows.length === 0) {
    return h(
      'div',
      { class: 'wc-empty' },
      'This story has no args. Add ',
      h('code', null, 'args'),
      ' to get interactive controls.',
    );
  }
  const head = h(
    'tr',
    null,
    h('th', null, 'Name'),
    h('th', null, 'Description'),
    h('th', null, 'Control'),
    h(
      'th',
      { class: 'wc-col-reset' },
      resetButton('Reset all controls', () => p.onReset()),
    ),
  );
  const table = h(
    'table',
    { class: 'wc-controls', 'data-rows': rows.map(([k]) => k).join(',') },
    h('thead', null, head),
  );
  for (const [cat, items] of groupByCategory(rows)) {
    const body = h('tbody');
    if (cat !== '') body.append(h('tr', { class: 'wc-category' }, h('td', { colspan: '4' }, cat)));
    for (const [key, at] of items) body.append(row(p, key, at));
    table.append(body);
  }
  return table;
}
