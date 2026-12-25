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

function release(): void {
  pressed = undefined;
  waiting.forEach((node, place) => {
    if (place.firstChild !== node) place.replaceChildren(node);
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
