/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { cx } from '#ui';

import { t } from '../i18n';
import type { App } from './app';
import { hasRowMenu, openRowMenuFrom, registerRowMenu } from './rowMenu';
import type { TreeNode } from './sidebarTree';
import { Icon } from './view';

import bar from '#ui/toolbar.module.css';
import s from './tree.module.css';

/** The ⋯ button of a row, or nothing for a row without a menu. The menu is in ./rowMenu.ts. */
export function RowMenuButton({ app, n, isRoot }: { app: App; n: TreeNode; isRoot: boolean }) {
  if (!hasRowMenu(app, n, isRoot)) return null;
  return (
    <button
      type="button"
      class={cx(bar['tool'], s['row-menu-button'])}
      title={t('Open context menu')}
      aria-label={t('Open context menu')}
      aria-haspopup="menu"
      aria-expanded="false"
      ref={(button) => {
        if (button !== null) registerRowMenu(app, n, isRoot, button);
      }}
      onClick={(e) => openRowMenuFrom(e.currentTarget)}
    >
      <Icon name="ellipsis" />
    </button>
  );
}
