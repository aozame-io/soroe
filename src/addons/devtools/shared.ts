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
};

/** Reads the global (from a story, the toolbar or the URL), leaving out what it does not know. */
export function renderingOf(value: unknown): Rendering {
  if (!isRecord(value)) return {};
  const { colorScheme, reducedMotion, contrast, media, animationSpeed } = value;
  const speed = typeof animationSpeed === 'number' && animationSpeed >= 0 ? animationSpeed : 1;
  return {
    ...(colorScheme === 'light' || colorScheme === 'dark' ? { colorScheme } : {}),
    ...(reducedMotion === 'reduce' ? { reducedMotion } : {}),
    ...(contrast === 'more' ? { contrast } : {}),
    ...(media === 'print' ? { media } : {}),
    ...(speed === 1 ? {} : { animationSpeed: speed }),
  };
}

/** Preview → manager: messages the story wrote since the last event. */
export const CONSOLE_EVENT = `${ADDON_ID}/console`;

export const LEVELS = ['error', 'warn', 'info', 'log', 'debug'] as const;

export type ConsoleMessage = { level: (typeof LEVELS)[number]; text: string };

/** Older messages are dropped, so a story that logs on every frame does not fill the page. */
export const MAX_MESSAGES = 200;
