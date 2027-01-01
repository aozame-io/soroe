/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { EllipsisIcon } from '#ui/icons';
import { IconButton } from '#ui/jsx';

import { t } from '../../common/i18n';
import type { App } from '../app';
import { hasRowMenu, openRowMenuFrom, registerRowMenu, rowMenuRole } from './rowMenu';
import type { TreeNode } from './sidebarTree';

/** The ⋯ button of a row, or nothing for a row without a menu. The menu is in ./rowMenu.ts. */
type RowMenuButtonProps = { app: App; n: TreeNode; isRoot: boolean };

export function RowMenuButton({ app, n, isRoot }: RowMenuButtonProps) {
  if (!hasRowMenu(app, n, isRoot)) return null;
  return (
    <IconButton
      size="s"
      icon={<EllipsisIcon />}
      label={t('Open context menu')}
      aria-haspopup={rowMenuRole(n)}
      aria-expanded="false"
      ref={(button) => {
        if (button !== null) registerRowMenu(app, n, isRoot, button);
      }}
      onClick={(e) => openRowMenuFrom(e.currentTarget)}
    />
  );
}
