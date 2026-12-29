import { argsDelta, mergeArgs } from '../../csf/urlArgs';
import { toArgTypes } from '../../csf/urlArgTypes';
/** The args a story is shown with: its own or those of the page around it, the user's changes on top, then the ones from the URL. */
import type { PreparedStory } from '../../story/compose';
import type { Args, IndexEntry } from '../../types';
import type { Overrides } from '../channel';
import { patchArgs } from './docsArgs';
import { withCode } from './written';

/** The story on screen. */
export type Current = { entry: IndexEntry; prepared: PreparedStory; args: Args };

/** What the user changed in the story on screen, to select it again with. */
export function editsOf(current: Current): Overrides {
  return { args: argsDelta(current.prepared.initialArgs, current.args) };
}

/** `told`: the error of a function that was written in Controls has changed. */
export function overriddenArgs(prepared: PreparedStory, over: Overrides, told: () => void): Args {
  const { initialArgs, argTypes } = prepared;
  const args = mergeArgs(
    mergeArgs(patchArgs(initialArgs, over.given ?? {}), over.args ?? {}),
    toArgTypes(over.urlArgs ?? {}, argTypes, initialArgs),
  );
  return withCode(args, over.code ?? {}, initialArgs, told);
}
