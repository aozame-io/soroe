/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from '#jsx';

import { LIST_MOVES, moved, type ListItem } from '../listNav';
import { Avatar } from './avatar';
import { isConverting, sendKeyOf, type SendKey } from './chatKeys';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { mentionAt, type Mention } from './mentionAt';
import { optionId } from './optionId';
import { Options } from './options';
import { keepFocus } from './popup';

import s from './chatMentions.module.css';

export type MentionPerson = {
  /** What is written after the `@`: `Ada Lovelace`, `everyone`. */
  name: string;
  /** A second line: what they do, or whom `everyone` reaches. */
  detail?: string;
  src?: string;
  /** Other words that find them: how the name is read, a short name. */
  keywords?: string;
};

export type ChatMentionsProps = {
  /** What is chosen from, for screen readers: `People to mention`. */
  label: string;
  /** Who can be mentioned, those who wrote last first. */
  people: readonly MentionPerson[];
  /** Told who is chosen. The name is in the text already. */
  onMention?: (person: MentionPerson) => void;
  /** The `ChatInput`. */
  children: ReactNode;
};

type Item = ListItem & { person: MentionPerson };
const itemOf = (person: MentionPerson, id: string): Item => ({
  id,
  title: person.name,
  person,
  ...(person.detail === undefined ? {} : { description: person.detail }),
  ...(person.keywords === undefined ? {} : { keywords: person.keywords }),
});
/** People can have the same name, so each is told apart by how many before them have it. */
function itemsOf(people: readonly MentionPerson[]): Item[] {
  const seen = new Map<string, number>();
  return people.map((person) => {
    const before = seen.get(person.name) ?? 0;
    seen.set(person.name, before + 1);
    return itemOf(person, `${person.name} ${before}`);
  });
}
const picture = ({ person: { name, src } }: Item): ReactNode => (
  <Avatar name={name} size="s" isNamed {...(src === undefined ? {} : { src })} />
);

/** What is looked at in a key, before the field gets it. */
const isPlainKey = (e: SendKey): boolean =>
  !isConverting(e) && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;

/**
 * Around a `ChatInput`: writing `@` opens a list of people above the field. The arrows go through it,
 * Enter or Tab puts the name into the text, Escape closes it. Enter sends only while it is closed.
 */
export function ChatMentions({ label, people, onMention, children }: ChatMentionsProps) {
  const words = useWords();
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Mention<Item> | undefined>(undefined);
  const [active, setActive] = useState<string | undefined>(undefined);
  const items = useMemo(() => itemsOf(people), [people]);
  /** The sign whose list was closed with Escape: it stays closed for the rest of that name. */
  const closedRef = useRef<number | undefined>(undefined);
  const fieldOf = (): HTMLTextAreaElement | null => ref.current?.querySelector('textarea') ?? null;

  const look = (): void => {
    const field = fieldOf();
    if (field === null) return;
    const { selectionStart: caret, selectionEnd: end, value } = field;
    const found = caret === end ? mentionAt(value, caret, items) : undefined;
    if (found?.from !== closedRef.current) closedRef.current = undefined;
    const next = closedRef.current === undefined ? found : undefined;
    setOpen(next);
    setActive((had) =>
      next?.items.some((item) => item.id === had) === true ? had : next?.items[0]?.id,
    );
  };
  const choose = (item: Item | undefined): void => {
    const field = fieldOf();
    if (field === null || open === undefined || item === undefined) return;
    field.setRangeText(`@${item.title} `, open.from, field.selectionStart, 'end');
    setOpen(undefined);
    // The field and the app hear of it as if it was typed
    field.dispatchEvent(new Event('input', { bubbles: true }));
    onMention?.(item.person);
  };
  const onKey = (e: KeyboardEvent): void => {
    if (open === undefined || !isPlainKey(sendKeyOf(e))) return;
    const move = e.key === 'Home' || e.key === 'End' ? undefined : LIST_MOVES[e.key];
    if (move !== undefined) setActive(moved(open.items, active, move));
    else if (e.key === 'Enter' || e.key === 'Tab') {
      choose(open.items.find((item) => item.id === active));
    } else if (e.key === 'Escape') {
      closedRef.current = open.from;
      setOpen(undefined);
    } else return;
    // Not also a new line, a message that is sent or a dialog that closes
    e.preventDefault();
    e.stopPropagation();
  };

  // Listened to here and not as props: before the field itself, and whatever draws the field
  const heardRef = useRef({ look, onKey });
  // Not `useEffect`: a key that comes before the next frame would meet the list as it was before
  useLayoutEffect(() => {
    heardRef.current = { look, onKey };
  });
  useEffect(() => {
    const around = ref.current;
    if (around === null) return undefined;
    const onLook = (): void => heardRef.current.look();
    const onKeyDown = (e: KeyboardEvent): void => heardRef.current.onKey(e);
    const onLeave = (): void => setOpen(undefined);
    around.addEventListener('input', onLook);
    around.addEventListener('click', onLook);
    around.addEventListener('keyup', onLook);
    around.addEventListener('keydown', onKeyDown, true);
    around.addEventListener('focusout', onLeave);
    return () => {
      around.removeEventListener('input', onLook);
      around.removeEventListener('click', onLook);
      around.removeEventListener('keyup', onLook);
      around.removeEventListener('keydown', onKeyDown, true);
      around.removeEventListener('focusout', onLeave);
    };
  }, []);

  const activeId = open === undefined ? undefined : optionId(id, open.items, active);
  const isOpen = open !== undefined;
  useEffect(() => {
    // The field is drawn by somebody else, so it is told here what belongs to it
    const field = fieldOf();
    const tell = (name: string, value: string | undefined): void => {
      if (value === undefined) field?.removeAttribute(name);
      else field?.setAttribute(name, value);
    };
    tell('aria-autocomplete', 'list');
    tell('aria-controls', isOpen ? id : undefined);
    tell('aria-activedescendant', activeId);
  }, [id, isOpen, activeId]);

  return (
    <div ref={ref} className={s['mentions']}>
      {open === undefined ? null : (
        <Options
          id={id}
          className={s['list']}
          aria-label={label}
          items={open.items}
          active={active}
          selected={[]}
          onChoose={choose}
          onMouseDown={keepFocus}
          before={picture}
        />
      )}
      {children}
      <VisuallyHidden status>
        {open === undefined ? '' : words.found(open.items.length)}
      </VisuallyHidden>
    </div>
  );
}
