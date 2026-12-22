/**
 * Status icons of sidebar rows, as Storybook draws them: a change-detection icon and a test icon
 * (the most critical of the other statuses). A component or group shows the most critical of each
 * below it. Related stories show no change icon, modified ones only while that filter is on.
 */
import { cx, h, icon, type IconName } from '#ui';

import {
  STATUS_DESCRIPTIONS,
  mostCriticalStatus,
  statusValueShortName,
  type StatusesByStoryIdAndTypeId,
  type StatusValue,
} from '../../statusStore';
import { t } from '../i18n';
import type { TreeNode } from './sidebarTree';
import { storyStatus } from './statusApi';

import s from './tree.module.css';

const ICON: Partial<Record<StatusValue, IconName>> = {
  'status-value:pending': 'reload',
  'status-value:success': 'pass',
  'status-value:new': 'added',
  'status-value:modified': 'modified',
  'status-value:affected': 'affected',
  'status-value:reviewing': 'eye',
  'status-value:warning': 'warn',
  'status-value:error': 'fail',
};

export type RowStatus = { change: StatusValue; test: StatusValue };

const UNKNOWN: StatusValue = 'status-value:unknown';

/** The statuses of every node below `nodes` that has one, by node key. */
export function treeStatuses(
  nodes: TreeNode[],
  all: StatusesByStoryIdAndTypeId,
): Map<string, RowStatus> {
  const out = new Map<string, RowStatus>();
  const visit = (n: TreeNode): RowStatus => {
    const parts = [
      ...(n.id === undefined ? [] : [storyStatus(n.id, all)]),
      ...n.children.map(visit),
    ];
    const value: RowStatus = {
      change: mostCriticalStatus(parts.map((p) => p.change)),
      test: mostCriticalStatus(parts.map((p) => p.test)),
    };
    if (value.change !== UNKNOWN || value.test !== UNKNOWN) out.set(n.key, value);
    return value;
  };
  for (const n of nodes) visit(n);
  return out;
}

/** Storybook's rule for the change icon. */
const showsChange = (value: StatusValue, modifiedFilter: boolean): boolean =>
  value !== UNKNOWN &&
  value !== 'status-value:affected' &&
  (value !== 'status-value:modified' || modifiedFilter);

function one(value: StatusValue): HTMLElement | null {
  const name = ICON[value];
  if (name === undefined) return null;
  return h(
    'span',
    {
      class: cx(s['status'], s[`is-${statusValueShortName(value)}`]),
      title: t(STATUS_DESCRIPTIONS[value]),
      'data-status': statusValueShortName(value),
    },
    icon(name),
  );
}

/** The icons at the end of a row (`null` when the row shows none). */
export function statusIcon(
  value: RowStatus | undefined,
  modifiedFilter = false,
): HTMLElement | null {
  if (value === undefined) return null;
  const icons = [
    showsChange(value.change, modifiedFilter) ? one(value.change) : null,
    one(value.test),
  ].filter((e) => e !== null);
  if (icons.length === 0) return null;
  return icons.length === 1 ? (icons[0] ?? null) : h('span', { class: s['statuses'] }, icons);
}

/** Rows whose label takes the status colour (Storybook colours errors and warnings). */
export const statusRowClass = (value: RowStatus | undefined): string | undefined =>
  value?.test === 'status-value:error' || value?.test === 'status-value:warning'
    ? s[`has-status-${statusValueShortName(value.test)}`]
    : undefined;
