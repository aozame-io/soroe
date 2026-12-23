/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ArrowDownIcon } from '#icons';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { Icon } from '../icon';
import { lookOf, type LookProps } from '../look';
import { followEnd, type Follow } from './chatFollow';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { LoadLine } from './loadParts';
import { loadState, type LoadProps } from './loadState';

import s from './chat.module.css';

/** What a message asks of the list it is in. */
type ChatList = {
  /** Reads it to screen readers, once. */
  say: (text: string) => void;
  /** Whether the list has been drawn before: what is there at first is not read. */
  isDrawn: () => boolean;
  /** Takes a new message in, and says whether it came before the ones that were there. */
  isOlder: (message: Element) => boolean;
  toEnd: () => void;
};
const ChatListContext = /* @__PURE__ */ createContext<ChatList | undefined>(undefined);

export type ChatProps = Omit<LookProps, 'size' | 'accent'> & {
  /** `ChatMessages`, and a `ChatInput` below. */
  children: ReactNode;
};

/**
 * The frame of a conversation: the messages take the room, the field stays at the bottom. Give it a
 * height, such as that of the window. It sends nothing anywhere: the app does that in `onSend`.
 */
export function Chat({ children, ...look }: ChatProps) {
  return <div {...lookOf(s['chat'], look)}>{children}</div>;
}

export type ChatMessagesProps = LoadProps & {
  /** What the conversation is, for screen readers: `Conversation with Soroe`. */
  label: string;
  /** `ChatMessage`s, the oldest first. Anything else can go between: a date, a button for older ones. */
  children?: ReactNode;
  /** The name of the button that goes back to the end: `Go to the latest`. */
  latestLabel?: string;
};

/**
 * The messages, in a list that scrolls. It stays at the end while messages come in, until the reader
 * scrolls up; then a button leads back. A reply is read to screen readers once, when it is whole.
 * With `loading` or `error` the line is at the top, where older messages come in.
 */
export function ChatMessages(props: ChatMessagesProps) {
  const { label, children, latestLabel, onRetry } = props;
  const words = useWords();
  const load = loadState(words, props);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const followRef = useRef<Follow | undefined>(undefined);
  const isDrawnRef = useRef(false);
  /** The newest message there is. */
  const newestRef = useRef<Element | undefined>(undefined);
  const [isAway, setIsAway] = useState(false);
  const [said, setSaid] = useState('');
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller === null) return undefined;
    const follow = followEnd(scroller, setIsAway);
    followRef.current = follow;
    return () => follow.stop();
  }, []);
  const { isLoading } = load;
  useEffect(() => {
    // The first messages, which `loading` waits for, are as those that are there at once
    if (isLoading && newestRef.current?.isConnected !== true) {
      isDrawnRef.current = false;
      return undefined;
    }
    // After the effects of the messages that are there at first, in whatever order they run
    const drawn = setTimeout(() => {
      isDrawnRef.current = true;
    }, 0);
    return () => clearTimeout(drawn);
  }, [isLoading]);
  const list = useMemo<ChatList>(
    () => ({
      say: setSaid,
      isDrawn: () => isDrawnRef.current,
      isOlder: (message) => {
        const newest = newestRef.current;
        const isOlder =
          newest?.isConnected === true &&
          (message.compareDocumentPosition(newest) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
        if (!isOlder) newestRef.current = message;
        return isOlder;
      },
      toEnd: () => followRef.current?.toEnd(),
    }),
    [],
  );
  return (
    <div className={s['frame']}>
      <div
        ref={scrollerRef}
        className={s['messages']}
        role="group"
        aria-label={label}
        aria-busy={load.busy}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- スクロールする場所は、キーでも動かせるようにフォーカスを受ける
        tabIndex={0}
      >
        <div className={s['list']}>
          {load.said === null ? null : (
            <div className={s['load']}>
              <LoadLine state={load} onRetry={onRetry} />
            </div>
          )}
          <ChatListContext.Provider value={list}>{children}</ChatListContext.Provider>
        </div>
      </div>
      {isAway ? (
        <button
          type="button"
          className={s['latest']}
          onClick={() => {
            // The button goes away: the focus would be nowhere
            scrollerRef.current?.focus();
            followRef.current?.toEnd();
          }}
        >
          <Icon name={ArrowDownIcon} />
          {latestLabel ?? words.latest}
        </button>
      ) : null}
      <VisuallyHidden status>{said}</VisuallyHidden>
      {/* There from the start for an app that loads: what comes into it is read */}
      {props.loading === undefined && props.error === undefined ? null : (
        <VisuallyHidden status>{load.said}</VisuallyHidden>
      )}
    </div>
  );
}

