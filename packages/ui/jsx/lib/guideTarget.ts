/** What a step of a guide points at: finding it in the page, and whether it is filled in. */

/** A CSS selector, so that a guide can be kept as JSON, or a function that finds the element. */
export type GuideTarget = string | (() => Element | null);

const STOPS =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';
const FIELDS = 'input, select, textarea';

/** Whether it takes any room on the page. What is in a closed tab or dialog does not. */
export function isSeen(el: Element): boolean {
  const { width, height } = el.getBoundingClientRect();
  return el.isConnected && width > 0 && height > 0;
}

/**
 * Whether it belongs to a guide or to the editor of one, not to the page. The panel of the editor has
 * fields with everyday names such as `title`.
 */
export const isOfGuide = (el: Element): boolean =>
  el.closest('[data-guide], [data-guide-ring]') !== null;

/** The first one of the page that is in sight. A selector that is not valid finds nothing: a guide must not take the page down. */
export function findTarget(target: GuideTarget): Element | undefined {
  if (typeof target === 'function') {
    const el = target();
    return el !== null && isSeen(el) ? el : undefined;
  }
  try {
    return [...document.querySelectorAll(target)].find((el) => !isOfGuide(el) && isSeen(el));
  } catch {
    return undefined;
  }
}

/** The element itself, if it matches, and all in it that do. */
const inAndAt = (el: Element, selector: string): HTMLElement[] =>
  [el, ...el.querySelectorAll(selector)].filter(
    (one): one is HTMLElement => one instanceof HTMLElement && one.matches(selector),
  );

/** What Tab stops at in it. */
export const stopsIn = (el: Element): HTMLElement[] =>
  inAndAt(el, STOPS).filter((stop) => isSeen(stop));

/** What Tab stops at first from the start of `el` on, wherever in the page that is. */
export const stopFrom = (el: Element, except: Element): HTMLElement | undefined =>
  stopsIn(el)[0] ??
  stopsIn(document.body).find(
    (stop) =>
      !except.contains(stop) &&
      (el.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
  );

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const isField = (el: Element): el is Field =>
  (el instanceof HTMLInputElement && el.type !== 'hidden') ||
  el instanceof HTMLSelectElement ||
  el instanceof HTMLTextAreaElement;

const hasValue = (field: Field): boolean =>
  field instanceof HTMLInputElement && (field.type === 'checkbox' || field.type === 'radio')
    ? field.checked
    : field.value.trim() !== '';

/**
 * The field that still has to be filled in, and what the browser says is wrong with what is in it.
 * Nothing when one field has a value and no field has a wrong one.
 */
export function unfilled(el: Element): { field: HTMLElement; reason: string } | undefined {
  const fields = inAndAt(el, FIELDS).filter(isField);
  const [first] = fields;
  if (first === undefined) {
    const [text] = inAndAt(el, '[contenteditable="true"]');
    return text?.textContent.trim() === '' ? { field: text, reason: '' } : undefined;
  }
  const wrong = fields.find((field) => hasValue(field) && !field.validity.valid);
  if (wrong !== undefined) return { field: wrong, reason: wrong.validationMessage };
  return fields.some(hasValue) ? undefined : { field: first, reason: '' };
}

const DESCRIBED = 'aria-describedby';

/** Adds or takes away one of the ids that describe an element. The app may have given it others. */
export function describe(el: Element, id: string, isOn: boolean): void {
  const ids = (el.getAttribute(DESCRIBED) ?? '')
    .split(/\s+/u)
    .filter((one) => one !== '' && one !== id);
  if (isOn) ids.push(id);
  if (ids.length === 0) el.removeAttribute(DESCRIBED);
  else el.setAttribute(DESCRIBED, ids.join(' '));
}

/**
 * Whether the focus is where taking it away would close what `el` is in: a menu, or the list of a field.
 */
export function holdsOpen(el: Element): boolean {
  const popup = el.closest('[role="menu"], [role="listbox"]');
  if (popup === null) return false;
  const at = document.activeElement;
  return (
    (popup.closest('details') ?? popup).contains(at) || at?.getAttribute('aria-expanded') === 'true'
  );
}
