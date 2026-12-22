/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import s from '../src/kbd.module.css';

/** A keyboard shortcut, next to what it does. */
export function Kbd({ children }: { children?: ReactNode }) {
  return (
    <kbd className={s['kbd']} dir="ltr">
      {children}
    </kbd>
  );
}
