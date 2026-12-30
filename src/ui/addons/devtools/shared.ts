/** Names and value shapes shared by the two halves of the devtools addon. */
import { isRecord } from '../../../shared/guards';

export const ADDON_ID = 'soroe/devtools';
export const PARAM_KEY = 'devtools';

/** `true` while hovering an element shows its styles. */
export const INSPECT_GLOBAL = 'inspect';

/** The conditions the canvas is shown under, named like Playwright's `emulateMedia`. */
export const RENDERING_GLOBAL = 'rendering';

export type Rendering = {
  colorScheme?: 'light' | 'dark' | undefined;
  reducedMotion?: 'reduce' | undefined;
  contrast?: 'more' | undefined;
  media?: 'print' | undefined;
  /** Speed of CSS animations and transitions: `1` is normal, `0` pauses them. */
  animationSpeed?: number | undefined;
  /** The browser's zoom: `1.25` for 125%. The page gets that much narrower in CSS pixels. */
  browserZoom?: number | undefined;
  /** The browser's font size, `1` for 16px: enlarges what is written in `rem`, `em` or `%`. */
  textScale?: number | undefined;
  /** Enlarges all text, `px` included, and leaves the layout's width alone. */
  textZoom?: number | undefined;
};

/** As far as browsers go (Chrome: 25% to 500%). */
const MIN_FACTOR = 0.25;
const MAX_FACTOR = 5;

const isFactor = (value: unknown): value is number =>
  typeof value === 'number' && value >= MIN_FACTOR && value <= MAX_FACTOR && value !== 1;

/** Reads the global (from a story, the toolbar or the URL), leaving out what it does not know. */
export function renderingOf(value: unknown): Rendering {
  if (!isRecord(value)) return {};
  const {
    colorScheme,
    reducedMotion,
    contrast,
    media,
    animationSpeed,
    browserZoom,
    textScale,
    textZoom,
  } = value;
  const speed = typeof animationSpeed === 'number' && animationSpeed >= 0 ? animationSpeed : 1;
  return {
    ...(colorScheme === 'light' || colorScheme === 'dark' ? { colorScheme } : {}),
    ...(reducedMotion === 'reduce' ? { reducedMotion } : {}),
    ...(contrast === 'more' ? { contrast } : {}),
    ...(media === 'print' ? { media } : {}),
    ...(speed === 1 ? {} : { animationSpeed: speed }),
    ...(isFactor(browserZoom) ? { browserZoom } : {}),
    ...(isFactor(textScale) ? { textScale } : {}),
    ...(isFactor(textZoom) ? { textZoom } : {}),
  };
}

/** Preview → manager: messages the story wrote since the last event. */
export const CONSOLE_EVENT = `${ADDON_ID}/console`;

export const LEVELS = ['error', 'warn', 'info', 'log', 'debug'] as const;

export type ConsoleMessage = { level: (typeof LEVELS)[number]; text: string };

/** Older messages are dropped, so a story that logs on every frame does not fill the page. */
export const MAX_MESSAGES = 200;

/** Manager → preview: whether the Elements panel is on screen. Payload: a boolean. */
export const WATCH = `${ADDON_ID}/watch`;
/** Manager → preview: what was done in the panel. Payload: an `ElementsAction`. */
export const ACT = `${ADDON_ID}/act`;
/** Preview → manager: what the panel shows. Payload: an `ElementsView`. */
export const VIEW = `${ADDON_ID}/view`;
/** Preview → manager: the HTML that was asked for with `readHtml`. Payload: a node's id and its HTML. */
export const HTML = `${ADDON_ID}/html`;

/** Manager → preview: when the box with the styles comes up at the pointer. Payload: a `TipDelay`. */
export const TIP = `${ADDON_ID}/tip`;
/** In ms after the pointer came to rest on an element. */
export type TipDelay = number | 'off';
export const TIP_DELAY = 500;

/** Longer values and texts, such as a picture in a `data:` URL, are cut in the lines of the HTML. */
export const MAX_IN_LINE = 2000;

export type ElementsAction =
  | { type: 'select'; node: string }
  /** Follow the pointer again. */
  | { type: 'release' }
  /** Mark a node on the canvas while the pointer is on its line. */
  | { type: 'point'; node?: string | undefined }
  | { type: 'expand'; node: string; open: boolean }
  | { type: 'setStyle'; rule: string; prop: string; value: string }
  /** Of a line of text, or of an element with nothing but text in it. */
  | { type: 'setText'; node: string; text: string }
  /** Without a `value` the attribute goes. `was`: it is another name for that one. */
  | { type: 'setAttr'; node: string; name: string; value?: string | undefined; was?: string }
  | { type: 'readHtml'; node: string }
  | { type: 'writeHtml'; node: string; html: string }
  | { type: 'undo'; edit: string }
  | { type: 'clear' };

/** A line of the HTML tree. A line of text has no `tag`. */
export type HtmlNode = {
  id: string;
  /** The line as plain text. */
  title: string;
  tag?: string | undefined;
  attrs: [name: string, value: string][];
  /** The text, for a line of text and for an element with nothing else in it. */
  text?: string | undefined;
  /** Its line breaks count, as in `<pre>`: it cannot be written in one line. */
  fixed?: boolean | undefined;
  /** Empty while the line is closed. */
  children?: HtmlNode[];
};

export type Declaration = {
  prop: string;
  /** With `!important`, where it has that. */
  value: string;
  /** Another declaration wins. */
  over: boolean;
  /** The id of its edit. */
  edit?: string | undefined;
};

export type StyleRule = {
  id: string;
  /** Undefined: the `style` attribute of the element. */
  selector?: string | undefined;
  /** `@media (width > 600px)` and the like, from the outside in. */
  context: string[];
  /** The file, where it has one. */
  source: string;
  /** The ancestor that hands these down. */
  from?: string | undefined;
  declarations: Declaration[];
};

export type StyleEdit = {
  kind: 'style';
  id: string;
  /** The selector, or the name of the element when its `style` attribute was changed. */
  where: string;
  context: string[];
  source: string;
  prop: string;
  /** Undefined: it was not there. */
  before?: string | undefined;
  after: string;
  /** For a `style` attribute: the story it is in. */
  story?: string | undefined;
};
export type HtmlEdit = {
  kind: 'html';
  id: string;
  where: string;
  before: string;
  after: string;
  story: string;
};
/** What the panel itself changed on the page. */
export type Edit = StyleEdit | HtmlEdit;
/** A setting of the component that was changed in Controls, as JSON. */
export type ArgEdit = {
  kind: 'arg';
  id: string;
  name: string;
  /** Undefined: the story does not set it. */
  before?: string | undefined;
  after?: string | undefined;
  story: string;
};
export type Change = Edit | ArgEdit;

export type ElementsView = {
  watched: boolean;
  /** An element was chosen: the panel does not follow the pointer. */
  pinned: boolean;
  nodes: HtmlNode[];
  expanded: string[];
  selected?:
    | {
        node: string;
        name: string;
        size: string;
        rules: StyleRule[];
        /** The names of the CSS variables there, to choose from. */
        variables: string[];
      }
    | undefined;
  /** Those of the other stories too. */
  edits: Edit[];
};
