/**
 * Status icons of sidebar rows, as Storybook draws them: a change-detection icon and a test icon
 * (the most critical of the other statuses). A component or group shows the most critical of each
 * below it. Related stories show no change icon, modified ones only while that filter is on.
 */
import {
  CircleCheckIcon,
  CircleXIcon,
  DotIcon,
  EyeIcon,
  PlusIcon,
  ReloadIcon,
  RingIcon,
  WarningIcon,
  type Icon,
} from '#ui/icons';

import {
  mostCriticalStatus,
  statusValueShortName,
  type StatusesByStoryIdAndTypeId,
  type StatusValue,
} from '../../../shared/status/statusStore';
import { storyStatus } from '../statusApi';
import type { TreeNode } from './sidebarTree';

import s from './tree.module.css';

const ICON: Partial<Record<StatusValue, Icon>> = {
  'status-value:pending': ReloadIcon,
  'status-value:success': CircleCheckIcon,
  'status-value:new': PlusIcon,
  'status-value:modified': DotIcon,
  'status-value:affected': RingIcon,
  'status-value:reviewing': EyeIcon,
  'status-value:warning': WarningIcon,
  'status-value:error': CircleXIcon,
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
  nodes.forEach((n) => {
    visit(n);
  });
  return out;
}

/** Storybook's rule for the change icon. */
const showsChange = (value: StatusValue, modifiedFilter: boolean): boolean =>
  value !== UNKNOWN &&
  value !== 'status-value:affected' &&
  (value !== 'status-value:modified' || modifiedFilter);

/** The icons at the end of a row: none, one, or the change before the tests. */
export function statusIcons(
  value: RowStatus | undefined,
  modifiedFilter = false,
): { value: StatusValue; icon: Icon }[] {
  if (value === undefined) return [];
  const values = showsChange(value.change, modifiedFilter)
    ? [value.change, value.test]
    : [value.test];
  return values.flatMap((v) => {
    const icon = ICON[v];
    return icon === undefined ? [] : [{ value: v, icon }];
  });
}

/** Rows whose label takes the status colour (Storybook colours errors and warnings). */
export const statusRowClass = (value: RowStatus | undefined): string | undefined =>
  value?.test === 'status-value:error' || value?.test === 'status-value:warning'
    ? s[`has-status-${statusValueShortName(value.test)}`]
    : undefined;
