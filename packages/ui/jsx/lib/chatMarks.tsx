/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CheckCheckIcon, CheckIcon } from '#icons';
import { useEffect, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Icon, type IconLike } from '../icon';
import { AvatarGroup, type AvatarProps } from './avatar';
import { useLocale, useWords } from './context';
import { VisuallyHidden } from './layout';

import s from './chatMarks.module.css';

export type ChatDividerProps = {
  /** The day, or that what follows is new: `Today`, `New messages`. */
  children: ReactNode;
  /** What follows has not been read yet: the line is in the accent color. */
  unread?: boolean;
};

/** A line across the messages with words in it: where another day begins, or where the unread ones do. */
export function ChatDivider({ children, unread = false }: ChatDividerProps) {
  return <div className={cx(s['divider'], unread && s['is-unread'])}>{children}</div>;
}

export type ChatEventProps = {
  /** What happened: `Grace joined`, `Ada deleted a message`. */
  children: ReactNode;
  /** Before the words: `<UserPlusIcon />`. */
  icon?: IconLike;
  time?: ReactNode;
};

/** Something that happened in the conversation and that nobody wrote, small and in the middle. */
export function ChatEvent({ children, icon, time }: ChatEventProps) {
  return (
    <div className={s['event']}>
      {icon === undefined ? null : <Icon name={icon} size="s" />}
      <span>{children}</span>
      {time === undefined ? null : <span>{time}</span>}
    </div>
  );
}

/** A person, by the name and a picture if there is one. */
export type ChatPerson = Pick<AvatarProps, 'name' | 'src'>;

const NOBODY: readonly ChatPerson[] = [];

export type ChatReceiptProps = {
  /** How far the message got: to the server, to the others, or seen by them. */
  state: 'sent' | 'delivered' | 'read';
  /** How many have read it, where more than two people talk: `Read by 3`. */
  count?: number;
  /** Who has read it. Shown as small pictures in place of the words. */
  people?: readonly ChatPerson[];
};

/** How far the person's own message got. Put it in the `actions` of the last one that got there. */
export function ChatReceipt({ state, count, people = NOBODY }: ChatReceiptProps) {
  const words = useWords();
  if (state === 'read' && people.length > 0) {
    return (
      <span className={s['receipt']}>
        <AvatarGroup label={words.readBy(people.length)} people={people} size="s" />
      </span>
    );
  }
  const read = count === undefined ? words.read : words.readBy(count);
  return (
    <span className={cx(s['receipt'], state === 'read' && s['is-read'])}>
      <Icon name={state === 'sent' ? CheckIcon : CheckCheckIcon} size="s" />
      {/* Read is told by the word too, not by the color alone */}
      {state === 'read' ? (
        <span>{read}</span>
      ) : (
        <VisuallyHidden>{state === 'sent' ? words.sent : words.delivered}</VisuallyHidden>
      )}
    </span>
  );
}

export type ChatTypingProps = {
  /** Who is writing now. Nobody: the line stays empty, so that nothing moves. */
  names: readonly string[];
  /** With more people than this, only how many they are. */
  max?: number;
  /** How the names are joined, as in `Intl`. Left out, that of the provider. */
  locale?: string;
};

/**
 * A line that says who is writing, between the messages and the field. Keep it there while nobody is.
 * Screen readers hear it when somebody starts, not each time another one does.
 */
export function ChatTyping({ names, max = 3, locale }: ChatTypingProps) {
  const words = useWords();
  const language = useLocale(locale);
  const [said, setSaid] = useState('');
  let text = '';
  if (names.length > max) text = words.typingMany(names.length);
  else if (names.length > 0) {
    const list = new Intl.ListFormat(language, { type: 'conjunction' }).format(names);
    text = words.typing(list, names.length);
  }
  const isAny = names.length > 0;
  useEffect(() => {
    setSaid(isAny ? text : '');
    // oxlint-disable-next-line react/exhaustive-deps -- only when somebody starts, and when all have stopped
  }, [isAny]);
  return (
    <div className={s['typing']}>
      {isAny ? (
        <span className={s['who']} aria-hidden="true">
          <span className={s['dots']}>
            <span />
            <span />
            <span />
          </span>
          <span className={s['names']}>{text}</span>
        </span>
      ) : null}
      <VisuallyHidden status>{said}</VisuallyHidden>
    </div>
  );
}
