/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** What a row of the sidebar tree shows: its icon, its label, and its statuses. Najimu's `Tree` draws the row. */
import { cx } from '#ui';
import { ComponentIcon, FileIcon, FileTextIcon, FlaskIcon, FolderIcon } from '#ui/icons';

import { STATUS_DESCRIPTIONS, statusValueShortName } from '../../../shared/status/statusStore';
import { t } from '../../common/i18n';
import { Icon } from '../icon';
import { RowLabel, type RowLabelProps } from './rowLabel';
import type { SidebarItem } from './sidebarOptions';
import { statusIcons, statusRowClass, type RowStatus } from './sidebarStatus';
import type { TreeNode } from './sidebarTree';

import s from './tree.module.css';

const KIND_ICONS = {
  group: [FolderIcon, s['is-muted']],
  component: [ComponentIcon, s['is-component']],
  docs: [FileTextIcon, s['is-docs']],
  story: [FileIcon, s['is-muted']],
  test: [FlaskIcon, s['is-muted']],
} as const;

export function iconOf(kind: TreeNode['kind']) {
  const [Drawing, color] = KIND_ICONS[kind];
  return <Drawing className={color} />;
}

/** What the project's own functions for labels get. */
export const itemOf = (n: TreeNode, type: SidebarItem['type']): SidebarItem => ({
  id: n.id ?? n.key,
  name: n.label,
  type,
  tags: n.tags,
  storyTags: n.storyTags,
  parent: n.parent,
});

/** What shows in place of the name: nothing, for most rows. */
export function labelOf({ item, options }: RowLabelProps, status: RowStatus | undefined) {
  const color = item.type === 'root' ? undefined : statusRowClass(status);
  const own =
    options?.renderLabel === undefined ? undefined : <RowLabel item={item} options={options} />;
  return color === undefined ? own : <span class={color}>{own ?? item.name}</span>;
}

export const nameOf = ({ item, options }: RowLabelProps): string | undefined =>
  item.type === 'root' ? undefined : options?.renderAriaLabel?.(item);

/** The status icons at the end of a row. */
export function markOf(status: RowStatus | undefined, modifiedFilter: boolean | undefined) {
  const icons = statusIcons(status, modifiedFilter);
  if (icons.length === 0) return undefined;
  return (
    <span class={s['statuses']}>
      {icons.map((it) => {
        const name = statusValueShortName(it.value);
        return (
          <span
            key={it.value}
            class={cx(s['status'], s[`is-${name}`])}
            title={t(STATUS_DESCRIPTIONS[it.value])}
            data-status={name}
          >
            <Icon name={it.icon} />
          </span>
        );
      })}
    </span>
  );
}
