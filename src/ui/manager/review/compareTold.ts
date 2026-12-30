/** What the other frame of a comparison is told when the canvas shows something else (./compare.ts). */
import type { ToPreview } from '../../../shared/channel/channel';
import type { Args, Globals } from '../../../shared/types';
import { currentLocale } from '../../common/i18n';
import { docsColors } from '../settings/uiMode';
import { state } from '../state';

/** The language and the colors of this UI, which docs pages follow. */
function uiNow() {
  const { mode, shade, theme } = docsColors();
  return {
    locale: currentLocale(),
    colorMode: mode,
    colorShade: shade,
    ...(theme === undefined ? {} : { colorTheme: theme }),
  };
}

/** What the other frame was last asked to show. */
export type Shown = {
  id: string | undefined;
  /** The address that shows it. */
  src: string;
  /** The address the frame loaded: it stays while the frame can be told what to show. */
  frame: string;
  /** The args that differ from the story's own, and the globals. */
  args: Args;
  globals: Globals;
  /** The story waits for the user before its play function. */
  held: boolean;
  /** The language and colors it was told. An address does not carry them. */
  ui?: ReturnType<typeof uiNow>;
};

/** A docs page there would differ from this one by its language or its colors. */
export const hasOtherUi = (shown: Shown): boolean =>
  state.viewMode === 'docs' && !same(shown.ui, uiNow());

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** The entries of `now` that `before` does not have with the same value. */
const changed = (before: Args, now: Args): Args =>
  Object.fromEntries(Object.entries(now).filter(([key, value]) => !same(before[key], value)));

/**
 * The messages that take the frame from what it shows to the story or docs page `id` as it is `now`: the whole story
 * when it is another one or plays differently, else only the args and globals that changed, as the
 * canvas gets them.
 */
export function messagesFor(
  shown: Shown,
  id: string,
  now: Pick<Shown, 'args' | 'globals' | 'held'>,
): { messages: ToPreview[]; ui: Shown['ui'] } {
  if (id !== shown.id || now.held !== shown.held || hasOtherUi(shown)) {
    const ui = uiNow();
    const messages: ToPreview[] = [
      {
        type: 'selectStory',
        id,
        viewMode: state.viewMode,
        args: now.args,
        ...(now.held ? { autoplay: false } : {}),
        globals: now.globals,
        ...ui,
      },
    ];
    return { messages, ui };
  }
  const reset = Object.keys(shown.args).filter((key) => !(key in now.args));
  const args = changed(shown.args, now.args);
  const globals = changed(shown.globals, now.globals);
  const messages = [
    ...(reset.length > 0 ? [{ type: 'resetArgs' as const, keys: reset }] : []),
    ...(Object.keys(args).length > 0 ? [{ type: 'updateArgs' as const, args }] : []),
    ...(Object.keys(globals).length > 0 ? [{ type: 'setGlobals' as const, globals }] : []),
  ];
  return { messages, ui: shown.ui };
}
