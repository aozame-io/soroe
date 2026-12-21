/** The Controls panel: one row per arg, grouped by `table.category`. */
import {
  type ArgTypesSort,
  includeConditionalArg,
  isRequired,
  sortArgTypes,
  toSort,
} from '../../argTypes';
import { isRecord } from '../../guards';
import type { ArgType, Args, ControlConfig, Globals } from '../../types';
import { controlFor } from './controlInputs';
import { h, icon } from './dom';

export type ControlsProps = {
  /** `parameters.controls`: `expanded`, `sort` and `presetColors` are read here. */
  options?: unknown;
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
  return h('button', { class: 'soroe-icon-btn', title, onClick }, icon('reset'));
}

function row(p: ControlsProps, key: string, at: ArgType, expanded: boolean): HTMLElement {
  const value: unknown = p.args[key];
  const changed = isChanged(value, p.initialArgs[key]);
  const required = isRequired(at);
  const type = typeSummary(at);
  return h(
    'tr',
    { class: changed ? 'is-changed' : '' },
    h(
      'td',
      { class: 'soroe-col-name' },
      h('span', null, key),
      required ? h('span', { class: 'soroe-required', title: 'Required' }, '*') : null,
    ),
    expanded
      ? h(
          'td',
          { class: 'soroe-col-desc' },
          at.description ?? '',
          type === '' ? null : h('div', { class: 'soroe-type' }, h('code', null, type)),
        )
      : null,
    expanded
      ? h(
          'td',
          { class: 'soroe-col-default' },
          at.table?.defaultValue?.summary === undefined
            ? '-'
            : h('code', null, at.table.defaultValue.summary),
        )
      : null,
    h(
      'td',
      { class: 'soroe-col-control' },
      controlFor(key, at, value, (v) => p.onChange({ [key]: v })),
    ),
    h(
      'td',
      { class: 'soroe-col-reset' },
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

function controlsOptions(options: unknown): {
  expanded: boolean;
  sort: ArgTypesSort;
  presetColors: ControlConfig['presetColors'];
} {
  const o = isRecord(options) ? options : {};
  return {
    expanded: o['expanded'] === true,
    sort: toSort(o['sort']),
    presetColors: Array.isArray(o['presetColors'])
      ? (o['presetColors'] as ControlConfig['presetColors'])
      : undefined,
  };
}

/** `parameters.controls.presetColors` for color controls that don't set their own. */
function withPresetColors(at: ArgType, presetColors: ControlConfig['presetColors']): ArgType {
  const { control } = at;
  if (presetColors === undefined || typeof control !== 'object' || control.type !== 'color')
    return at;
  return control.presetColors === undefined ? { ...at, control: { ...control, presetColors } } : at;
}

export function renderControls(p: ControlsProps): HTMLElement {
  const rows = visibleRows(p);
  if (rows.length === 0) {
    return h(
      'div',
      { class: 'soroe-empty' },
      'This story has no args. Add ',
      h('code', null, 'args'),
      ' to get interactive controls.',
    );
  }
  const { expanded: wantExpanded, sort, presetColors } = controlsOptions(p.options);
  // As in Storybook, the panel is compact (name and control) unless `expanded` or nothing has a control.
  const expanded = wantExpanded || rows.every(([, at]) => at.control === false);
  const head = h(
    'tr',
    null,
    h('th', null, 'Name'),
    expanded ? h('th', null, 'Description') : null,
    expanded ? h('th', null, 'Default') : null,
    h('th', null, 'Control'),
    h(
      'th',
      { class: 'soroe-col-reset' },
      resetButton('Reset all controls', () => p.onReset()),
    ),
  );
  const table = h(
    'table',
    {
      class: expanded ? 'soroe-controls is-expanded' : 'soroe-controls',
      'data-rows': rows.map(([k]) => k).join(','),
    },
    h('thead', null, head),
  );
  for (const [cat, items] of groupByCategory(sortArgTypes(rows, sort))) {
    const body = h('tbody');
    if (cat !== '')
      body.append(
        h('tr', { class: 'soroe-category' }, h('td', { colspan: expanded ? '5' : '3' }, cat)),
      );
    for (const [key, at] of items)
      body.append(row(p, key, withPresetColors(at, presetColors), expanded));
    table.append(body);
  }
  return table;
}
