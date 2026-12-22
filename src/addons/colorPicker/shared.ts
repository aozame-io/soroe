/** Names and value shapes shared by the two halves of the color picker. */
import type { MessageKey } from '../../client/locales/ja';
import type { Rgba } from '../devtools/contrast';

export const ADDON_ID = 'soroe/color-picker';

/** Manager → preview: which CSS variables have this color? Payload: the color. */
export const LOOKUP = `${ADDON_ID}/lookup`;
/** Preview → manager: the answer. Payload: the color, names of variables. */
export const VARIABLES = `${ADDON_ID}/variables`;
/** Manager → preview: let the user point at an element (browsers without an eyedropper). Payload: on or off. */
export const POINT = `${ADDON_ID}/point`;
/** Preview → manager: what was pointed at, or nothing when the user gave up. Payload: a `Picked`. */
export const PICKED = `${ADDON_ID}/picked`;

/** What an element uses the color for. */
const USES = [
  'Text color',
  'Background color',
  'Fill color',
  'Stroke color',
] as const satisfies MessageKey[];

export type Picked = { color: Rgba; use: (typeof USES)[number] };
