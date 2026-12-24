/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon } from '#icons';
import type { ReactNode } from '#jsx';
import { IconButton } from '#soroe-ui';

import { cx, styleOf } from './cx';
import type { KeyEvent, MapPin } from './mapTypes';
import { atOf, translateOf } from './placing';
import type { WorldPoint } from './point';
import type { StageState } from './stageTypes';
import type { MapWords } from './words';

import s from './map.module.css';

/** What is said about a pin under its name. */
export function Details({
  pin,
  details,
}: {
  pin: MapPin;
  details: ((pin: MapPin) => ReactNode) | undefined;
}) {
  if (details !== undefined) return <div className={s['details']}>{details(pin)}</div>;
  return pin.text === undefined ? null : <p className={s['details']}>{pin.text}</p>;
}

export type BubbleProps = {
  title: string;
  at: WorldPoint;
  state: StageState;
  words: MapWords;
  /** Over a pin, which is higher than a group. */
  pin: boolean;
  onClose: () => void;
  bubbleRef: { current: HTMLDivElement | null };
  children: ReactNode;
};

/** The bubble over a pin or a group: its name, what the app says about it, and a button that closes it. */
export function Bubble(props: BubbleProps) {
  const { title, at, state, words, pin, onClose, bubbleRef, children } = props;
  const escape = (event: KeyEvent): void => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    onClose();
  };
  return (
    <div
      className={cx(s['stand'], pin && s['is-pin'])}
      style={styleOf({ translate: translateOf(at, state) })}
      data-at={atOf(at)}
    >
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape closes it, as the button in it does */}
      <div
        ref={bubbleRef}
        className={s['bubble']}
        role="dialog"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={escape}
      >
        <div className={s['head']}>
          <strong className={s['title']}>{title}</strong>
          <IconButton icon={<CloseIcon />} label={words.close} onClick={onClose} />
        </div>
        {children}
      </div>
    </div>
  );
}
