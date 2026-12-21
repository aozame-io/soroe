/**
 * `@soroe/soroe/highlight`: Storybook's `storybook/highlight` events and types. Emit them on the
 * channel from a story, a decorator or an addon to outline elements of the story:
 *
 *   import { HIGHLIGHT } from '@soroe/soroe/highlight';
 *   addons.getChannel().emit(HIGHLIGHT, { id: 'my-addon/buttons', selectors: ['button'] });
 *
 * Highlights are cleared when another story is shown. Browser-safe.
 */

const ADDON_ID = 'storybook/highlight';

/** Payload: `HighlightOptions`. A highlight without an `id` is ignored. */
export const HIGHLIGHT = `${ADDON_ID}/add`;
/** Payload: the `id` of the highlight to remove. */
export const REMOVE_HIGHLIGHT = `${ADDON_ID}/remove`;
/** Removes every highlight, also those of other addons. */
export const RESET_HIGHLIGHT = `${ADDON_ID}/reset`;
/** Payload: a selector and optional `ScrollIntoViewOptions`. Scrolls to the element and blinks it. */
export const SCROLL_INTO_VIEW = `${ADDON_ID}/scroll-into-view`;
/** Sent when a `clickable` menu item is clicked: `(highlightId, itemId, ClickEventDetails)`. */
export const HIGHLIGHT_MENU_CLICK = `${ADDON_ID}/menu-click`;

export type HighlightIcon = 'chevronLeft' | 'chevronRight' | 'info' | 'shareAlt';

export type HighlightMenuItem = {
  /** Unique identifier for the menu item */
  id: string;
  /** Title of the menu item */
  title: string;
  /** Description of the menu item */
  description?: string | undefined;
  /** Icon for the menu item, left side */
  iconLeft?: HighlightIcon | undefined;
  /** Icon for the menu item, right side */
  iconRight?: HighlightIcon | undefined;
  /** Render the item as a button that emits `HIGHLIGHT_MENU_CLICK` when clicked */
  clickable?: boolean | undefined;
  /** Selectors for which this menu item shows (subset of `selectors`) */
  selectors?: string[] | undefined;
};

export type HighlightOptions = {
  /** Unique identifier for the highlight, used to remove it later and to attribute menu clicks */
  id: string;
  /** CSS selectors of the elements */
  selectors: string[];
  /** Priority of the highlight, higher takes precedence, defaults to 0 */
  priority?: number | undefined;
  /** CSS styles of the highlight box (camelCase or kebab-case property names) */
  styles?: Record<string, string> | undefined;
  /** Styles added while the box is hovered */
  hoverStyles?: Record<string, string> | undefined;
  /** Styles added while the box is focused or selected */
  focusStyles?: Record<string, string> | undefined;
  /** `@keyframes` rules the styles use */
  keyframes?: string | undefined;
  /** Groups of menu items shown when a highlighted element is clicked. `[]` shows only the element list. */
  menu?: HighlightMenuItem[][] | HighlightMenuItem[] | undefined;
};

export type ClickEventDetails = {
  top: number;
  left: number;
  width: number;
  height: number;
  selectors: string[];
  element: { localName: string; tagName: string };
};

/** `parameters.highlight` */
export type HighlightParameters = {
  highlight?: { disable?: boolean | undefined } | undefined;
};
