/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { EllipsisIcon } from '#icons';
import { Icon, Tool } from '#ui/jsx';

import { t } from '../i18n';
import type { App } from './app';
import { hasRowMenu, openRowMenuFrom, registerRowMenu, rowMenuRole } from './rowMenu';
import type { TreeNode } from './sidebarTree';

import s from './tree.module.css';

/** The ⋯ button of a row, or nothing for a row without a menu. The menu is in ./rowMenu.ts. */
export function RowMenuButton({ app, n, isRoot }: { app: App; n: TreeNode; isRoot: boolean }) {
  if (!hasRowMenu(app, n, isRoot)) return null;
  return (
    <Tool
      className={s['row-menu-button']}
      tabIndex={-1}
      title={t('Open context menu')}
      aria-label={t('Open context menu')}
      aria-haspopup={rowMenuRole(n)}
      aria-expanded="false"
      ref={(button) => {
        if (button !== null) registerRowMenu(app, n, isRoot, button);
      }}
      onClick={(e) => openRowMenuFrom(e.currentTarget)}
    >
      <Icon name={EllipsisIcon} />
    </Tool>
  );
}
