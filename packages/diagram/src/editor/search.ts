/** Looks for words in the texts of a drawing, on all of its pages. */
import { plain, type Diagram } from '../model';
import { familyOf, isLocked, isShown } from '../shapes/place';

export type Found = { readonly page: string; readonly id: string };

const folded = (text: string): string =>
  text.normalize('NFKC').toLowerCase().replaceAll(/\s+/gu, ' ');

/** The things whose text has these words in it. What is hidden or locked cannot be gone to. */
export function found(diagram: Diagram, words: string): Found[] {
  const wanted = folded(words).trim();
  if (wanted === '') return [];
  return diagram.pages.flatMap((page) => {
    const family = familyOf(page.things);
    return page.things.flatMap((thing) =>
      thing.kind !== 'layer' &&
      folded(plain(thing.text)).includes(wanted) &&
      isShown(family, thing) &&
      !isLocked(family, thing)
        ? [{ page: page.id, id: thing.id }]
        : [],
    );
  });
}
