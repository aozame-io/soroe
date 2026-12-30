/**
 * The addon panel's tabs stay in one row. Those that do not fit are in the list of the » button after
 * them, as in Chrome's DevTools; the selected tab is always in the row. This works on the row from
 * outside, so whoever draws the tabs does not need to know about it.
 */
import { keepFocus, toggleSelectList, tool } from '#ui';

import { t } from '../../common/i18n';
import { icon } from '../../common/icons';
import { panelBar, panelTabs, panelTools } from '../ui';

import s from '../shell.module.css';

/**
 * Which tabs fit into `room`: as many as possible from the start, but always the `active` one, which
 * takes the place of the last ones when it is further back.
 */
export function fittingTabs(
  widths: readonly number[],
  gap: number,
  room: number,
  active: number,
): Set<number> {
  const shown = new Set<number>(widths[active] === undefined ? [] : [active]);
  let left = room - (widths[active] ?? 0);
  // oxlint-disable-next-line no-restricted-syntax -- stops at the first tab that no longer fits
  for (const [i, width] of widths.entries()) {
    if (i === active) continue;
    left -= width + (shown.size === 0 ? 0 : gap);
    if (left < 0) break;
    shown.add(i);
  }
  return shown;
}

const tabsOf = (): HTMLElement[] => [...panelTabs.querySelectorAll<HTMLElement>('[role="tab"]')];

const more = tool(
  {
    class: s['more-tabs'],
    hidden: true,
    'aria-haspopup': 'listbox',
    'aria-expanded': 'false',
    onMousedown: keepFocus,
    onClick: openList,
  },
  icon('chevrons', 'l'),
);

function openList(): void {
  toggleSelectList(more, {
    label: more.title,
    value: undefined,
    items: tabsOf()
      .filter((tab) => tab.hasAttribute('hidden'))
      .map((tab) => ({
        value: tab.dataset['panel'] ?? '',
        title: tab.textContent,
        content: [...tab.childNodes].map((node) => node.cloneNode(true)), // with its count and status
      })),
    onChange: (id) => {
      const find = (): HTMLElement | undefined => tabsOf().find((x) => x.dataset['panel'] === id);
      find()?.click();
      fit(); // now, so that the tab can take the focus
      find()?.focus({ preventScroll: true });
    },
  });
}

/** The width inside the row's padding. */
function roomForTabs(style: CSSStyleDeclaration): number {
  return (
    panelTabs.clientWidth -
    (Number.parseFloat(style.paddingLeft) || 0) -
    (Number.parseFloat(style.paddingRight) || 0)
  );
}

function fit(): void {
  if (panelTabs.clientWidth === 0) return; // the panel is not shown
  const hadFocus = panelTabs.contains(document.activeElement);
  layOut();
  // The arrow keys choose a tab that may have been hidden until now, which could not take the focus
  if (hadFocus)
    tabsOf()
      .find((tab) => tab.getAttribute('aria-selected') === 'true')
      ?.focus();
}

function layOut(): void {
  const tabs = tabsOf();
  more.hidden = true;
  tabs.forEach((tab) => {
    tab.hidden = false;
  });
  const widths = tabs.map((tab) => tab.getBoundingClientRect().width);
  const active = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
  const style = getComputedStyle(panelTabs);
  const gap = Number.parseFloat(style.columnGap) || 0;
  if (fittingTabs(widths, gap, roomForTabs(style), active).size === tabs.length) return;
  more.hidden = false; // takes room of its own
  const shown = fittingTabs(widths, gap, roomForTabs(style), active);
  tabs.forEach((tab, i) => {
    tab.hidden = !shown.has(i);
  });
}

/** Fits the tabs now, and again whenever they or the width of the panel change. */
export function keepTabsInRow(): void {
  more.title = t('More panels');
  more.ariaLabel = more.title;
  panelTools.before(more);
  new MutationObserver(fit).observe(panelTabs, {
    subtree: true,
    childList: true,
    characterData: true,
    attributeFilter: ['aria-selected'],
  });
  new ResizeObserver(fit).observe(panelBar); // not the row, whose width `fit` changes
}
