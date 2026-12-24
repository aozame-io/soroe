/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import s from './cardParts.module.css';

/** A name and what it is, as printed on a card or a ticket: `Seat`, `12A`. */
export type CardDetail = { label: string; value: ReactNode };

/** The small lines on a card, each with its name above it. */
export function CardDetails({ items }: { items: readonly CardDetail[] }) {
  return items.length === 0 ? null : (
    <dl className={s['details']}>
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt className={s['label']}>{label}</dt>
          <dd className={s['value']}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
