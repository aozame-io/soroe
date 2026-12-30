/** The args a story is shown with: its own or those of the page around it, the user's changes on top, then the ones from the URL. */
import type { Overrides } from '../../shared/channel/channel';
import { argsDelta, mergeArgs } from '../../shared/csf/urlArgs';
import { toArgTypes } from '../../shared/csf/urlArgTypes';
import type { Args, IndexEntry } from '../../shared/types';
import type { PreparedStory } from '../../story/run/compose';
import { patchArgs, resetArgs } from './docsArgs';
import { withCode } from './written';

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
  return { args: argsDelta(prepared.initialArgs, args), storyCode: written?.code };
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

/** What the user can do to the args in Controls. `edit` changes those of the story on screen. */
export const argEdits = (
  edit: (change: (c: Current) => Args) => Promise<void>,
  told: () => void,
) => ({
  updateArgs: (patch: Args) => edit((c) => patchArgs(c.args, patch)),
  setCode: (arg: string, code: string) =>
    edit((c) => withCode(c.args, { [arg]: code }, c.prepared.initialArgs, told)),
  resetArgs: (keys?: string[]) => edit((c) => resetArgs(c.args, c.prepared.initialArgs, keys)),
});
