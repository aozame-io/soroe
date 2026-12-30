/**
 * Keyboard shortcuts written as Storybook key collections: `['alt', 'F']`, `['M']`,
 * `[controlOrMetaKey(), 'K']`. Modifiers are `alt`, `control`, `meta` and `shift`; the last item
 * is the key (letters in upper case, `ArrowUp`, `escape`, `space`, …).
 */
export type KeyCollection = readonly string[];

/** A key press: Ctrl and ⌘ both count as `meta` (Storybook binds both). */
export type KeyEventLike = {
  key: string;
  code?: string | undefined;
  alt: boolean;
  meta: boolean;
  shift: boolean;
};

const isMac = (): boolean =>
  typeof navigator !== 'undefined' && /mac|iphone|ipad/iu.test(navigator.platform);

/** `meta` on macOS, `control` elsewhere (as Storybook's `controlOrMetaKey`). */
export function controlOrMetaKey(): 'meta' | 'control' {
  return isMac() ? 'meta' : 'control';
}

/** Punctuation keys by `KeyboardEvent.code`: Shift+, types `<`, but the shortcut is `⇧ ,`. */
export const PUNCTUATION: Record<string, string> = {
  Comma: ',',
  Period: '.',
  Slash: '/',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Minus: '-',
  Equal: '=',
  Backquote: '`',
};

/** The keys an event can stand for: `e.key`, and the physical key (Alt+F types `ƒ` on macOS). */
function eventKeys(e: KeyEventLike): string[] {
  const named: Record<string, string> = { ' ': 'space', Escape: 'escape' };
  const keys = [named[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : e.key)];
  const code = e.code ?? '';
  const physical =
    /^Key([A-Z])$/u.exec(code)?.[1] ?? /^Digit(\d)$/u.exec(code)?.[1] ?? PUNCTUATION[code];
  if (physical !== undefined) keys.push(physical);
  return keys;
}

function normalize(key: string): string {
  return key.length === 1 ? key.toUpperCase() : key;
}

export function matchShortcut(e: KeyEventLike, keys: KeyCollection): boolean {
  const key = keys.at(-1);
  if (key === undefined) return false;
  const mods = new Set(keys.slice(0, -1));
  const wanted = {
    alt: mods.has('alt'),
    meta: mods.has('meta') || mods.has('control'),
    shift: mods.has('shift'),
  };
  // `?` needs Shift on most layouts: a symbol key ignores Shift unless the shortcut names it.
  const symbol = key.length === 1 && !/[a-z0-9]/iu.test(key);
  const modifiersMatch =
    e.alt === wanted.alt &&
    e.meta === wanted.meta &&
    (e.shift === wanted.shift || (symbol && !wanted.shift));
  return modifiersMatch && eventKeys(e).includes(normalize(key));
}

/** Text for menus and titles: `⌥ F` / `alt F`. */
export function shortcutLabel(keys: KeyCollection): string {
  const mac = isMac();
  const sym: Record<string, string> = mac
    ? { alt: '⌥', control: '⌃', meta: '⌘', shift: '⇧' }
    : { alt: 'alt', control: 'ctrl', meta: 'meta', shift: 'shift' };
  return keys.map((k) => sym[k] ?? k).join(' ');
}
