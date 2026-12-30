/** The controls table (the Controls panel, `<Controls>` on docs pages): one row per arg, grouped by `table.category`. */
import { cx, empty, h, iconButton, tableSection, toggleClass } from '#ui';
import tableStyles from '#ui/styles/table';

import type { WrittenCode } from '../../shared/channel/writtenCode';
import {
  type ArgTypesSort,
  groupByCategory,
  groupBySubcategory,
  hasValueControl,
  includeConditionalArg,
  isRequired,
  sortArgTypes,
  toSort,
} from '../../shared/csf/argTypes';
import { isRecord } from '../../shared/guards';
import type { ArgType, Args, ControlConfig, Globals } from '../../shared/types';
import { t, tNodes, uiLang } from '../common/i18n';
import { icon } from '../common/icons';
import { inline } from '../common/inlineMarkdown';
import { controlFor } from './controlInputs';
import { tellCalled } from './functionInput';

import s from './controls.module.css';

export type ControlsProps = {
  /** `parameters.controls`: `expanded`, `sort` and `presetColors` are read here. */
  options?: unknown;
  args: Args;
  initialArgs: Args;
  /** What was written for function args, by the arg. */
  code: Record<string, WrittenCode>;
  argTypes: Record<string, ArgType>;
  globals: Globals;
  onChange: (patch: Args) => void;
  onCode: (key: string, text: string) => void;
  onReset: (keys?: string[]) => void;
  /** Keeps the ids of several tables on one page apart. */
  idPrefix?: string;
};

/** Same comparison the panel uses to mark a row as changed. */
function isChanged(p: Pick<ControlsProps, 'args' | 'initialArgs' | 'code'>, key: string): boolean {
  const value: unknown = p.args[key];
  const initial: unknown = p.initialArgs[key];
  if (Object.hasOwn(p.code, key)) return true;
  return !Object.is(value, initial) && JSON.stringify(value) !== JSON.stringify(initial);
}

function typeSummary(at: ArgType): string {
  const summary = at.table?.type?.summary;
  if (summary !== undefined && summary !== '') return summary;
  if (at.options !== undefined) return at.options.map((o) => JSON.stringify(o)).join(' | ');
  return typeof at.type === 'string' ? at.type : (at.type?.name ?? '');
}

function resetButton(title: string, onClick: () => void): HTMLElement {
  const button = iconButton({
    icon: icon('reset'),
    label: title,
    size: 's',
    ...uiLang(),
    onClick: () => {
      button.focus(); // Safari leaves the focus in the input, which would then keep its old value
      onClick();
    },
  });
  return button;
}

function row(p: ControlsProps, key: string, at: ArgType, expanded: boolean): HTMLElement {
  const value: unknown = p.args[key];
  const changed = isChanged(p, key);
  const required = isRequired(at);
  const type = typeSummary(at);
  return h(
    'tr',
    { class: cx(changed && s['is-changed']), 'data-arg': key },
    h(
      'td',
      { class: s['col-name'] },
      h('span', null, at.name ?? key),
      required ? h('span', { class: s['required'], title: t('Required'), ...uiLang() }, '*') : null,
    ),
    expanded
      ? h(
          'td',
          { class: s['col-desc'] },
          // Markdown, as in Storybook
          inline(h('span'), at.description ?? ''),
          type === '' ? null : h('div', { class: s['type'] }, h('code', null, type)),
        )
      : null,
    expanded
      ? h(
          'td',
          {
            class: cx(
              s['col-default'],
              at.table?.defaultValue?.summary === undefined && s['is-unset'],
            ),
            'data-label': t('Default'),
          },
          at.table?.defaultValue?.summary === undefined
            ? '-'
            : h('code', null, at.table.defaultValue.summary),
        )
      : null,
    h(
      'td',
      { class: s['col-control'] },
      controlFor(key, at, value, (v) => p.onChange({ [key]: v }), {
        idPrefix: p.idPrefix,
        code: p.code[key],
        write: (text) => p.onCode(key, text),
        reset: () => p.onReset([key]),
      }),
    ),
    h(
      'td',
      { class: s['col-reset'] },
      // Always rendered and shown by CSS: while typing, only the row's is-changed class is updated.
      resetButton(t('Reset {name}', { name: key }), () => p.onReset([key])),
    ),
  );
}

/** Rows the panel shows: hidden tables and unmet `if` conditions are left out. */
function visibleRows(p: Pick<ControlsProps, 'args' | 'argTypes' | 'globals'>): [string, ArgType][] {
  return Object.entries(p.argTypes).filter(
    ([, at]) => at.table?.disable !== true && includeConditionalArg(at, p.args, p.globals),
  );
}

const rowKeys = (rows: [string, ArgType][]): string => rows.map(([k]) => k).join(',');

/**
 * While the user is typing in a control, the table stays (and with it the focus): only the "changed"
 * markers are refreshed. Returns false when the table must be drawn again: nobody is typing, or an
 * `if` condition changed which rows are shown.
 */
export function keepWhileTyping(
  table: HTMLElement | null,
  p: Pick<ControlsProps, 'args' | 'initialArgs' | 'code' | 'argTypes' | 'globals'>,
): boolean {
  const { activeElement: focused } = document;
  // A button (reset, swatch) changes the inputs from outside, so they are drawn again.
  const typing =
    table?.contains(focused) === true &&
    !(focused instanceof HTMLButtonElement) &&
    table.dataset['rows'] === rowKeys(visibleRows(p));
  if (!typing) return false;
  table.querySelectorAll<HTMLElement>('tbody tr[data-arg]').forEach((tr) => {
    const key = tr.dataset['arg'] ?? '';
    toggleClass(tr, s['is-changed'], isChanged(p, key));
    tellCalled(tr, p.code[key]);
  });
  return true;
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
    return empty(
      {},
      tNodes('This story has no args. Add {args} to get interactive controls.', {
        args: h('code', null, 'args'),
      }),
    );
  }
  const { expanded: wantExpanded, sort, presetColors } = controlsOptions(p.options);
  // As in Storybook, the panel is compact (name and control) unless `expanded` or nothing has a control.
  const expanded =
    wantExpanded || !rows.some(([, at]) => at.control === undefined || hasValueControl(at));
  const head = h(
    'tr',
    null,
    h('th', uiLang(), t('Name')),
    expanded ? h('th', uiLang(), t('Description')) : null,
    expanded ? h('th', uiLang(), t('Default')) : null,
    h('th', uiLang(), t('Control')),
    h(
      'th',
      { class: s['col-reset'] },
      resetButton(t('Reset all controls'), () => p.onReset()),
    ),
  );
  const table = h(
    'table',
    {
      class: cx(tableStyles.table, s['controls'], expanded && s['is-expanded']),
      'data-rows': rowKeys(rows),
    },
    h('thead', null, head),
  );
  groupByCategory(sortArgTypes(rows, sort)).forEach((items, cat) => {
    const body = h('tbody');
    if (cat !== '')
      body.append(tableSection({ columns: expanded ? 5 : 3, class: s['category'] }, cat));
    groupBySubcategory(items).forEach((rowsOfSub, sub) => {
      if (sub !== '')
        body.append(
          tableSection({ columns: expanded ? 5 : 3, nested: true, class: s['category'] }, sub),
        );
      rowsOfSub.forEach(([key, at]) => {
        body.append(row(p, key, withPresetColors(at, presetColors), expanded));
      });
    });
    table.append(body);
  });
  return table;
}
