/** The menu the highlight overlay opens when a highlighted element with a `menu` is clicked. */
import { chevronLeft, chevronRight, external, info } from '#ui/drawings';

import type { HighlightIcon, HighlightMenuItem } from '../../../highlightApi';
import { type Box, MAX_Z_INDEX, menuFor, type Point } from './highlightBoxes';
import { boxLabel, keepMenuFocus } from './highlightKeys';

export const MENU_ID = 'storybook-highlights-menu';

const ICONS: Record<HighlightIcon, string> = {
  chevronLeft,
  chevronRight,
  info,
  shareAlt: external,
};

const MENU_CSS = `
#${MENU_ID}{position:absolute;z-index:${String(MAX_Z_INDEX)};inset:auto;width:300px;height:auto;overflow:visible;margin:15px 0 0;padding:0;border:none;transform:translateX(-50%);font:var(--soroe-text-s)/1.5 var(--soroe-font);background:var(--soroe-surface-raised);color:var(--soroe-text);border-radius:var(--soroe-radius-m);box-shadow:var(--soroe-shadow-m)}
#${MENU_ID} ul{list-style:none;margin:0;padding:0}
#${MENU_ID}>ul{max-height:300px;overflow-y:auto;padding:4px 0}
#${MENU_ID} li{padding:0 4px;margin:0}
#${MENU_ID} li>:not(ul){display:flex;align-items:center;gap:8px;padding:8px;margin:0;border-radius:4px}
#${MENU_ID} button{width:100%;border:0;background:transparent;color:inherit;text-align:left;font:inherit;cursor:pointer}
#${MENU_ID} button:hover{background:var(--soroe-surface-hover);color:var(--soroe-accent-text)}
#${MENU_ID} button:focus-visible,#${MENU_ID}:focus-visible{outline:2px solid var(--soroe-accent-text);outline-offset:-2px}
[data-highlight-id]:focus-visible{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--soroe-accent)!important}
#${MENU_ID} code{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:var(--soroe-font-mono);font-size:inherit}
#${MENU_ID} svg{flex-shrink:0;color:var(--soroe-text-muted)}
#${MENU_ID} .menu-list{border-top:1px solid var(--soroe-border)}
#${MENU_ID} .menu-list>li:not(:last-child){padding-bottom:4px;margin-bottom:4px;border-bottom:1px solid var(--soroe-border)}
#${MENU_ID} .menu-items,#${MENU_ID} .menu-items li{padding:0}
#${MENU_ID} .menu-item-content{display:flex;flex-direction:column;flex-grow:1}`;

type Child = Node | string | null;

const popoverSupported = (): boolean => Object.hasOwn(HTMLElement.prototype, 'showPopover');

/** Puts the element in the top layer, above the story's own z-indexes and popovers (as Storybook). */
export function showPopover(target: HTMLElement): void {
  if (popoverSupported() && !target.matches(':popover-open')) target.showPopover();
}

function hidePopover(target: HTMLElement): void {
  if (popoverSupported() && target.matches(':popover-open')) target.hidePopover();
}

function el(tag: string, props: Record<string, string> = {}, children: Child[] = []): HTMLElement {
  const node = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => {
    node.setAttribute(k, v);
  });
  node.append(...children.filter((c) => c !== null));
  return node;
}

function iconOf(name: HighlightIcon | undefined): SVGElement | null {
  if (name === undefined) return null;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.3');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}

function button(children: Child[], onClick: () => void, cls = ''): HTMLElement {
  const b = el(
    'button',
    cls === '' ? { type: 'button' } : { type: 'button', class: cls },
    children,
  );
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick();
  });
  return b;
}

export type MenuActions = {
  select: (box: Box | undefined) => void;
  focus: (box: Box | undefined) => void;
  click: (box: Box, item: HighlightMenuItem) => void;
};

function elementList(list: Box[], selected: Box | undefined, actions: MenuActions): HTMLElement {
  return el(
    'ul',
    { class: 'element-list' },
    list.map((box) => {
      const code = el('code', {}, [box.element.outerHTML]);
      if (selected !== undefined)
        return el('li', { class: 'selected' }, [
          button([iconOf('chevronLeft'), code], () => actions.select(undefined)),
        ]);
      if (list.length > 1 && menuFor(box).length > 0) {
        const li = el('li', { class: 'selectable' }, [
          button([code, iconOf('chevronRight')], () => actions.select(box)),
        ]);
        li.addEventListener('mouseenter', () => actions.focus(box));
        li.addEventListener('mouseleave', () => actions.focus(undefined));
        return li;
      }
      return el('li', {}, [el('div', {}, [code])]);
    }),
  );
}

function menuItem(box: Box, item: HighlightMenuItem, actions: MenuActions): HTMLElement {
  const content = [
    iconOf(item.iconLeft),
    el('div', { class: 'menu-item-content' }, [
      el(item.description === undefined ? 'span' : 'strong', {}, [item.title]),
      item.description === undefined ? null : el('span', {}, [item.description]),
    ]),
    iconOf(item.iconRight),
  ];
  return el('li', {}, [
    item.clickable === true
      ? button(content, () => actions.click(box, item), 'menu-item')
      : el('div', { class: 'menu-item' }, content),
  ]);
}

type OpenMenu = { point: Point; targets: Box[]; selected: Box | undefined };

/** Fills the menu for the chosen boxes; `undefined` when nothing is open. */
export function renderMenu(
  root: HTMLElement,
  open: OpenMenu | undefined,
  actions: MenuActions,
): void {
  let menu = root.querySelector<HTMLElement>(`#${MENU_ID}`);
  if (menu === null) {
    menu = el('div', { id: MENU_ID, role: 'dialog', tabindex: '-1', popover: 'manual' });
    root.append(el('style', {}, [MENU_CSS]), menu);
  }
  const shown = menu;
  keepMenuFocus(shown, () => {
    fillMenu(shown, open, actions);
  });
}

function fillMenu(menu: HTMLElement, open: OpenMenu | undefined, actions: MenuActions): void {
  menu.replaceChildren();
  if (open === undefined || open.targets.length === 0) {
    hidePopover(menu);
    menu.style.display = 'none';
    return;
  }
  const list = open.selected === undefined ? open.targets : [open.selected];
  const [first] = list;
  if (first !== undefined) menu.setAttribute('aria-label', boxLabel(first.element));
  menu.append(elementList(list, open.selected, actions));
  const [single] = list.length === 1 ? list : [];
  const groups = single === undefined ? [] : menuFor(single);
  if (single !== undefined && groups.length > 0)
    menu.append(
      el(
        'ul',
        { class: 'menu-list' },
        groups.map((group) =>
          el('li', {}, [
            el(
              'ul',
              { class: 'menu-items' },
              group.map((item) => menuItem(single, item, actions)),
            ),
          ]),
        ),
      ),
    );
  const fixed = list[0]?.fixed === true;
  menu.style.position = fixed ? 'fixed' : 'absolute';
  menu.style.display = 'block';
  menu.style.left = `${String(fixed ? open.point.x - window.scrollX : open.point.x)}px`;
  menu.style.top = `${String(fixed ? open.point.y - window.scrollY : open.point.y)}px`;
  // Re-open so the menu stays above highlight boxes opened after it.
  hidePopover(menu);
  showPopover(menu);
}
