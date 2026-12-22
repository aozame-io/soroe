/**
 * A toolbar button with an icon and the chosen value, that opens the list of values, as Storybook's
 * `Select`. The list hangs on <body>, because a bar that scrolls would clip it.
 */
import { cx, h, type Child } from './dom';
import { CHECK, CHEVRON, drawIcon } from './icons';

import m from './menu.module.css';
import s from './toolSelect.module.css';

export type SelectItem = {
  value: string;
  title: string;
  description?: string | undefined;
  /** Shown at the end of the row, such as a size. */
  detail?: string | undefined;
  /** The heading above it. Items of one group stand next to each other. */
  group?: string | undefined;
  /** What the list shows instead of the title, such as a name with a badge. */
  content?: Child;
};

type ListOptions = {
  label: string;
  items: readonly SelectItem[];
  value: string | undefined;
  onChange: (value: string) => void;
};

let opened: { button: HTMLElement; label: string; list: HTMLElement } | undefined;

function close(): void {
  const was = opened;
  opened = undefined; // first: removing the focused list fires focusout
  was?.button.setAttribute('aria-expanded', 'false');
  was?.list.remove();
}

function closeToButton(): void {
  const button = opened?.button;
  close();
  button?.focus({ preventScroll: true });
}

function place(list: HTMLElement, button: HTMLElement): void {
  const at = button.getBoundingClientRect();
  const isRtl = getComputedStyle(button).direction === 'rtl';
  const start = isRtl ? at.right - list.offsetWidth : at.left;
  const left = Math.max(8, Math.min(start, innerWidth - list.offsetWidth - 8));
  list.style.left = `${left}px`;
  list.style.top = `${at.bottom + 4}px`;
  list.style.maxHeight = `${Math.max(80, innerHeight - at.bottom - 12)}px`;
}

/** Letters typed one soon after the other: `gal` finds "Galaxy". */
const TYPING_MS = 700;
let typed = { text: '', at: 0 };

const isTyping = (now: number): boolean => typed.text !== '' && now - typed.at < TYPING_MS;

/** The next option that starts with what was typed; one letter again and again goes through them. */
function optionForText(options: HTMLElement[], key: string, now: number): HTMLElement | undefined {
  const text = (isTyping(now) ? typed.text : '') + key.toLowerCase();
  typed = { text, at: now };
  const again = text === text.charAt(0).repeat(text.length);
  const wanted = again ? text.charAt(0) : text;
  const at = options.findIndex((o) => o.matches(':focus')) + (again ? 1 : 0);
  return [...options.slice(at), ...options.slice(0, at)].find((o) =>
    (o.dataset['title'] ?? '').toLowerCase().startsWith(wanted),
  );
}

/** The option a key moves to: arrows, Home, End, or one that starts with the typed letters. */
function optionForKey(
  options: HTMLElement[],
  { key, timeStamp }: KeyboardEvent,
): HTMLElement | undefined {
  const at = options.findIndex((o) => o.matches(':focus'));
  if (key === 'ArrowDown') return options[Math.min(at + 1, options.length - 1)];
  if (key === 'ArrowUp') return options[at === -1 ? options.length - 1 : Math.max(at - 1, 0)];
  if (key === 'Home') return options[0];
  if (key === 'End') return options.at(-1);
  return key.length === 1 ? optionForText(options, key, timeStamp) : undefined;
}

function onListKey(options: HTMLElement[], e: KeyboardEvent): void {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  // Not a shortcut of the page: Escape would leave full screen, `/` would open the search
  e.stopPropagation();
  if (e.key === 'Tab') closeToButton(); // and on from the button
  else if (e.key === 'Escape') {
    e.preventDefault();
    closeToButton();
  } else if (e.key === 'Enter' || (e.key === ' ' && !isTyping(e.timeStamp))) {
    e.preventDefault();
    options.find((o) => o === document.activeElement)?.click();
  } else {
    const next = optionForKey(options, e);
    if (next === undefined) return;
    e.preventDefault();
    next.focus();
  }
}

