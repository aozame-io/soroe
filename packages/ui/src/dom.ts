/** The few DOM helpers the components are built with. There is no framework. */
/** What `h` takes as content; `false`, `null` and `undefined` are left out. */
export type Child = Node | string | number | null | undefined | false | Child[];
type AttrValue = string | number | boolean | null | undefined;
type Handler = (event: Event) => void;
export type Attrs = Record<string, AttrValue | Handler>;

function setProp(
  el: HTMLElement,
  key: string,
  value: Exclude<AttrValue, null | undefined | false>,
): void {
  if (
    key === 'value' &&
    (el instanceof HTMLInputElement ||
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLSelectElement)
  ) {
    el.value = String(value);
  } else if (key === 'checked' && el instanceof HTMLInputElement) {
    el.checked = value === true;
  } else if (key === 'selected' && el instanceof HTMLOptionElement) {
    el.selected = value === true;
  } else {
    el.setAttribute(key, value === true ? '' : String(value));
  }
}

/**
 * Joins class names, leaving out what is not set: `cx(s['tab'], active && s['is-active'])`. It also
 * takes the `class` of attributes given to a component, which may be of any type.
 */
export function cx(...names: (AttrValue | Handler)[]): string | undefined {
  const set = names.filter((n) => typeof n === 'string' && n !== '');
  return set.length === 0 ? undefined : set.join(' ');
}

/** Tiny hyperscript helper. `on*` props become listeners, everything else attributes. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs | null = null,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === undefined || v === null || v === false || k === 'value') continue;
    if (typeof v === 'function') {
      if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    } else setProp(el, k, v);
  }
  append(el, children);
  // Last: an input fits its value to the type, min, max and step it has at that moment, and a
  // select picks among the options it has
  const value = attrs?.['value'];
  if (value !== undefined && value !== null && value !== false && typeof value !== 'function')
    setProp(el, 'value', value);
  return el;
}

function append(el: HTMLElement, children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.append(c instanceof Node ? c : String(c));
  }
}

/** Sets or removes a class of a CSS Module on an element that stays on the page. */
export function toggleClass(el: Element, name: string | undefined, on?: boolean): void {
  if (name !== undefined) el.classList.toggle(name, on);
}

/** Whether an element has a class of a CSS Module (`false` for one the module does not have). */
export const hasClass = (el: Element, name: string | undefined): boolean =>
  name !== undefined && el.classList.contains(name);

/** Value of the form control that fired `event`, or '' for anything else. */
export function valueOf(event: Event): string {
  const t = event.target;
  return t instanceof HTMLInputElement ||
    t instanceof HTMLSelectElement ||
    t instanceof HTMLTextAreaElement
    ? t.value
    : '';
}

/** Takes the events of the JSX frameworks too. */
export function checkedOf(event: { target: EventTarget | null }): boolean {
  return event.target instanceof HTMLInputElement && event.target.checked;
}
