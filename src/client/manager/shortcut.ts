/**
 * Keyboard shortcuts written as Storybook key collections: `['alt', 'F']`, `['M']`,
 * `[controlOrMetaKey(), 'K']`. Modifiers are `alt`, `control`, `meta` and `shift`; the last item
 * is the key (letters in upper case, `ArrowUp`, `escape`, `space`, …).
 */
export type KeyCollection = readonly string[];

export type KeyEventLike = {
  key: string;
  code?: string | undefined;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
};

const MODIFIERS = ['alt', 'control', 'meta', 'shift'] as const;

const isMac = (): boolean =>
  typeof navigator !== 'undefined' && /mac|iphone|ipad/iu.test(navigator.platform);

/** `meta` on macOS, `control` elsewhere (as Storybook's `controlOrMetaKey`). */
export function controlOrMetaKey(): 'meta' | 'control' {
  return isMac() ? 'meta' : 'control';
}

/** The keys an event can stand for: `e.key`, and the physical key (Alt+F types `ƒ` on macOS). */
function eventKeys(e: KeyEventLike): string[] {
  const named: Record<string, string> = { ' ': 'space', Escape: 'escape' };
  const keys = [named[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : e.key)];
  const code = e.code ?? '';
  const physical = /^Key([A-Z])$/u.exec(code)?.[1] ?? /^Digit(\d)$/u.exec(code)?.[1];
  if (physical !== undefined) keys.push(physical);
  return keys;
}

function normalize(key: string): string {
  return key.length === 1 ? key.toUpperCase() : key;
}

export function matchShortcut(e: KeyEventLike, keys: KeyCollection): boolean {
  const key = keys.at(-1);
  if (key === undefined) return false;
  const wanted = new Set(keys.slice(0, -1));
  const pressed = { alt: e.altKey, control: e.ctrlKey, meta: e.metaKey, shift: e.shiftKey };
  // `?` needs Shift on most layouts: a symbol key ignores Shift unless the shortcut names it.
  const symbol = key.length === 1 && !/[a-z0-9]/iu.test(key);
  const modifiersMatch = MODIFIERS.every(
    (m) => (symbol && m === 'shift' && !wanted.has('shift')) || pressed[m] === wanted.has(m),
  );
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
