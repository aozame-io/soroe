/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { cx } from '../src/dom';

import s from '../src/feedback.module.css';

/** Where there is nothing to show: what would be here, and how to get it. */
export function Empty({ children }: { children?: ReactNode }) {
  return <div className={s['empty']}>{children}</div>;
}

/** Text that only supports the text next to it. */
export function Muted({ children }: { children?: ReactNode }) {
  return <span className={s['muted']}>{children}</span>;
}

export type ErrorBoxProps = {
  /** The whole message, line breaks included. */
  children: ReactNode;
  /** For the result of what the user did: a screen reader reads it when it appears. */
  alert?: boolean;
  className?: string | undefined;
};

/** What went wrong, in full. */
export function ErrorBox({ children, alert = false, className }: ErrorBoxProps) {
  return (
    <pre className={cx(s['error'], className)} role={alert ? 'alert' : undefined}>
      {children}
    </pre>
  );
}
