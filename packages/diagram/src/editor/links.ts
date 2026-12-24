/** Where a click on a thing leads: to another page of the drawing, or out of it. */
import { targetOf, type Target } from '../file/address';
import type { Thing } from '../model';
import { around } from '../shapes/place';
import type { Editor } from './editor';

/** Opens the address beside the page that shows the drawing, which it then knows nothing of. */
export const visitFrom =
  ({ defaultView }: Document) =>
  (address: string): void => {
    defaultView?.open(address, '_blank', 'noopener,noreferrer');
  };

export function linkCommands(
  editor: Editor,
  { visit, fit }: { visit: (address: string) => void; fit: () => void },
) {
  const isThere = (target: Target | undefined): target is Target =>
    target !== undefined &&
    ('address' in target || editor.diagram().pages.some((page) => page.id === target.page));
  /** The target of the thing, or else of what it lies in. */
  const leadsTo = (id: string): Target | undefined => {
    const { family } = editor.scene();
    const thing = family.byId.get(id);
    if (thing === undefined) return undefined;
    return [thing, ...around(family, thing)]
      .map((one: Thing) => targetOf(one.link))
      .find((target) => isThere(target));
  };
  return {
    hasLink: (id: string): boolean => leadsTo(id) !== undefined,
    /** Goes where the link of the thing leads. `false` when it has none that may be opened. */
    follow: (id: string): boolean => {
      const target = leadsTo(id);
      if (target === undefined) return false;
      if ('address' in target) visit(target.address);
      else {
        editor.showPage(target.page);
        fit();
      }
      return true;
    },
  };
}
