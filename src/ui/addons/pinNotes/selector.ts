/** Selectors that find an element again after the story rendered anew, also inside open shadow roots. */

/** Between a host and what is in its shadow root. */
const SHADOW = ' >>> ';
const CHILD = ' > ';
const MAX_CLASSES = 3;
const MAX_TEXT = 60;

/** Ids that a framework counts up (`:r1:`, `_r_1_`, `radix-7`) are other ones on the next render. */
const OWN_ID = /^[a-z][a-z-]*$/iu;

/** Test ids that need no escaping in a selector, and cannot be taken for a step or a shadow root. */
const PLAIN = /^[\w.:/ -]+$/u;

function shortcutTo(el: Element, root: ParentNode): string | undefined {
  const testId = el.attributes.getNamedItem('data-testid')?.value ?? '';
  const own = [
    ...(OWN_ID.test(el.id) ? [`#${el.id}`] : []),
    ...(PLAIN.test(testId) ? [`[data-testid="${testId}"]`] : []),
  ];
  return own.find((selector) => root.querySelectorAll(selector).length === 1);
}

/** The tag, with its place among its siblings where they have the same one. */
function stepTo(el: Element): string {
  const tag = CSS.escape(el.localName);
  const same = [...(el.parentNode?.children ?? [])].filter((s) => s.localName === el.localName);
  return same.length < 2 ? tag : `${tag}:nth-of-type(${String(same.indexOf(el) + 1)})`;
}

export function selectorOf(el: Element): string {
  const root = el.getRootNode();
  const within = root instanceof ShadowRoot ? root : document;
  const steps: string[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- climbs parent by parent, and stops at the first one with a short selector
  for (let at: Element | null = el; at !== null && at !== document.body; at = at.parentElement) {
    const shortcut = shortcutTo(at, within);
    steps.unshift(shortcut ?? stepTo(at));
    if (shortcut !== undefined) break;
  }
  const path = steps.join(CHILD);
  return root instanceof ShadowRoot ? `${selectorOf(root.host)}${SHADOW}${path}` : path;
}

const childOf = (parent: ParentNode | undefined, step: string): Element | undefined =>
  [...(parent?.children ?? [])].find((el) => el.matches(step));

/** Walks the steps one by one: `querySelector('p > b')` would also find such a pair further inside. */
function walk(path: string, root: ParentNode): Element | undefined {
  const [first = '', ...rest] = path.split(CHILD);
  const start = /^[#[]/u.test(first)
    ? (root.querySelector(first) ?? undefined)
    : childOf(root instanceof Document ? root.body : root, first);
  return rest.reduce<Element | undefined>(childOf, start);
}

/** The element of a selector made by `selectorOf`, if the story still has it. */
export function find(selector: string): Element | undefined {
  const [first = '', ...inside] = selector.split(SHADOW);
  try {
    return inside.reduce<Element | undefined>(
      (host, path) => (host?.shadowRoot ? walk(path, host.shadowRoot) : undefined),
      walk(first, document),
    );
  } catch {
    return undefined; // not a selector: something else wrote the note
  }
}

/** Tag, id and first classes: `button#save.acme-btn`. */
export function nameOf(el: Element): string {
  const id = OWN_ID.test(el.id) ? `#${el.id}` : '';
  const classes = [...el.classList].slice(0, MAX_CLASSES).map((c) => `.${c}`);
  return `${el.localName}${id}${classes.join('')}`;
}

/** The start of what the element says, on one line. */
export function textOf(el: Element): string {
  const label = el.getAttribute('aria-label') ?? el.getAttribute('alt') ?? el.textContent;
  const text = label.replaceAll(/\s+/gu, ' ').trim();
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text;
}
