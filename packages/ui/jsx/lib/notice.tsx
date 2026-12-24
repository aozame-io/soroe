/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import {
  CircleCheckIcon,
  CircleXIcon,
  CloseIcon,
  InfoIcon,
  WarningIcon,
  type Icon as Drawing,
} from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { Icon } from '../icon';
import { useWords } from './context';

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
  /** A few words in bold above the text, when the text is longer than a sentence. */
  title?: ReactNode;
  children: ReactNode;
  /** After the text: a `Button` that does something about it, or closes it. */
  actions?: ReactNode;
  /**
   * Shows a button to close it, and is called when it is pressed. The app takes the notice away:
   * leave it out for what has to stay until it is solved.
   */
  onClose?: () => void;
  /** The name of the button that closes it: `Close`. */
  closeLabel?: string;
  /** Interrupts a screen reader when it appears. Only for what cannot wait. */
  alert?: boolean;
};

/** A sentence the user should not miss, in the page where it applies. */
export function Notice({
  tone = 'info',
  title,
  children,
  actions,
  onClose,
  closeLabel,
  alert = false,
}: NoticeProps) {
  const words = useWords();
  return (
    <div
      className={cx(s['notice'], tone !== 'info' && s[`is-${tone}`])}
      role={alert ? 'alert' : undefined}
    >
      <Icon name={ICONS[tone]} />
      <div className={s['text']}>
        {title !== undefined && <strong className={s['title']}>{title}</strong>}
        {children}
      </div>
      {(actions !== undefined || onClose !== undefined) && (
        <div className={s['actions']}>
          {actions}
          {onClose !== undefined && (
            // No tooltip: NVDA reads a `title` after the name when a notice appears, so it said the
            // name twice ("Close Close")
            <IconButton
              icon={<CloseIcon />}
              label={closeLabel ?? words.close}
              title={undefined}
              onClick={onClose}
            />
          )}
        </div>
      )}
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
