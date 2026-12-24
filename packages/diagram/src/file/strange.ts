/** What stands among the cells of a page and is none: it is kept, behind the cell it stood behind. */
import type { Page } from '../model';
import { keptOf } from './readCell';
import { elementsOf, type XmlElement } from './xml';

/** Gives what follows the cell of each thing that is still there, and under `undefined` what comes before all. */
export function strangeOf(page: Page): Map<XmlElement | undefined, XmlElement[]> {
  const found = new Map<XmlElement | undefined, XmlElement[]>();
  const root = page.kept?.root;
  if (root === undefined) return found;
  const there = new Set(page.things.map(({ kept }) => kept?.around ?? kept?.cell));
  let last: XmlElement | undefined;
  for (const element of elementsOf(root)) {
    if (there.has(element)) last = element;
    else if (keptOf(element) === undefined) found.set(last, [...(found.get(last) ?? []), element]);
  }
  return found;
}
