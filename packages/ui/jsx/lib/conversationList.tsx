/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { AtSignIcon, BellOffIcon, PinIcon, type Icon as Drawing } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Icon } from '../icon';
import { Avatar } from './avatar';
import { useWords } from './context';
import { VisuallyHidden } from './layout';

import s from './conversationList.module.css';

export type Conversation = {
  id: string;
  /** The person, or the name of the group. */
  name: string;
  /** The picture. Without one, the first letters of the name show. */
  src?: string;
  /** A group: a picture with corners, where a circle is a person. */
  group?: boolean;
  /** The last message, on one line. */
  text?: ReactNode;
  /** When it came, as the app writes times: `10:42`, `Yesterday`. */
  time?: ReactNode;
  /** How many messages have not been read. */
  unread?: number;
  /** One of them mentions the person at the screen. */
  mentioned?: boolean;
  /** No notifications: the number of unread ones is not in the accent color. */
  muted?: boolean;
  /** Kept at the top. The app puts it there. */
  pinned?: boolean;
  online?: boolean;
  /** The other person is writing. Said in place of the last message. */
  typing?: boolean;
  /** What was written and not sent. Shown in place of the last message. */
  draft?: string;
  /** A page of its own: the row is a link. */
  href?: string;
};

export type ConversationListProps = {
  /** What is in it, for screen readers: `Conversations`. */
  label: string;
  /** In the order they show, the newest first. */
  items: readonly Conversation[];
  /** The `id` of the one that is open. */
  selected?: string;
  /** Told the `id` of the one that is pressed. */
  onSelect?: (id: string) => void;
  /** At the end of a row: a `Menu` to pin it, mute it or leave. */
  actions?: (item: Conversation) => ReactNode;
  /** Shown when there are none: an `Empty`. */
  empty?: ReactNode;
};

/** More than this is not counted: `99+`. */
const MOST = 99;

const pictureOf = ({ src }: Conversation): { src?: string } => (src === undefined ? {} : { src });

/** The last line of a row: what matters most of the draft, who is writing and the last message. */
function Last({ item }: { item: Conversation }) {
  const words = useWords();
  if (item.typing === true) return <span className={s['typing']}>{words.typingNow}</span>;
  if (item.draft === undefined || item.draft === '') return <>{item.text}</>;
  return (
    <>
      <span className={s['draft']}>{words.draft}: </span>
      {item.draft}
    </>
  );
}

function Sign({ icon, label }: { icon: Drawing; label: string }) {
  return (
    <span className={s['sign']} title={label}>
      <Icon name={icon} size="s" />
      <VisuallyHidden>{label} </VisuallyHidden>
    </span>
  );
}

function Row({ item }: { item: Conversation }) {
  const words = useWords();
  const unread = item.unread ?? 0;
  return (
    <>
      <span className={s['picture']}>
        <Avatar name={item.name} square={item.group === true} isNamed {...pictureOf(item)} />
        {item.online === true ? <span className={s['online']} /> : null}
      </span>
      <span className={s['words']}>
        <span className={s['line']}>
          <span className={cx(s['name'], unread > 0 && s['is-unread'])}>{item.name} </span>
          {item.online === true ? <VisuallyHidden>{words.online} </VisuallyHidden> : null}
          {item.muted === true ? <Sign icon={BellOffIcon} label={words.muted} /> : null}
          {item.pinned === true ? <Sign icon={PinIcon} label={words.pinned} /> : null}
          {item.time === undefined ? null : <span className={s['time']}>{item.time} </span>}
        </span>
        <span className={s['line']}>
          <span className={s['text']}>
            <Last item={item} />{' '}
          </span>
          {item.mentioned === true ? <Sign icon={AtSignIcon} label={words.mentioned} /> : null}
          {unread > 0 ? (
            <span className={cx(s['count'], item.muted === true && s['is-muted'])}>
              <span aria-hidden="true">{unread > MOST ? `${String(MOST)}+` : unread}</span>
              <VisuallyHidden>{words.unread(unread)}</VisuallyHidden>
            </span>
          ) : null}
        </span>
      </span>
    </>
  );
}

/**
 * The conversations of a messaging app, each with the last message, the time and how many are unread.
 * The app keeps the order and says which one is open.
 */
export function ConversationList(props: ConversationListProps) {
  const { label, items, selected, onSelect, actions, empty } = props;
  if (items.length === 0) return <>{empty}</>;
  return (
    // Named a list: Safari takes one without bullets for plain text
    // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Safari のために要る
    <ul className={s['conversations']} role="list" aria-label={label}>
      {items.map((item) => {
        const row = {
          className: s['row'],
          'aria-current': item.id === selected ? ('true' as const) : undefined,
          onClick: () => onSelect?.(item.id),
        };
        return (
          <li key={item.id} className={s['item']}>
            {item.href === undefined ? (
              <button type="button" {...row}>
                <Row item={item} />
              </button>
            ) : (
              <a href={item.href} {...row}>
                <Row item={item} />
              </a>
            )}
            {actions === undefined ? null : <span className={s['actions']}>{actions(item)}</span>}
          </li>
        );
      })}
    </ul>
  );
}
