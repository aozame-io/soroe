/**
 * An addon's tool is a node that is made again each time the toolbar is drawn. When that happens
 * between the pointer going down and coming up (a story saved in the editor is enough), the browser
 * sends no click, because the two ends of the press are on different nodes. So a node that is being
 * pressed stays until the press is over.
 */

/** What the pointer went down on, while it is down. */
let pressed: Node | undefined;
/** The node that each place gets once the press is over. */
const waiting = new Map<Element, Node>();

/** The press opened or closed a menu, and the new node was made before: it is as the press left the old one. */
function takeOver(old: Node | null, node: Node): void {
  if (!(old instanceof HTMLDetailsElement) || !(node instanceof HTMLDetailsElement)) return;
  node.open = old.open;
  if (old.querySelector(':scope > summary') === document.activeElement)
    queueMicrotask(() => {
      node.querySelector<HTMLElement>(':scope > summary')?.focus({ preventScroll: true });
    });
}

function release(): void {
  pressed = undefined;
  waiting.forEach((node, place) => {
    if (place.firstChild === node) return;
    takeOver(place.firstChild, node);
    place.replaceChildren(node);
  });
  waiting.clear();
}

/** The documents that are watched for presses (one in a browser). */
const watched = new WeakSet<Document>();

function watch(doc: Document): void {
  if (watched.has(doc)) return;
  watched.add(doc);
  doc.addEventListener(
    'pointerdown',
    (e) => {
      release();
      if (e.target instanceof Node) pressed = e.target;
    },
    true,
  );
  ['pointerup', 'pointercancel'].forEach((type) => {
    doc.addEventListener(
      type,
      () => {
        // After the click, which follows the pointer coming up
        setTimeout(release);
      },
      true,
    );
  });
}

/** Puts `node` into `place`, now or after the press on what is there. */
export function showNode(place: Element, node: Node): void {
  watch(place.ownerDocument);
  if (place.firstChild === node) {
    waiting.delete(place);
  } else if (pressed !== undefined && place.contains(pressed)) {
    waiting.set(place, node);
  } else {
    place.replaceChildren(node);
  }
}
