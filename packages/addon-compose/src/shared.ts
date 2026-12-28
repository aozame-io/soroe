/** What the panel, the canvas and the dev server tell each other. */
import type { Field } from './layouts';
import type { Place, Props, ScreenNode } from './tree';

export const ADDON_ID = 'soroe/compose';
export const PANEL_ID = `${ADDON_ID}/panel`;
/** `parameters.compose`: `{ container: true }` on a story whose component takes children. */
export const PARAM_KEY = 'compose';

export const EVENTS = {
  /** Canvas → panel: a {@link Drawn}. */
  DRAWN: `${ADDON_ID}/drawn`,
  /** Panel → canvas: a {@link Draft}. */
  DRAFT: `${ADDON_ID}/draft`,
  /** Panel → canvas: "tell me what you drew". */
  ASK: `${ADDON_ID}/ask`,
  /** Canvas → panel: the id of the node that was clicked. */
  SELECT: `${ADDON_ID}/select`,
  /** Canvas → panel: a {@link Drop}. */
  DROP: `${ADDON_ID}/drop`,
  /** Panel → dev server, which answers `READY`: saving is possible. */
  HELLO: `${ADDON_ID}/hello`,
  READY: `${ADDON_ID}/ready`,
  /** Panel → dev server: a {@link Save}, answered by a {@link Saved}. */
  SAVE: `${ADDON_ID}/save`,
  SAVED: `${ADDON_ID}/saved`,
} as const;

/** What the panel knows of a story that is on the screen. */
export type PartInfo = {
  /** The name of the component, as in the code. */
  name: string;
  fields: Field[];
  /** The story's own values of the fields. */
  values: Props;
  holds: boolean;
  /** The story draws itself, so its props are not known. */
  customRender: boolean;
};

export type PaletteStory = { id: string; title: string; name: string };

export type Drawn = {
  /** The file, see `preset.ts`. */
  key: string;
  title?: string | undefined;
  /** As in the file, and as drawn now. */
  saved: ScreenNode;
  root: ScreenNode;
  /** By the id of the story. Without the ones that do not exist (any more). */
  parts: Record<string, PartInfo>;
  palette: PaletteStory[];
  code: string;
  /** The canvas lets the user pick and move parts. */
  editing: boolean;
};

export type Draft = { key: string; root: ScreenNode; selected: string; editing: boolean };

/** What is dragged: a part of the palette, or a node that is on the screen. */
export type Drag = { part: ScreenNode['part'] } | { node: string };
export type Drop = { drag: Drag; place: Place };

/** `as` makes a new file next to the old one, with that title. */
export type Save = { key: string; screen: string; as?: string | undefined };
export type Saved = { key: string; error?: string | undefined; as?: string | undefined };

/** The type of the data of a drag, so that files or text dragged over the canvas do nothing. */
export const DRAG_TYPE = 'application/x-soroe-part';
