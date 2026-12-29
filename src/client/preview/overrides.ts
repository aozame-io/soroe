import { argsDelta, mergeArgs } from '../../csf/urlArgs';
import { toArgTypes } from '../../csf/urlArgTypes';
/** The args a story is shown with: its own or those of the page around it, the user's changes on top, then the ones from the URL. */
import type { PreparedStory } from '../../story/compose';
import type { Args, IndexEntry } from '../../types';
import type { Overrides } from '../channel';
import { patchArgs } from './docsArgs';

/** The story on screen. */
export type Current = {
  entry: IndexEntry;
  prepared: PreparedStory;
  args: Args;
  /** The reader's code in the Code tab that `prepared` was made of, and the story of the file. */
  written?: { code: string; original: PreparedStory } | undefined;
};

/** What the user changed in the story on screen, to select it again with. */
export function editsOf(current: Current): Overrides {
  const { prepared, args, written } = current;
  return { args: argsDelta(prepared.initialArgs, args), code: written?.code };
}

export function overriddenArgs(prepared: PreparedStory, over: Overrides): Args {
  const { initialArgs, argTypes } = prepared;
  return mergeArgs(
    mergeArgs(patchArgs(initialArgs, over.given ?? {}), over.args ?? {}),
    toArgTypes(over.urlArgs ?? {}, argTypes, initialArgs),
  );
}
