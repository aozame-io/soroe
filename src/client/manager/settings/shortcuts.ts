/**
 * Keyboard shortcuts, with Storybook's default bindings (Storybook 11) as key collections. The user
 * can rebind them on the shortcuts page (`?path=/settings/shortcuts`); the bindings are kept in
 * localStorage, like Storybook's.
 *
 * Ctrl and ⌘ count as the same modifier ("meta"), as Storybook binds both.
 */
import { isRecord, stringArray } from '../../../guards';
import { t } from '../../i18n';
import { store } from '../store';
import {
  type KeyCollection,
  type KeyEventLike,
  matchShortcut as matches,
  PUNCTUATION,
} from './shortcut';

const DEFAULT_SHORTCUTS = {
  fullScreen: ['alt', 'F'],
  togglePanel: ['alt', 'A'],
  panelPosition: ['alt', 'D'],
  toggleNav: ['alt', 'S'],
  toolbar: ['alt', 'T'],
  search: ['meta', 'K'],
  focusNav: ['1'],
  focusIframe: ['2'],
  focusPanel: ['3'],
  prevComponent: ['alt', 'ArrowUp'],
  nextComponent: ['alt', 'ArrowDown'],
  prevStory: ['alt', 'ArrowLeft'],
  nextStory: ['alt', 'ArrowRight'],
  shortcutsPage: ['meta', 'shift', ','],
  aboutPage: ['meta', ','],
  collapseAll: ['meta', 'shift', 'ArrowUp'],
  expandAll: ['meta', 'shift', 'ArrowDown'],
  contextMenu: ['meta', 'shift', 'U'],
  remount: ['alt', 'R'],
  openInEditor: ['alt', 'shift', 'E'],
  openInIsolation: ['alt', 'shift', 'I'],
  copyStoryLink: ['alt', 'shift', 'L'],
  goToPreviousLandmark: ['shift', 'F6'],
  goToNextLandmark: ['F6'],
  escape: ['escape'],
} satisfies Record<string, KeyCollection>;

export type ShortcutAction = keyof typeof DEFAULT_SHORTCUTS;

export type KeyCombo = KeyEventLike;

const ACTIONS = Object.keys(DEFAULT_SHORTCUTS).filter(
  (k): k is ShortcutAction => k in DEFAULT_SHORTCUTS,
);

/** Names on the shortcuts page, as Storybook's. Actions without one are not listed there. */
export const shortcutLabels = (): Partial<Record<ShortcutAction, string>> => ({
  fullScreen: t('Go full screen'),
  togglePanel: t('Toggle addons'),
  panelPosition: t('Toggle addons orientation'),
  toggleNav: t('Toggle sidebar'),
  toolbar: t('Toggle toolbar'),
  search: t('Focus search'),
  focusNav: t('Focus sidebar'),
  focusIframe: t('Focus preview area'),
  focusPanel: t('Focus addons'),
  prevComponent: t('Previous component or page'),
  nextComponent: t('Next component or page'),
  prevStory: t('Previous story'),
  nextStory: t('Next story'),
  shortcutsPage: t('Go to shortcuts page'),
  aboutPage: t('Go to about page'),
  collapseAll: t('Collapse all items on sidebar'),
  expandAll: t('Expand all items on sidebar'),
  remount: t('Reload story'),
  openInEditor: t('Open story in editor'),
  openInIsolation: t('Open story in isolation'),
  copyStoryLink: t('Copy story link to clipboard'),
  goToPreviousLandmark: t('Go to previous landmark'),
  goToNextLandmark: t('Go to next landmark'),
});

/** F6 / Shift+F6 cannot be rebound (Storybook's are hard-coded too). */
export const FIXED_SHORTCUTS = new Set<string>(['goToPreviousLandmark', 'goToNextLandmark']);

const STORE_KEY = 'shortcuts';