/** The options, with those of a group in a box that has its heading. */
function grouped(items: readonly SelectItem[], options: HTMLElement[]): HTMLElement[] {
  const rows: HTMLElement[] = [];
  let box: HTMLElement | undefined;
  for (const [i, option] of options.entries()) {
    const group = items[i]?.group;
    if (group === undefined) rows.push(option);
    else if (group === items[i - 1]?.group) box?.append(option);
    else {
      box = h(
        'div',
        { class: s['select-group'], role: 'group', 'aria-label': group },
        h('div', { class: s['select-heading'], 'aria-hidden': 'true' }, group),
        option,
      );
      rows.push(box);
    }
  }
  return rows;
}

/** Opens the list below `button`, or closes it when it is open. */
export function toggleSelectList(button: HTMLElement, o: ListOptions): void {
  const wasOpen = opened?.button === button;
  close();
  if (wasOpen) return;
  typed = { text: '', at: 0 };
  const options = o.items.map((it) => {
    const selected = it.value === (o.value ?? '');
    return h(
      'div',
      {
        class: m['menu-item'],
        role: 'option',
        tabindex: -1,
        title: it.description,
        'aria-selected': String(selected),
        'data-value': it.value,
        'data-title': it.title,
        onClick: () => {
          closeToButton();
          if (!selected) o.onChange(it.value);
        },
      },
      h('span', { class: m['menu-check'] }, selected ? drawIcon(CHECK) : null),
      it.content ?? it.title,
      // the space keeps the two apart in the option's name
      it.detail === undefined ? null : ' ',
      it.detail === undefined ? null : h('span', { class: s['select-detail'] }, it.detail),
    );
  });
  const list = h(
    'div',
    {
      class: s['select-list'],
      role: 'listbox',
      tabindex: -1,
      'aria-label': o.label,
      onKeydown: (e) => {
        if (e instanceof KeyboardEvent) onListKey(options, e);
      },
      // A click elsewhere, the canvas included, takes the focus away
      onFocusout: (e) => {
        const to = e instanceof FocusEvent ? e.relatedTarget : null;
        if (!(to instanceof Node && list.contains(to))) close();
      },
    },
    grouped(o.items, options),
  );
  document.body.append(list);
  opened = { button, label: o.label, list };
  button.setAttribute('aria-expanded', 'true');
  place(list, button);
  (options.find((x) => x.getAttribute('aria-selected') === 'true') ?? options[0] ?? list).focus();
}

/** Keeps the focus on the button until the click: else the list closes first, and opens again. */
export function keepFocus(e: { preventDefault: () => void }): void {
  if (opened !== undefined) e.preventDefault();
}

/** `value` is matched against the items' values; an item with the value '' resets the choice. */
export function toolSelect(
  o: ListOptions & {
    prefix?: Node | null;
    disabled?: boolean;
    /** Tooltip, when it says more than the label. */
    title?: string | undefined;
    /** Shows the label before the value, for a tool without an icon. */
    showLabel?: boolean;
    /** Shows only the icon (`prefix`); the value is still in the name and the tooltip. */
    iconOnly?: boolean;
  },
): HTMLElement {
  const chosen = o.items.find((it) => it.value === o.value && it.value !== '');
  const resettable = o.items.some((it) => it.value === '');
  const name = chosen === undefined ? o.label : `${o.label}: ${chosen.title}`;
  const button = h(
    'button',
    {
      type: 'button',
      class: cx(
        s['select'],
        o.iconOnly === true && s['is-icon'],
        resettable && chosen !== undefined && s['is-active'],
      ),
      title:
        o.iconOnly === true && chosen !== undefined && o.disabled !== true
          ? name
          : (o.title ?? name),
      'aria-label': name,
      'aria-haspopup': 'listbox',
      'aria-expanded': 'false',
      'data-tool': o.label,
      'data-on': resettable && chosen !== undefined ? '' : null,
      disabled: o.disabled === true,
      onMousedown: keepFocus,
      onClick: () => {
        toggleSelectList(button, o);
      },
      onKeydown: (e) => {
        if (!(e instanceof KeyboardEvent) || e.altKey) return;
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        e.stopPropagation();
        toggleSelectList(button, o);
      },
    },
    o.prefix ?? null,
    o.iconOnly === true
      ? null
      : h('span', null, o.showLabel === true ? name : (chosen?.title ?? o.label)),
    drawIcon(CHEVRON, 's'),
  );
  // The toolbar was drawn again under an open list
  if (opened?.label === o.label && !opened.button.isConnected) {
    opened.button = button;
    button.setAttribute('aria-expanded', 'true');
  }
  return button;
}
