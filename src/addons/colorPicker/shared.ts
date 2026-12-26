/** Names and value shapes shared by the two halves of the color picker. */
import type { PickedColor } from '#ui/color';

export const ADDON_ID = 'soroe/color-picker';

/** Manager → preview: which CSS variables have this color? Payload: the color. */
export const LOOKUP = `${ADDON_ID}/lookup`;
/** Preview → manager: the answer. Payload: the color, names of variables. */
export const VARIABLES = `${ADDON_ID}/variables`;
/** Manager → preview: let the user point at an element (browsers without an eyedropper). Payload: on or off. */
export const POINT = `${ADDON_ID}/point`;
/** Preview → manager: what was pointed at, or nothing when the user gave up. Payload: a `Picked`. */
export const PICKED = `${ADDON_ID}/picked`;

export type Picked = Pick<PickedColor, 'color' | 'use'>;
