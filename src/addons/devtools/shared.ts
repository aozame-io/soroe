/** Names and value shapes shared by the two halves of the devtools addon. */
import { isRecord } from '../../guards';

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
