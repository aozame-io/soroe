/**
 * Accessibility tab ↔ highlight feature, as in Storybook's a11y addon: outline the elements of the
 * open list (violations, passes or inconclusive) in the story (toggle in the tab), "Jump to
 * element", and the highlight menu's "Learn how to resolve this violation" opening that rule in the tab.
 */
import {
  HIGHLIGHT,
  HIGHLIGHT_MENU_CLICK,
  type HighlightMenuItem,
  REMOVE_HIGHLIGHT,
  SCROLL_INTO_VIEW,
} from '../../../highlightApi';
import type { A11yResults, A11yViolation } from '../../../shared/channel/channel';
import { t } from '../../common/i18n';
import type { App } from '../app';
import { listen, send } from '../registry';
import { state, store } from '../state';

const A11Y_HIGHLIGHT_ID = 'storybook/a11y/others';
/** These usually cover the whole page, so they are never outlined. */
const UNHIGHLIGHTED = new Set(['html', 'body', 'main']);
const COLORS: Record<keyof A11yResults, string> = {
  violations: '#e53d00',
  passes: '#1f9d55',
  incomplete: '#c98a00',
};

export const LISTS = ['violations', 'passes', 'incomplete'] as const;

let highlighted = false;
let list: keyof A11yResults = 'violations';
/** `<list>.<rule>`, as in the ids of the highlight menu. */
let selected: string | undefined;
let sent = '';

export const isHighlighted = (): boolean => highlighted;
export const isSelected = (rule: string): boolean => selected === `${list}.${rule}`;
export const openList = (): keyof A11yResults => list;

function menu(results: A11yViolation[]): HighlightMenuItem[][] {
  return results.map((v) => {
    const selectors = v.nodes.map((n) => n.target);
    return [
      { id: `${list}.${v.id}:info`, title: v.help, description: v.id, selectors },
      {
        id: `${list}.${v.id}`,
        iconLeft: 'info',
        iconRight: 'shareAlt',
        title:
          list === 'violations'
            ? t('Learn how to resolve this violation')
            : t('Show this check in the panel'),
        clickable: true,
        selectors,
      },
    ];
  });
}

/** Sends the outlines for the current results (only when they changed). */
export function syncA11yHighlight(): void {
  const results = state.a11y?.[list] ?? [];
  const color = COLORS[list];
  const selectors = [...new Set(results.flatMap((v) => v.nodes.map((n) => n.target)))].filter(
    (s) => !UNHIGHLIGHTED.has(s),
  );
  const key = highlighted ? JSON.stringify([state.selectedId, list, results]) : '';
  if (key === sent) return;
  sent = key;
  send(REMOVE_HIGHLIGHT, [A11Y_HIGHLIGHT_ID]);
  if (!highlighted || selectors.length === 0) return;
  send(HIGHLIGHT, [
    {
      id: A11Y_HIGHLIGHT_ID,
      selectors,
      styles: {
        outline: `1px solid color-mix(in srgb, ${color}, transparent 30%)`,
        backgroundColor: `color-mix(in srgb, ${color}, transparent 60%)`,
      },
      hoverStyles: { outlineWidth: '2px' },
      focusStyles: { backgroundColor: 'transparent' },
      menu: menu(results),
    },
  ]);
}

export function showList(app: App, next: keyof A11yResults): void {
  list = next;
  app.renderPanel();
}

export function toggleA11yHighlight(app: App): void {
  highlighted = !highlighted;
  app.renderPanel();
}

export function jumpToElement(target: string): void {
  send(SCROLL_INTO_VIEW, [target]);
}

/** Opens a rule in the tab when its highlight menu item is clicked. */
export function listenToA11yHighlight(app: App): void {
  listen(HIGHLIGHT_MENU_CLICK, (id: unknown, item: unknown) => {
    if (id !== A11Y_HIGHLIGHT_ID || typeof item !== 'string') return;
    const type = LISTS.find((l) => item.startsWith(`${l}.`));
    if (type === undefined) return;
    const rule = item.slice(type.length + 1);
    list = type;
    selected = item;
    state.panelTab = 'a11y';
    store.set('panelTab', 'a11y');
    app.renderPanel();
    document
      .querySelector(`[data-rule="${CSS.escape(rule)}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  });
}
