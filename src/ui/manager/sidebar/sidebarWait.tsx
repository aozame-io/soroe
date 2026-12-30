/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { t } from '../../common/i18n';

import s from './sidebarWait.module.css';

/** In characters: a group, its components, another group. */
const ROWS = [8, 14, 11, 16, 9, 13, 10, 15];

/** Where the tree will be, while a long list of stories is on its way. */
export function SidebarWait() {
  return (
    <div class={s['wait']} role="status" aria-label={t('Loading…')}>
      {ROWS.map((width) => (
        <span key={width} style={{ width: `${String(width)}ch` }} />
      ))}
    </div>
  );
}
