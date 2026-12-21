/**
 * Status icons of sidebar rows, as Storybook draws them: a story shows its most critical status
 * (its tests' included), a component or group the most critical status of everything below it.
 */
import {
  STATUS_DESCRIPTIONS,
  mostCriticalStatus,
  statusValueShortName,
  type StatusesByStoryIdAndTypeId,
  type StatusValue,
} from '../../statusStore';
import { h, icon, type IconName } from './dom';
import type { TreeNode } from './sidebarTree';
import { storyStatus } from './statusApi';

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

/** The status of every node below `nodes` that has one, by node key. */
export function treeStatuses(
  nodes: TreeNode[],
  all: StatusesByStoryIdAndTypeId,
): Map<string, StatusValue> {
  const out = new Map<string, StatusValue>();
  const visit = (n: TreeNode): StatusValue => {
    const own = n.id === undefined ? [] : [storyStatus(n.id, all)];
    const value = mostCriticalStatus([...own, ...n.children.map(visit)]);
    if (value !== 'status-value:unknown') out.set(n.key, value);
    return value;
  };
  for (const n of nodes) visit(n);
  return out;
}

/** The icon at the end of a row (`null` when the row has no status). */
export function statusIcon(value: StatusValue | undefined): HTMLElement | null {
  const name = value === undefined ? undefined : ICON[value];
  if (value === undefined || name === undefined) return null;
  return h(
    'span',
    {
      class: `soroe-status is-${statusValueShortName(value)}`,
      title: STATUS_DESCRIPTIONS[value],
      'data-status': statusValueShortName(value),
    },
    icon(name, 14),
  );
}

/** Rows whose label takes the status colour (Storybook colours errors and warnings). */
export const statusRowClass = (value: StatusValue | undefined): string =>
  value === 'status-value:error' || value === 'status-value:warning'
    ? ` has-status-${statusValueShortName(value)}`
    : '';
