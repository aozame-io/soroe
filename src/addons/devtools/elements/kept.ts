/** What this browser keeps of the Elements panel. */
import { array, minLength, object, picklist, pipe, type InferOutput } from '#vendor/valibot.js';

import { readStored, writeStored } from '../../../client/stored';
import { LAYOUTS, PANES, TIPS } from './views';

const KEY = 'elementsPanel';
const Kept = object({
  /** The views that are chosen, the one that was asked for last at the end. */
  panes: pipe(array(picklist(PANES)), minLength(1)),
  layout: picklist(LAYOUTS),
  tip: picklist(TIPS),
});
type Kept = InferOutput<typeof Kept>;

// With room for only one, the HTML shows
export const readKept = (): Kept =>
  readStored(KEY, Kept) ?? { panes: ['applied', 'html'], layout: 'auto', tip: '500' };
export const keep = ({ panes, layout, tip }: Kept): void =>
  writeStored(KEY, { panes, layout, tip });
