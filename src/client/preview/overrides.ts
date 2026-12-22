/** The args a story is shown with: its own, the user's changes on top, then the ones from the URL. */
import type { PreparedStory } from '../../compose';
import type { Args } from '../../types';
import { argsDelta, mergeArgs } from '../../urlArgs';
import { toArgTypes } from '../../urlArgTypes';
import type { Overrides } from '../channel';

/** What the user changed in the story on screen, to select it again with. */
export function editsOf(current: { prepared: PreparedStory; args: Args }): Overrides {
  return { args: argsDelta(current.prepared.initialArgs, current.args) };
}

export function overriddenArgs(prepared: PreparedStory, over: Overrides): Args {
  const { initialArgs, argTypes } = prepared;
  return mergeArgs(
    mergeArgs(initialArgs, over.args ?? {}),
    toArgTypes(over.urlArgs ?? {}, argTypes, initialArgs),
  );
}
