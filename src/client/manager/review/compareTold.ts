/** What the other frame of a comparison is told when the canvas shows something else (./compare.ts). */
import type { ColorMode } from '../../../theming';
import type { Args, Globals } from '../../../types';
import type { ToPreview } from '../../channel';
import type { Locale } from '../../i18n';
import type { LightShade } from '../../lightShade';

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
};

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** The entries of `now` that `before` does not have with the same value. */
const changed = (before: Args, now: Args): Args =>
  Object.fromEntries(Object.entries(now).filter(([key, value]) => !same(before[key], value)));

/**
 * The messages that take the frame from what it shows to story `id` as it is `now`: the whole story
 * when it is another one or plays differently, else only the args and globals that changed, as the
 * canvas gets them.
 */
export function messagesFor(
  shown: Shown,
  id: string,
  now: Pick<Shown, 'args' | 'globals' | 'held'>,
  ui: { locale: Locale; colorMode: ColorMode; colorShade?: LightShade },
): ToPreview[] {
  if (id !== shown.id || now.held !== shown.held)
    return [
      {
        type: 'selectStory',
        id,
        viewMode: 'story',
        args: now.args,
        ...(now.held ? { autoplay: false } : {}),
        globals: now.globals,
        ...ui,
      },
    ];
  const reset = Object.keys(shown.args).filter((key) => !(key in now.args));
  const args = changed(shown.args, now.args);
  const globals = changed(shown.globals, now.globals);
  return [
    ...(reset.length > 0 ? [{ type: 'resetArgs' as const, keys: reset }] : []),
    ...(Object.keys(args).length > 0 ? [{ type: 'updateArgs' as const, args }] : []),
    ...(Object.keys(globals).length > 0 ? [{ type: 'setGlobals' as const, globals }] : []),
  ];
}
