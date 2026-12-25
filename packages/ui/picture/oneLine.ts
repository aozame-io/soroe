/**
 * Keeps text on one line in a picture when it is on one line on the page. Safari sets the text of a picture
 * a hair wider than that of the page, so the last word of a box as wide as its text went to a second line.
 */
type Seen = { text: string; keep: string | undefined };

/** Whether everything in the element is beside each other, and so on one line. */
function onOneLine(element: Element): boolean {
  const range = document.createRange();
  range.selectNodeContents(element);
  let top = -Infinity;
  let bottom = Infinity;
  [...range.getClientRects()].forEach((rect) => {
    if (rect.width === 0) return;
    top = Math.max(top, rect.top);
    bottom = Math.min(bottom, rect.bottom);
  });
  return top !== -Infinity && top < bottom;
}

/** The `white-space` that breaks no line and treats spaces as before. */
const UNBROKEN: Record<string, string> = { 'pre-wrap': 'pre', 'break-spaces': 'pre' };

function kept({ parentElement }: Text): string | undefined {
  if (parentElement === null || !onOneLine(parentElement)) return undefined;
  return UNBROKEN[getComputedStyle(parentElement).whiteSpace] ?? 'nowrap';
}

/** The two hooks of modern-screenshot that do it, for one picture. */
export function oneLine(): { filter: (node: Node) => boolean; onCloneNode: (copy: Node) => void } {
  const seen: Seen[] = [];
  return {
    // Asked for each node of the page in order, just before it is copied
    filter: (node) => {
      if (node instanceof Text && node.data.trim() !== '')
        seen.push({ text: node.data, keep: kept(node) });
      return true;
    },
    onCloneNode: (copy) => {
      const texts = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
      let at = 0;
      // oxlint-disable-next-line no-restricted-syntax -- a TreeWalker is read node by node
      while (texts.nextNode()) {
        const { textContent: text, parentElement } = texts.currentNode;
        // A few elements are copied as something else, with text that the page does not have
        let found = at;
        // oxlint-disable-next-line no-restricted-syntax -- goes on from the last text that was found
        while (found < seen.length && seen[found]?.text !== text) found += 1;
        if (found === seen.length) continue;
        at = found + 1;
        const keep = seen[found]?.keep;
        if (keep !== undefined) parentElement?.style.setProperty('white-space', keep);
      }
    },
  };
}
