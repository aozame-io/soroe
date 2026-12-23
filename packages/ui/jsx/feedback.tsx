/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { cx } from '../src/dom';
import { Icon, type IconLike } from './icon';

import s from '../src/feedback.module.css';

export type EmptyProps = {
  /** A drawing above the words: `<SearchIcon />`. It says nothing by itself. */
  icon?: IconLike;
  /** What is missing, in a few words: `No results`. */
  title?: ReactNode;
  /** Why, or how to get something here. Alone, it is the whole message. */
  children?: ReactNode;
  /** Below the words: the `Button` that brings the first thing here. */
  actions?: ReactNode;
};

/** Where there is nothing to show: what would be here, and how to get it. */
export function Empty({ icon, title, children, actions }: EmptyProps) {
  return (
    <div className={s['empty']}>
      {icon !== undefined && (
        <div className={s['empty-icon']}>
          <Icon name={icon} size="l" />
        </div>
      )}
      {title !== undefined && <strong className={s['empty-title']}>{title}</strong>}
      {children}
      {actions !== undefined && <div className={s['empty-actions']}>{actions}</div>}
    </div>
  );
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
