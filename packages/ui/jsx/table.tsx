/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import s from '../src/table.module.css';

export type TableProps = {
  /** What the rows are, for screen readers. */
  label: string;
  /** `<thead>` and `<tbody>`. The first cell of a row is a `<th scope="row">` when it names the row. */
  children: ReactNode;
};

/** Rows of the same kind. A wide one scrolls sideways in its place, also with the keyboard. */
export function Table({ label, children }: TableProps) {
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- 横に長い表を、キーボードでも動かせるように
    <div className={s['scroll']} role="region" aria-label={label} tabIndex={0}>
      <table className={s['table']}>{children}</table>
    </div>
  );
}
