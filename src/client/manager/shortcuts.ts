/**
 * Keyboard shortcuts, with Storybook's default bindings (Storybook 9+).
 *
 * Letters are read from `KeyboardEvent.code` so Alt+S works on macOS too, where `key` is "ß".
 * Ctrl and ⌘ count as the same modifier ("meta"), as Storybook binds both.
 */

const ACTIONS = [
  'fullScreen',
  'togglePanel',
  'panelPosition',
  'toggleNav',
  'toolbar',
  'search',
  'focusNav',
  'focusIframe',
  'focusPanel',
  'prevComponent',
  'nextComponent',
  'prevStory',
  'nextStory',
  'collapseAll',
  'expandAll',
  'remount',
  'openInIsolation',
  'copyStoryLink',
  'escape',
] as const;

export type ShortcutAction = (typeof ACTIONS)[number];

const DEFAULT_SHORTCUTS: Record<ShortcutAction, string> = {
  fullScreen: 'alt+F',
  togglePanel: 'alt+A',
  panelPosition: 'alt+D',
  toggleNav: 'alt+S',
  toolbar: 'alt+T',
  search: 'meta+K',
  focusNav: '1',
  focusIframe: '2',
  focusPanel: '3',
  prevComponent: 'alt+ArrowUp',
  nextComponent: 'alt+ArrowDown',
  prevStory: 'alt+ArrowLeft',
  nextStory: 'alt+ArrowRight',
  collapseAll: 'meta+shift+ArrowUp',
  expandAll: 'meta+shift+ArrowDown',
  remount: 'alt+R',
  openInIsolation: 'alt+shift+I',
  copyStoryLink: 'alt+shift+L',
  escape: 'Escape',
};

export type KeyCombo = {
  key: string;
  code?: string | undefined;
  shift: boolean;
  alt: boolean;
  meta: boolean;
};

const LETTER = /^Key(?<k>[A-Z])$/u;
const DIGIT = /^Digit(?<k>\d)$/u;

/** The physical key name: `K`, `1`, `ArrowUp`, `Escape`... */
function keyName(c: KeyCombo): string {
  const code = c.code ?? '';
  const named = LETTER.exec(code)?.groups?.['k'] ?? DIGIT.exec(code)?.groups?.['k'];
  if (named !== undefined) return named;
  return c.key.length === 1 ? c.key.toUpperCase() : c.key;
}

/** Normalized "meta+shift+alt+KEY" form of a combo; the bindings above are parsed into the same form. */
function comboString(c: KeyCombo): string {
  const mods = [c.meta ? 'meta' : '', c.shift ? 'shift' : '', c.alt ? 'alt' : ''];
  return [...mods.filter((m) => m !== ''), keyName(c)].join('+');
}

function normalize(binding: string): string {
  const parts = binding.split('+');
  const key = parts.at(-1) ?? '';
  return comboString({
    key,
    code: undefined,
    meta: parts.includes('meta'),
    shift: parts.includes('shift'),
    alt: parts.includes('alt'),
  });
}

const BY_COMBO = new Map(ACTIONS.map((action) => [normalize(DEFAULT_SHORTCUTS[action]), action]));

export function matchShortcut(c: KeyCombo): ShortcutAction | undefined {
  return BY_COMBO.get(comboString(c));
}

/** Label for tooltips, like Storybook's: `⌥ S`, `⌘ K` (Ctrl off macOS). */
export function shortcutLabel(
  action: ShortcutAction,
  mac = /Mac|iP/u.test(navigator.platform),
): string {
  return DEFAULT_SHORTCUTS[action]
    .split('+')
    .map((p) => {
      if (p === 'alt') return mac ? '⌥' : 'Alt';
      if (p === 'shift') return '⇧';
      if (p === 'meta') return mac ? '⌘' : 'Ctrl';
      return { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[p] ?? p;
    })
    .join(' ');
}