export type ChatMessageProps = {
  /** Who wrote it: `You`, `Soroe`. Screen readers say it before the message. */
  name: string;
  /** Written by the person at the screen: at the other side, in the accent color. */
  mine?: boolean;
  /** Shows the name above the message: where more than two people write. */
  named?: boolean;
  /** An `Avatar` or an icon beside the message. */
  avatar?: ReactNode;
  /** When it was written, as the app writes times: `10:42`, a `RelativeTime`. */
  time?: ReactNode;
  /**
   * The message is still coming in. Three dots show after what is there, and screen readers get the
   * whole message once this is over, not every piece.
   */
  streaming?: boolean;
  /** No bubble around it: a long answer with headings, lists and code. */
  plain?: boolean;
  /** The person's own message is on its way. Said below it, once it takes more than a moment. */
  busy?: boolean;
  /** What went wrong with it, below the message, and what to do: `Not sent. Check the connection.` */
  error?: ReactNode;
  /** With an `error`, a button to try again shows beside it. */
  onRetry?: () => void;
  /** `ChatAttachment`s that came with it. */
  attachments?: ReactNode;
  /** Buttons below the message: copy, try again, a rating. */
  actions?: ReactNode;
  /** The message. Text, or what the app draws from Markdown. */
  children?: ReactNode;
};

/** One message of a conversation. */
export function ChatMessage({
  name,
  mine = false,
  named = false,
  avatar,
  time,
  streaming = false,
  plain = false,
  busy = false,
  error,
  onRetry,
  attachments,
  actions,
  children,
}: ChatMessageProps) {
  const words = useWords();
  const list = useContext(ChatListContext);
  const rootRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  /** Whether it was coming in when it was last drawn. Undefined before the first time. */
  const wasRef = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    const was = wasRef.current;
    wasRef.current = streaming;
    if (list === undefined) return;
    // Asked for every new message: the list has to know the newest
    if (was === undefined && rootRef.current !== null && list.isOlder(rootRef.current)) return;
    if (was === undefined && !list.isDrawn()) return;
    const whole = (): string => `${name}, ${textRef.current?.textContent ?? ''}`;
    if (was === undefined) {
      // What the person sent is shown, wherever they had scrolled to; they know what it says
      if (mine) list.toEnd();
      else list.say(streaming ? words.writing(name) : whole());
    } else if (was && !streaming && !mine) {
      list.say(whole());
    }
  }, [streaming, list, mine, name, words]);
  const hasText = children !== undefined && children !== null && children !== '';
  return (
    <article
      ref={rootRef}
      className={cx(s['message'], mine && s['is-mine'], plain && s['is-plain'])}
      aria-busy={streaming || busy ? 'true' : undefined}
    >
      {avatar === undefined ? null : <span className={s['avatar']}>{avatar}</span>}
      <div className={s['body']}>
        <div className={s['head']}>
          {named ? (
            <span className={s['name']}>{name}</span>
          ) : (
            <VisuallyHidden>{name}</VisuallyHidden>
          )}
          {time === undefined ? null : <span className={s['time']}>{time}</span>}
        </div>
        {attachments === undefined ? null : <div className={s['files']}>{attachments}</div>}
        {hasText || streaming ? (
          <div className={s['bubble']}>
            <div ref={textRef} className={s['text']}>
              {children}
            </div>
            {streaming ? (
              <span className={s['dots']}>
                <span />
                <span />
                <span />
                <VisuallyHidden>{words.writing(name)}</VisuallyHidden>
              </span>
            ) : null}
          </div>
        ) : null}
        {busy ? <span className={s['sending']}>{words.sending}</span> : null}
        {error === undefined ? null : (
          <div className={s['error']} role="alert">
            <span>{error}</span>
            {onRetry === undefined ? null : (
              <Button quiet size="s" onClick={onRetry}>
                {words.retry}
              </Button>
            )}
          </div>
        )}
        {actions === undefined ? null : <div className={s['actions']}>{actions}</div>}
      </div>
    </article>
  );
}

export type ChatSuggestionsProps = {
  /** What they are, for screen readers: `Suggestions`. */
  label: string;
  /** Things to say, each short enough for a button. */
  items: readonly string[];
  /** Told the one that is pressed. Send it, or put it into the field. */
  onChoose: (item: string) => void;
};

/** Things the person could say next, as buttons: at the start of a conversation, or after an answer. */
export function ChatSuggestions({ label, items, onChoose }: ChatSuggestionsProps) {
  return (
    <div className={s['suggestions']} role="group" aria-label={label}>
      {items.map((item) => (
        <button key={item} type="button" className={s['suggestion']} onClick={() => onChoose(item)}>
          {item}
        </button>
      ))}
    </div>
  );
}
