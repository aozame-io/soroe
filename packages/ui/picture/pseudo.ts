/**
 * `::before` and `::after` have no box that a script can measure. While a vector picture is made, each
 * one is replaced by a real element with the same styles, and put back afterwards.
 */

const OFF = 'data-soroe-export-pseudo';
const RULE = `[${OFF}~="before"]::before,[${OFF}~="after"]::after{content:none!important}`;

/** The text of `content`, when it is text only: `"a" "b"`. Counters and images give an empty box. */
function textOf(content: string): string {
  let text = '';
  [...content.matchAll(/"(?<text>(?:[^"\\]|\\.)*)"/gu)].forEach((part) => {
    text += (part.groups?.['text'] ?? '').replaceAll(/\\(?<c>.)/gu, '$<c>');
  });
  return text;
}

function standIn(el: Element, which: 'before' | 'after'): HTMLElement | undefined {
  const cs = getComputedStyle(el, `::${which}`);
  if (cs.content === 'none' || cs.content === 'normal' || cs.display === 'none') return undefined;
  const span = document.createElement('span');
  [...cs].forEach((name) => {
    span.style.setProperty(name, cs.getPropertyValue(name));
  });
  span.textContent = textOf(cs.content);
  return span;
}

/** Elements of the tree below `root`, shadow trees included. */
function* elements(root: Element | ShadowRoot): Generator<Element> {
  // oxlint-disable-next-line no-restricted-syntax -- a generator: `yield` cannot be in a callback
  for (const el of root.querySelectorAll('*')) {
    yield el;
    if (el.shadowRoot !== null) yield* elements(el.shadowRoot);
  }
}

/** A document or a shadow root: what has style sheets and ids of its own. */
export const isScope = (node: Node): node is Document | ShadowRoot =>
  node.nodeType === Node.DOCUMENT_NODE || node.nodeType === Node.DOCUMENT_FRAGMENT_NODE;

const VOID = new Set([
  'IMG',
  'INPUT',
  'BR',
  'HR',
  'TEXTAREA',
  'SELECT',
  'IFRAME',
  'VIDEO',
  'CANVAS',
]);

/** Runs `work` while the pseudo-elements of `root` and of all below it are real elements. */
export function withRealPseudo<T>(root: Element, work: () => T): T {
  const sheet = new CSSStyleSheet();
  // oxlint-disable-next-line node/no-sync -- the browser's CSSStyleSheet, not a file
  sheet.replaceSync(RULE);
  const roots = new Set<Document | ShadowRoot>();
  const added: HTMLElement[] = [];
  const marked: Element[] = [];
  // Read everything first: an element put in could change what a later one computes
  const found = [root, ...elements(root)]
    .filter((el) => !VOID.has(el.tagName) && !(el instanceof SVGElement))
    .map((el) => ({ el, before: standIn(el, 'before'), after: standIn(el, 'after') }))
    .filter(({ before, after }) => before !== undefined || after !== undefined);
  try {
    found.forEach(({ el, before, after }) => {
      const scope = el.getRootNode();
      if (isScope(scope)) roots.add(scope);
      const into = el.shadowRoot ?? el;
      if (before !== undefined) into.prepend(before);
      if (after !== undefined) into.append(after);
      added.push(...[before, after].filter((span) => span !== undefined));
      const which = [before === undefined ? '' : 'before', after === undefined ? '' : 'after'];
      el.setAttribute(OFF, which.join(' ').trim());
      marked.push(el);
    });
    roots.forEach((scope) => {
      scope.adoptedStyleSheets = [...scope.adoptedStyleSheets, sheet];
    });
    return work();
  } finally {
    roots.forEach((scope) => {
      scope.adoptedStyleSheets = scope.adoptedStyleSheets.filter((s) => s !== sheet);
    });
    added.forEach((span) => {
      span.remove();
    });
    marked.forEach((el) => {
      el.removeAttribute(OFF);
    });
  }
}
