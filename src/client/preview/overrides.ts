import { argsDelta, mergeArgs } from '../../csf/urlArgs';
import { toArgTypes } from '../../csf/urlArgTypes';
/** The args a story is shown with: its own or those of the page around it, the user's changes on top, then the ones from the URL. */
import type { PreparedStory } from '../../story/compose';
import type { Args, IndexEntry } from '../../types';
import type { Overrides } from '../channel';
import { patchArgs } from './docsArgs';

/** The story on screen. */
export type Current = { entry: IndexEntry; prepared: PreparedStory; args: Args };

/** What the user changed in the story on screen, to select it again with. */
export function editsOf(current: Current): Overrides {
  return { args: argsDelta(current.prepared.initialArgs, current.args) };
}

export function overriddenArgs(prepared: PreparedStory, over: Overrides): Args {
  const { initialArgs, argTypes } = prepared;
  return mergeArgs(
    mergeArgs(patchArgs(initialArgs, over.given ?? {}), over.args ?? {}),
    toArgTypes(over.urlArgs ?? {}, argTypes, initialArgs),
  );
}
