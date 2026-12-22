/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CircleCheckIcon, CircleXIcon, InfoIcon, WarningIcon, type Icon as Drawing } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Icon } from '../icon';

import s from './notice.module.css';

export type NoticeTone = 'info' | 'success' | 'warning' | 'danger';

const ICONS: Record<NoticeTone, Drawing> = {
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: WarningIcon,
  danger: CircleXIcon,
};

export type NoticeProps = {
  tone?: NoticeTone;
  children: ReactNode;
  /** After the text: a `Button` that does something about it, or closes it. */
  actions?: ReactNode;
  /** Interrupts a screen reader when it appears. Only for what cannot wait. */
  alert?: boolean;
};

/** A sentence the user should not miss, in the page where it applies. */
export function Notice({ tone = 'info', children, actions, alert = false }: NoticeProps) {
  return (
    <div
      className={cx(s['notice'], tone !== 'info' && s[`is-${tone}`])}
      role={alert ? 'alert' : undefined}
    >
      <Icon name={ICONS[tone]} />
      <div className={s['text']}>{children}</div>
      {actions}
    </div>
  );
}

/**
 * Where a `Notice` appears for a while, over the page: what was just done. Keep it on the page while
 * it is empty, too: screen readers only read what appears in an element they already know.
 */
export function NoticeArea({ children }: { children?: ReactNode }) {
  return (
    <div className={s['notices']} role="status">
      {children}
    </div>
  );
}
