/** What a play function does to a page, in the words on the page: `Email: ada`, `Continue`. */

const CONTROLS =
  'button, a, summary, label, input, select, textarea, [role="button"], [role="link"], [role="tab"], [role="option"], [role="checkbox"], [role="radio"], [role="switch"], [role^="menuitem"]';
/** A click only puts the cursor in them. */
const TYPED =
  'textarea, select, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"], [type="image"])';
const LONGEST = 32;

const isElement = (v: unknown): v is Element =>
  typeof v === 'object' && v !== null && 'nodeType' in v && v.nodeType === 1;

function short(text: string): string {
  const line = text.replaceAll(/\s+/gu, ' ').trim();
  return line.length > LONGEST ? `${line.slice(0, LONGEST - 1)}…` : line;
}

/** The name of a control, about as a screen reader says it. */
export function nameOf(el: Element): string {
  const find = (selector: string): Element | null => el.ownerDocument.querySelector(selector);
  const byId = (el.getAttribute('aria-labelledby') ?? '')
    .split(/\s+/u)
    .map((id) => (id === '' ? '' : (find(`#${CSS.escape(id)}`)?.textContent ?? '')))
    .join(' ');
  const id = el.getAttribute('id');
  const label =
    el.closest('label') ?? (id === null ? null : find(`label[for="${CSS.escape(id)}"]`));
  const isField = el.matches('input, select, textarea');
  const candidates = [
    byId,
    el.getAttribute('aria-label'),
    isField ? label?.textContent : el.textContent,
    el.querySelector('img[alt]')?.getAttribute('alt'),
    el.getAttribute('placeholder'),
    el.getAttribute('title'),
    isField && !el.matches(TYPED) ? el.getAttribute('value') : undefined,
  ];
  return short(candidates.find((c) => (c ?? '').trim() !== '') ?? '');
}

function valueOf(field: Element): string {
  if (field.matches('[type="password"]')) return '•••';
  if (field.matches('select')) {
    const options = [...field.querySelectorAll('option')];
    return short(options.find((o) => o.selected)?.textContent ?? '');
  }
  return short(String(Reflect.get(field, 'value') ?? ''));
}

function targetOf(e: Event): Element | undefined {
  const [target] = e.composedPath();
  return isElement(target) ? target : undefined;
}

/** Listens to the page. `take()` gives what was done since the last call. */
export function watchActions(page: Document): { take: () => string[] } {
  /** By control: a field that is typed into letter by letter is one action. */
  let done = new Map<Element, string>();
  const known = new Map<Element, unknown>();
  const filled = (e: Event): void => {
    const field = targetOf(e);
    if (field?.matches(TYPED) !== true) return;
    // `change` comes when the field is left, with what `input` has told already
    const value: unknown = Reflect.get(field, 'value');
    if (known.has(field) && known.get(field) === value) return;
    known.set(field, value);
    const name = nameOf(field);
    done.delete(field);
    done.set(field, name === '' ? valueOf(field) : `${name}: ${valueOf(field)}`);
  };
  page.addEventListener('input', filled, true);
  page.addEventListener('change', filled, true);
  page.addEventListener(
    'click',
    (e) => {
      const control = targetOf(e)?.closest(CONTROLS);
      // A click on a label comes again, from its field
      if (control === null || control === undefined || control.matches(`label, ${TYPED}`)) return;
      const name = nameOf(control);
      if (name !== '') done.set(control, name);
    },
    true,
  );
  return {
    take: () => {
      const words = [...done.values()];
      done = new Map();
      return words;
    },
  };
}
