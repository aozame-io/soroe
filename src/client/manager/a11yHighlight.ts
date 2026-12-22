import {
  HIGHLIGHT,
  HIGHLIGHT_MENU_CLICK,
  type HighlightMenuItem,
  REMOVE_HIGHLIGHT,
  SCROLL_INTO_VIEW,
} from '../../highlightApi';
/**
 * Accessibility tab ↔ highlight feature, as in Storybook's a11y addon: outline the elements with
 * violations in the story (toggle in the tab), "Jump to element", and the highlight menu's
 * "Learn how to resolve this violation" opening that violation in the tab.
 */
import type { A11yViolation } from '../channel';
import { t } from '../i18n';
import type { App } from './app';
import { listen, send } from './registry';
import { state, store } from './state';

const A11Y_HIGHLIGHT_ID = 'storybook/a11y/others';
const TYPE = 'violations';
/** These usually cover the whole page, so they are never outlined. */
const UNHIGHLIGHTED = new Set(['html', 'body', 'main']);
const COLOR = '#e53d00';

let highlighted = false;
let selectedRule: string | undefined;
let sent = '';

export const isHighlighted = (): boolean => highlighted;
export const selectedViolation = (): string | undefined => selectedRule;

function menu(violations: A11yViolation[]): HighlightMenuItem[][] {
  return violations.map((v) => {
    const selectors = v.nodes.map((n) => n.target);
    return [
      { id: `${TYPE}.${v.id}:info`, title: v.help, description: v.id, selectors },
      {
        id: `${TYPE}.${v.id}`,
        iconLeft: 'info',
        iconRight: 'shareAlt',
        title: t('Learn how to resolve this violation'),
        clickable: true,
        selectors,
      },
    ];
  });
}

/** Sends the outlines for the current results (only when they changed). */
export function syncA11yHighlight(): void {
  const violations = state.a11y?.violations ?? [];
  const selectors = [...new Set(violations.flatMap((v) => v.nodes.map((n) => n.target)))].filter(
    (s) => !UNHIGHLIGHTED.has(s),
  );
  const key = highlighted ? JSON.stringify([state.selectedId, violations]) : '';
  if (key === sent) return;
  sent = key;
  send(REMOVE_HIGHLIGHT, [A11Y_HIGHLIGHT_ID]);
  if (!highlighted || selectors.length === 0) return;
  send(HIGHLIGHT, [
    {
      id: A11Y_HIGHLIGHT_ID,
      selectors,
      styles: {
        outline: `1px solid color-mix(in srgb, ${COLOR}, transparent 30%)`,
        backgroundColor: `color-mix(in srgb, ${COLOR}, transparent 60%)`,
      },
      hoverStyles: { outlineWidth: '2px' },
      focusStyles: { backgroundColor: 'transparent' },
      menu: menu(violations),
    },
  ]);
}

export function toggleA11yHighlight(app: App): void {
  highlighted = !highlighted;
  app.renderPanel();
}

export function jumpToElement(target: string): void {
  send(SCROLL_INTO_VIEW, [target]);
}

/** Opens a violation in the tab when its highlight menu item is clicked. */
export function listenToA11yHighlight(app: App): void {
  listen(HIGHLIGHT_MENU_CLICK, (id: unknown, item: unknown) => {
    if (id !== A11Y_HIGHLIGHT_ID || typeof item !== 'string') return;
    const rule = item.startsWith(`${TYPE}.`) ? item.slice(TYPE.length + 1) : undefined;
    if (rule === undefined) return;
    selectedRule = rule;
    state.panelTab = 'a11y';
    store.set('panelTab', 'a11y');
    app.renderPanel();
    document
      .querySelector(`[data-rule="${CSS.escape(rule)}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  });
}
