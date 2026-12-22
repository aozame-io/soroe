/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import s from '../src/feedback.module.css';

/** Where there is nothing to show: what would be here, and how to get it. */
export function Empty({ children }: { children?: ReactNode }) {
  return <div className={s['empty']}>{children}</div>;
}
