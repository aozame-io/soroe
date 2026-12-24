/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { SmileIcon } from '#icons';
import { useEffect, useId, useRef, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { IconButton } from '../button';
import { useLocale, useWords } from './context';
import { AUTO, holdPopover } from './popup';

import m from '../../src/motion.module.css';
import s from './chatReactions.module.css';

export type Reaction = {
  emoji: string;
  /** What screen readers call it: `Thumbs up`. Left out, they read the emoji in their own words. */
  label?: string;
  count: number;
  /** The person at the screen is one of them. */
  mine?: boolean;
  /** Who they are, as far as the app knows. */
  names?: readonly string[];
};

export type ChatReactionsProps = {
  items: readonly Reaction[];
  /** Told the emoji that is pressed: put it there, or take it back if it is `mine`. Without it they only show. */
  onToggle?: (emoji: string) => void;
  /** After them: a `ReactionButton`. */
  children?: ReactNode;
};

/** The reactions to a message, each with how many people it is from. Put them in the `actions` of it. */
export function ChatReactions({ items, onToggle, children }: ChatReactionsProps) {
  const words = useWords();
  const list = new Intl.ListFormat(useLocale(undefined), { type: 'conjunction' });
  const ref = useRef<HTMLSpanElement>(null);
  /** Where the focus goes when the one that was pressed is taken away with it. */
  const messageRef = useRef<HTMLElement | null>(null);
  const shown = items.filter((item) => item.count > 0);
  const key = shown.map((item) => item.emoji).join(' ');
  useEffect(() => {
    const message = messageRef.current;
    messageRef.current = null;
    if (message === null || document.activeElement !== document.body) return;
    const next = ref.current?.querySelector<HTMLElement>('button') ?? message;
    if (next === message) message.tabIndex = -1;
    next.focus();
  }, [key]);
  if (shown.length === 0 && children === undefined) return null;
  return (
    <span ref={ref} className={s['reactions']}>
      {shown.map(({ emoji, label = emoji, count, mine = false, names = [] }) => {
        const who = names.length === 0 ? '' : list.format(names);
        const name = [words.reacted(label, count), who].filter((text) => text !== '').join(': ');
        const look = {
          className: cx(s['reaction'], mine && s['is-mine']),
          'aria-label': name,
          title: who === '' ? undefined : who,
        };
        const inside = (
          <>
            <span className={s['emoji']}>{emoji}</span>
            <span>{count}</span>
          </>
        );
        return onToggle === undefined ? (
          <span key={emoji} role="img" {...look}>
            {inside}
          </span>
        ) : (
          <button
            key={emoji}
            type="button"
            {...look}
            aria-pressed={ariaBool(mine)}
            onClick={() => {
              messageRef.current = ref.current?.closest('article') ?? null;
              onToggle(emoji);
            }}
          >
            {inside}
          </button>
        );
      })}
      {children}
    </span>
  );
}

export type ReactionButtonProps = {
  /** The few that are at hand. A string, or with the name for screen readers. */
  emojis: readonly (string | Pick<Reaction, 'emoji' | 'label'>)[];
  /** Told the one that is chosen. The panel closes. */
  onChoose: (emoji: string) => void;
  /** The name of the button: `Add a reaction`. */
  label?: string;
  /** Below them, for more: a picker with all of them. */
  children?: ReactNode;
};

/** A button that opens a few emoji to react with. For the `tools` of a message, and after its reactions. */
export function ReactionButton({ emojis, onChoose, label, children }: ReactionButtonProps) {
  const words = useWords();
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current === null ? undefined : holdPopover(ref.current, 'center')), []);
  // The browser opens it and gives the focus back
  const opener: Record<string, string> = { command: 'toggle-popover', commandfor: id };
  const name = label ?? words.react;
  return (
    <span className={s['anchor']}>
      <IconButton {...opener} icon={<SmileIcon />} label={name} />
      <div
        {...AUTO}
        ref={ref}
        id={id}
        className={cx(s['panel'], m['pops'])}
        role="dialog"
        aria-label={name}
      >
        <div className={s['row']}>
          {emojis.map((item) => {
            const { emoji, label: own } = typeof item === 'string' ? { emoji: item } : item;
            return (
              <button
                key={emoji}
                type="button"
                className={s['choice']}
                title={own}
                aria-label={own}
                onClick={() => {
                  ref.current?.hidePopover();
                  onChoose(emoji);
                }}
              >
                {emoji}
              </button>
            );
          })}
        </div>
        {children}
      </div>
    </span>
  );
}
