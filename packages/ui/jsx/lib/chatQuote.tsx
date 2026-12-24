/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon, CornerDownLeftIcon } from '#icons';
import type { ReactNode } from '#jsx';

import { IconButton } from '../button';
import { Icon, type IconLike } from '../icon';
import { AvatarGroup } from './avatar';
import type { ChatPerson } from './chatMarks';
import { useWords } from './context';
import { VisuallyHidden } from './layout';

import s from './chatQuote.module.css';

export type ChatQuoteProps = {
  /** Who wrote the message that is quoted. */
  name: string;
  /** What it is, in place of the name, for another use: `Pinned by Ada`. */
  label?: string;
  /** Before the words: `<PinIcon />`. */
  icon?: IconLike;
  /** The start of the message. It is cut off after a line. */
  children: ReactNode;
  /** A small picture, for a message with one. */
  src?: string;
  /** Pressed: go to that message. */
  onOpen?: () => void;
  /** With it a button takes it away: above the field, while the reply is being written. */
  onRemove?: () => void;
  /** The name of that button: `Cancel the reply`. */
  removeLabel?: string;
};

/**
 * Another message in short. At the top of a `ChatMessage` that replies to it, between the messages and
 * the field while the reply is being written, or above the messages for one that is pinned.
 */
export function ChatQuote(props: ChatQuoteProps) {
  const { name, label, icon, children, src, onOpen, onRemove, removeLabel } = props;
  const words = useWords();
  const isDraft = onRemove !== undefined && label === undefined;
  const sign = icon ?? (isDraft ? <CornerDownLeftIcon /> : undefined);
  const inside = (
    <>
      {sign === undefined ? <span className={s['bar']} /> : <Icon name={sign} />}
      {src === undefined ? null : <img className={s['picture']} src={src} alt="" />}
      <span className={s['words']}>
        <span className={s['name']}>
          {label ?? (isDraft ? words.replyTo(name) : <span aria-hidden="true">{name}</span>)}
          {label === undefined && !isDraft ? (
            <VisuallyHidden>{words.replyTo(name)}</VisuallyHidden>
          ) : null}
        </span>{' '}
        <span className={s['text']}>{children}</span>
      </span>
    </>
  );
  return (
    <div className={s['quote']}>
      {onOpen === undefined ? (
        <div className={s['main']}>{inside}</div>
      ) : (
        <button type="button" className={s['main']} onClick={onOpen}>
          {inside}
        </button>
      )}
      {onRemove === undefined ? null : (
        <IconButton
          icon={<CloseIcon />}
          label={removeLabel ?? words.dropReply}
          onClick={onRemove}
        />
      )}
    </div>
  );
}

export type ChatRepliesProps = {
  /** How many replies there are. */
  count: number;
  /** Who replied. */
  people?: readonly ChatPerson[];
  /** When the last one came: `10:42`, a `RelativeTime`. */
  time?: ReactNode;
  /** Opens the replies: in a panel beside the conversation, or on a page of their own. */
  onOpen: () => void;
};

const NOBODY: readonly ChatPerson[] = [];

/** The way from a message to the replies that are kept apart from the conversation. Put it in `actions`. */
export function ChatReplies({ count, people = NOBODY, time, onOpen }: ChatRepliesProps) {
  const words = useWords();
  const text = words.replies(count);
  return (
    <button type="button" className={s['replies']} onClick={onOpen}>
      {people.length === 0 ? null : (
        <span className={s['people']} aria-hidden="true">
          <AvatarGroup label={text} people={people} max={3} size="s" />
        </span>
      )}
      <span className={s['count']}>{text}</span>
      {time === undefined ? null : <span> {time}</span>}
    </button>
  );
}
