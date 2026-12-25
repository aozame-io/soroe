/** Names an element of a page with a CSS selector that still finds it when the page has changed a little. */

import { isOfGuide } from './guideTarget';

/** Attributes that people put there to find it again, the best first. */
const NAMES = ['id', 'data-guide-target', 'data-testid', 'data-test', 'data-cy', 'name'];

/** Ids that a framework counts up, or a build makes: another one the next time. */
const MADE =
  /^(?:P\d+-\d+|:.+:|«.+»|_[rR]_|radix-|headlessui-|react-aria|mantine-|mui-|ember\d|ext-gen)|\d{4}|[\da-f]{8}/u;

/** An id that needs no escaping after a `#`. */
const PLAIN = /^[a-z][\w-]*$/iu;

/** What would need escaping between quotes. Nobody names a thing so on purpose. */
const ODD = /["\\\p{Cc}]/u;

const BY_PLACE = ':nth-of-type(';

const findsOnly = (selector: string, el: Element): boolean => {
  const [first, second] = [...el.ownerDocument.querySelectorAll(selector)].filter(
    (one) => !isOfGuide(one),
  );
  return first === el && second === undefined;
};

/** By a name that is there on purpose and that nothing else on the page has. */
function byName(el: Element): string | undefined {
  // oxlint-disable-next-line no-restricted-syntax -- every try looks through the page: stops at the first name that finds only this
  for (const name of NAMES) {
    const value = el.getAttribute(name);
    if (value === null || value.trim() === '' || MADE.test(value) || ODD.test(value)) continue;
    const selector = name === 'id' && PLAIN.test(value) ? `#${value}` : `[${name}="${value}"]`;
    if (findsOnly(selector, el)) return selector;
  }
  return undefined;
}

/** Its place among the elements of its kind around it. */
function byPlace(el: Element): string {
  const tag = CSS.escape(el.localName);
  const alike = [...(el.parentElement?.children ?? [])].filter(
    (one) => one.localName === el.localName,
  );
  return alike.length < 2 ? tag : `${tag}${BY_PLACE}${String(alike.indexOf(el) + 1)})`;
}

/**
 * A selector that finds `el` and nothing else: by its own name, else by the way to it from the nearest
 * thing around it that has one.
 */
export function selectorFor(el: Element): string {
  const own = byName(el);
  if (own !== undefined) return own;
  let path = byPlace(el);
  // oxlint-disable-next-line no-restricted-syntax -- walks from parent to parent up to one with a name
  for (let at = el.parentElement; at !== null; at = at.parentElement) {
    const name = byName(at);
    path = `${name ?? byPlace(at)} > ${path}`;
    if (name !== undefined) return path;
  }
  return path;
}

/** Whether a selector goes by the way to something, not by its name: a change of the screen may break it. */
export const isByPlace = (selector: string): boolean => selector.includes(' > ');

/**
 * What to name instead of `el`: something around it with the same words in it and a name of its own.
 * People press the words in a box and mean the box.
 */
export function namedAround(el: Element): Element {
  const words = el.textContent.trim();
  if (words === '') return el;
  // oxlint-disable-next-line no-restricted-syntax -- walks from parent to parent while the words are the same
  for (
    let at: Element | null = el;
    at !== null && at !== document.body && at.textContent.trim() === words;
    at = at.parentElement
  )
    if (byName(at) !== undefined) return at;
  return el;
}
