/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import {
  ChevronRightIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  GlobeIcon,
  SparklesIcon,
  TerminalIcon,
} from '#icons';
import { useContext, useEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { Icon, type IconLike } from '../icon';
import { ChatListContext } from './chatList';
import { useWords } from './context';
import { Spinner } from './progress';

import s from './chatAssistant.module.css';

/**
 * Whether a fold is open: as the app says, until the person opens or closes it themselves. The
 * browser does the opening, so it also works before the script is there.
 */
function useFold(
  ref: { readonly current: HTMLDetailsElement | null },
  wanted: boolean,
): [isOpen: boolean, onPress: () => void] {
  const [isOpen, setIsOpen] = useState(wanted);
  const isTouchedRef = useRef(false);
  const wasRef = useRef(wanted);
  useEffect(() => {
    const fold = ref.current;
    if (fold === null) return undefined;
    const onToggle = (): void => setIsOpen(fold.open);
    fold.addEventListener('toggle', onToggle);
    return () => fold.removeEventListener('toggle', onToggle);
  }, [ref]);
  useEffect(() => {
    if (wasRef.current === wanted) return;
    wasRef.current = wanted;
    if (!isTouchedRef.current) setIsOpen(wanted);
  }, [wanted]);
  const onPress = (): void => {
    isTouchedRef.current = true;
  };
  return [isOpen, onPress];
}

export type ChatReasoningProps = {
  /**
   * The line that opens it: `Thought for 8 seconds`. Without it, `Thinking` while it comes in and
   * `Thought process` after.
   */
  label?: ReactNode;
  /** It is still coming in: it is open, and closes when this is over, unless the person chose. */
  streaming?: boolean;
  /** Whether it starts open. */
  open?: boolean;
  /** What the assistant thought. Text, or what the app draws from Markdown. */
  children: ReactNode;
};

/**
 * What an assistant thought before it answered, folded away below one line. Put it into a
 * `ChatMessage`, above the answer.
 */
export function ChatReasoning({
  label,
  streaming = false,
  open = false,
  children,
}: ChatReasoningProps) {
  const words = useWords();
  const foldRef = useRef<HTMLDetailsElement>(null);
  const [isOpen, onPress] = useFold(foldRef, open || streaming);
  return (
    <details ref={foldRef} className={s['fold']} open={isOpen}>
      <summary className={s['line']} onClick={onPress}>
        <Icon name={SparklesIcon} />
        <span className={cx(streaming && s['is-coming'])}>
          {label ?? (streaming ? words.thinking : words.thought)}
        </span>
        <span className={s['arrow']}>
          <Icon name={ChevronRightIcon} />
        </span>
      </summary>
      <div className={s['thought']}>{children}</div>
    </details>
  );
}

/** How far a tool is. `waiting`: it runs only after the person allows it. */
export type ChatToolState = 'running' | 'waiting' | 'done' | 'failed' | 'denied';

export type ChatToolProps = {
  /** What it does, in words: `Search the web`. */
  name: string;
  /** What it is called with, in short, beside the name: the words of a search, the name of a file. */
  detail?: ReactNode;
  state?: ChatToolState;
  /** Says the state in place of `Running`, `Done`, `Failed`, `Waiting for your answer`, `Not run`. */
  stateLabel?: string;
  /** An icon in place of the check mark that it shows once it is `done`. */
  icon?: IconLike;
  /** While it is `waiting`, what is asked, above the buttons: `Send this email to Mio?` */
  question?: ReactNode;
  /** With these, a `waiting` tool shows the buttons. The app then sets the next `state`. */
  onAllow?: () => void;
  onDeny?: () => void;
  allowLabel?: string;
  denyLabel?: string;
  /** Whether what went in and what came out starts open. */
  open?: boolean;
  /** What went in and what came out, folded away: a `CodeBlock`, a `Table`, a picture. */
  children?: ReactNode;
};

/**
 * Something an assistant does besides writing: a search, a calculation, a call to another service.
 * It shows how far it is, and asks first where the app wants the person to allow it.
 */
export function ChatTool({
  name,
  detail,
  state = 'done',
  stateLabel,
  icon,
  question,
  onAllow,
  onDeny,
  allowLabel,
  denyLabel,
  open = false,
  children,
}: ChatToolProps) {
  const words = useWords();
  const list = useContext(ChatListContext);
  const rootRef = useRef<HTMLDivElement>(null);
  const wasRef = useRef<ChatToolState | undefined>(undefined);
  const said =
    stateLabel ??
    {
      running: words.toolRunning,
      waiting: words.toolWaiting,
      done: words.done,
      failed: words.toolFailed,
      denied: words.toolDenied,
    }[state];
  useEffect(() => {
    const was = wasRef.current;
    wasRef.current = state;
    if (list === undefined || was === state) return;
    // A question must not wait for the end of the reply to be heard, nor what became of it
    if (state !== 'waiting' && was !== 'waiting') return;
    if (was === undefined) {
      // One of the first messages, or of those from before that `ChatMessages` loads later
      if (!list.isDrawn()) return;
      if (rootRef.current !== null && list.isFromBefore(rootRef.current)) return;
    }
    list.say(`${name}, ${said}`);
  }, [state, list, name, said]);
  /** The buttons go away with the answer, so the focus goes to the tool they belonged to. */
  const answer = (tell: (() => void) | undefined) => (): void => {
    rootRef.current?.focus();
    tell?.();
  };
  const mark =
    state === 'running' ? (
      <Spinner size="s" />
    ) : (
      <Icon
        name={
          state === 'done'
            ? (icon ?? CircleCheckIcon)
            : state === 'waiting'
              ? TerminalIcon
              : CircleAlertIcon
        }
      />
    );
  const head = (
    <>
      <span className={s['mark']}>{mark}</span>
      <span className={s['name']}>{name}</span>
      {detail === undefined ? null : <span className={s['detail']}>{detail}</span>}
      <span className={s['state']}>{said}</span>
    </>
  );
  const asks = state === 'waiting' && (onAllow !== undefined || onDeny !== undefined);
  return (
    <div
      ref={rootRef}
      className={cx(s['tool'], s[`is-${state}`])}
      role="group"
      aria-label={name}
      tabIndex={-1}
    >
      {children === undefined ? (
        <div className={s['line']}>{head}</div>
      ) : (
        <details className={s['fold']} open={open}>
          <summary className={s['line']}>
            {head}
            <span className={s['arrow']}>
              <Icon name={ChevronRightIcon} />
            </span>
          </summary>
          <div className={s['inside']}>{children}</div>
        </details>
      )}
      {asks ? (
        <div className={s['ask']}>
          {question === undefined ? null : <p className={s['question']}>{question}</p>}
          <div className={s['answers']}>
            {onAllow === undefined ? null : (
              <Button tone="primary" size="s" onClick={answer(onAllow)}>
                {allowLabel ?? words.allow}
              </Button>
            )}
            {onDeny === undefined ? null : (
              <Button size="s" onClick={answer(onDeny)}>
                {denyLabel ?? words.deny}
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export type ChatSource = {
  title: string;
  /** Where it is. Only an address of the web or of the site itself becomes a link. */
  href: string;
  /** The name of the site, after the title: `example.com`. */
  site?: string;
};

export type ChatSourcesProps = {
  /** The pages, in the order of the numbers that the answer uses for them. */
  items: readonly ChatSource[];
  /** The line that opens them, in place of `3 sources`. */
  label?: ReactNode;
  open?: boolean;
  /** Links open in a new tab, so that the conversation stays. */
  newTab?: boolean;
};

/** An address a text from anybody may link to: the web, or a page of the site itself. */
const isSafe = (href: string): boolean => /^https?:\/\//iu.test(href) || !/^[^/?#]*:/u.test(href);

/** The pages an answer was taken from, numbered, folded away below one line. */
export function ChatSources({ items, label, open = false, newTab = false }: ChatSourcesProps) {
  const words = useWords();
  const to = newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};
  return (
    <details className={s['fold']} open={open}>
      <summary className={s['line']}>
        <Icon name={GlobeIcon} />
        <span>{label ?? words.sources(items.length)}</span>
        <span className={s['arrow']}>
          <Icon name={ChevronRightIcon} />
        </span>
      </summary>
      <ol className={s['sources']}>
        {items.map(({ title, href, site }, at) => (
          // oxlint-disable-next-line react/no-array-index-key -- a model may name the same page twice
          <li key={at}>
            {isSafe(href) ? (
              <a href={href} {...to}>
                {title}
              </a>
            ) : (
              <span>{title}</span>
            )}
            {site === undefined ? null : <span className={s['site']}>{site}</span>}
          </li>
        ))}
      </ol>
    </details>
  );
}