/** The user's bindings by action (core) or `<addon>-<action>` (addon shortcuts). */
function overrides(): Record<string, KeyCollection> {
  const raw = store.get(STORE_KEY);
  if (!isRecord(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).flatMap(([k, v]) => {
      const keys = stringArray(v);
      return keys === undefined || keys.length === 0 ? [] : [[k, keys]];
    }),
  );
}

/** The current binding of a core action or an addon shortcut (`defaults` when unchanged). */
export function keysOf(id: string, defaults?: KeyCollection): KeyCollection {
  const fallback = (DEFAULT_SHORTCUTS as Record<string, KeyCollection | undefined>)[id];
  return overrides()[id] ?? defaults ?? fallback ?? [];
}

export function setShortcut(id: string, keys: KeyCollection): void {
  store.set(STORE_KEY, { ...overrides(), [id]: keys });
}

export function restoreShortcut(id: string): void {
  store.set(STORE_KEY, Object.fromEntries(Object.entries(overrides()).filter(([k]) => k !== id)));
}

export function restoreAllShortcuts(): void {
  store.set(STORE_KEY, {});
}

/** Every core binding, as `api.getShortcutKeys()` returns them. */
export function shortcutKeys(): Record<ShortcutAction, KeyCollection> {
  const result: Record<ShortcutAction, KeyCollection> = { ...DEFAULT_SHORTCUTS };
  ACTIONS.forEach((action) => {
    result[action] = keysOf(action);
  });
  return result;
}

/**
 * The core action for a key press. A symbol key ignores the Shift it needs (`⌘ ,` also matches
 * `⌘ ⇧ ,`), so an action whose Shift matches exactly wins.
 */
export function matchShortcut(c: KeyCombo): ShortcutAction | undefined {
  const hits = ACTIONS.filter((a) => matches(c, keysOf(a)));
  return hits.find((a) => keysOf(a).includes('shift') === c.shift) ?? hits[0];
}

const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock']);

/** The key collection a key press stands for, or `undefined` for a bare modifier. */
export function eventToShortcut(c: KeyCombo): KeyCollection | undefined {
  if (MODIFIER_KEYS.has(c.key)) return undefined;
  const code = c.code ?? '';
  const named: Record<string, string> = { ' ': 'space', Escape: 'escape' };
  const key =
    /^Key(?<k>[A-Z])$/u.exec(code)?.groups?.['k'] ??
    /^Digit(?<k>\d)$/u.exec(code)?.groups?.['k'] ??
    PUNCTUATION[code] ??
    named[c.key] ??
    (c.key.length === 1 ? c.key.toUpperCase() : c.key);
  const mods = [c.meta ? 'meta' : '', c.shift ? 'shift' : '', c.alt ? 'alt' : ''];
  return [...mods.filter((m) => m !== ''), key];
}

const normalizedKeys = (k: KeyCollection): string =>
  [
    ...k
      .slice(0, -1)
      .map((m) => (m === 'control' ? 'meta' : m))
      .toSorted(),
    k.at(-1),
  ].join('+');

/** Whether two bindings are the same keys (modifier order does not matter). */
export function sameKeys(a: KeyCollection, b: KeyCollection): boolean {
  return normalizedKeys(a) === normalizedKeys(b);
}

const isMac = (): boolean => /Mac|iP/u.test(navigator.platform);

/** Label like Storybook's: `⌥ S`, `⌘ K` (Ctrl off macOS). */
export function keysLabel(keys: KeyCollection, mac = isMac()): string {
  const names: Record<string, string> = {
    alt: mac ? '⌥' : 'Alt',
    shift: '⇧',
    meta: mac ? '⌘' : 'Ctrl',
    control: mac ? '⌃' : 'Ctrl',
    escape: 'Esc',
    space: 'Space',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
  };
  return keys.map((p) => names[p] ?? p).join(' ');
}

export function shortcutLabel(action: ShortcutAction, mac = isMac()): string {
  return keysLabel(keysOf(action), mac);
}
