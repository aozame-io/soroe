/** What the lists to choose from have in common: finding an item, and the keys that go through them. */
import type { IconLike } from './icon';

/** One thing to choose. Keep items of one `group` next to each other. */
export type ListItem = {
  id: string;
  title: string;
  /** A second line, smaller. */
  description?: string;
  icon?: IconLike;
  /** Other words that find it. */
  keywords?: string;
  group?: string;
  disabled?: boolean;
};

/**
 * So that what is typed without care finds it: half-width and full-width, capital and small letters,
 * `resume` and `résumé`, `strasse` and `Straße`, ひらがな and カタカナ. The marks of other scripts
 * stay, where they make another letter: が is not か.
 */
export const plain = (text: string): string =>
  text
    .normalize('NFKD')
    .toLowerCase()
    .replaceAll(/[\u0300-\u036F]/gu, '')
    .replaceAll('ß', 'ss')
    .replaceAll(/[\u30A1-\u30F6]/gu, (kana) =>
      String.fromCodePoint((kana.codePointAt(0) ?? 0) - 0x60),
    )
    .normalize('NFKC')
    .trim();

/** The items that have every word of `text` in them. */
export function matching<T extends ListItem>(items: readonly T[], text: string): readonly T[] {
  const words = plain(text).split(/\s+/u);
  return items.filter((item) => {
    const all = plain([item.title, item.keywords ?? '', item.group ?? ''].join(' '));
    return words.every((word) => all.includes(word));
  });
}

export type Move = 'next' | 'previous' | 'first' | 'last';

/** The item a move leads to. Past the end it goes round, and never to one that is off. */
export function moved(
  items: readonly ListItem[],
  from: string | undefined,
  to: Move,
): string | undefined {
  const on = items.filter((item) => item.disabled !== true);
  const at = on.findIndex(({ id }) => id === from);
  if (to === 'first' || (to === 'next' && at === on.length - 1)) return on[0]?.id;
  if (to === 'last' || (to === 'previous' && at <= 0)) return on.at(-1)?.id;
  return on[to === 'next' ? at + 1 : at - 1]?.id;
}

/** The next item that starts with the letters that were typed. One letter goes on to the next. */
export function startingWith(
  items: readonly ListItem[],
  from: string | undefined,
  typed: string,
): string | undefined {
  const on = items.filter((item) => item.disabled !== true);
  const at = on.findIndex(({ id }) => id === from);
  // More letters may still mean the same item
  const start = typed.length > 1 ? Math.max(at, 0) : at + 1;
  const letters = plain(typed);
  return [...on.slice(start), ...on.slice(0, start)].find(({ title }) =>
    plain(title).startsWith(letters),
  )?.id;
}

/** What is used of a key event, which each framework types in its own way. */
export type ListKeyEvent = Pick<
  KeyboardEvent,
  'altKey' | 'ctrlKey' | 'key' | 'metaKey' | 'preventDefault' | 'shiftKey' | 'stopPropagation'
>;

/** Takes the key: neither the page, nor the dialog around the list, does something for it. */
export function takeKey(e: ListKeyEvent): void {
  e.preventDefault();
  e.stopPropagation();
}

/** Whether the key is for the input method: Enter then takes a Japanese word, not an item. */
export function isComposing(e: object): boolean {
  const event = 'nativeEvent' in e ? e.nativeEvent : e;
  return event instanceof KeyboardEvent && event.isComposing;
}

export const ARROWS: Partial<Record<string, Move>> = { ArrowDown: 'next', ArrowUp: 'previous' };
export const LIST_MOVES: Partial<Record<string, Move>> = { ...ARROWS, Home: 'first', End: 'last' };
