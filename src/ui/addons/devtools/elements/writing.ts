/** What of the HTML is being written, for the lines of the tree. */
import { createContext } from '#preact';

import type { ElementsAction } from '../shared';
import type { Part } from './htmlParts';

export type Writing = {
  act: (action: ElementsAction) => void;
  /** The part that is written in. */
  at: { node: string; part: Part } | undefined;
  /** `focuses`: the line gets the focus back. */
  goTo: (at: { node: string; part: Part } | undefined, focuses: boolean) => void;
  /** The element whose whole HTML is written. */
  whole: { node: string; html: string } | undefined;
  closeWhole: () => void;
};

/** A context, because the tree draws a line again only when the line itself is another one. */
export const WritingContext = createContext<Writing | undefined>(undefined);
