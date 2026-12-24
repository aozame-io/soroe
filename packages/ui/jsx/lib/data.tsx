/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import s from './data.module.css';

export type DataListProps = {
  items: readonly { name: string; value: ReactNode }[];
};

/** Names and their values: the facts about one thing. For several things of a kind use `Table`. */
export function DataList({ items }: DataListProps) {
  return (
    <dl className={s['list']}>
      {items.map(({ name, value }) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A name from code in a text. From the left in every language. */
export function Code({ children }: { children: ReactNode }) {
  return (
    <code className={s['code']} dir="ltr">
      {children}
    </code>
  );
}

export type CodeBlockProps = {
  /** What it is, for screen readers: a long one is scrolled with the keyboard. */
  label: string;
  children: string;
};

/** Several lines of code, as they are. */
export function CodeBlock({ label, children }: CodeBlockProps) {
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- 横に長いコードを、キーボードでスクロールできるように
    <pre className={s['block']} role="region" aria-label={label} tabIndex={0}>
      <code dir="ltr">{children}</code>
    </pre>
  );
}
