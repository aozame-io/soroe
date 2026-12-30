/** The story of an entry: as its file has it, or as the reader wrote it in the Code tab. */
import type { IndexEntry } from '../../../shared/types';
import type { CsfModule } from '../../../story/run/compose';
import { prepareEntry, type ControllerOptions } from '../controllerParts';
import { editsOf, overriddenArgs, type Current } from '../overrides';
import { writtenStory } from './story';

type Prepared = Pick<Current, 'prepared' | 'written'> & {
  /** Why the code cannot be drawn. The story is the file's then. */
  error?: string;
};

export async function prepareWritten(
  entry: IndexEntry,
  mod: CsfModule,
  { preview, renderer }: Pick<ControllerOptions, 'preview' | 'renderer'>,
  code: string | undefined,
): Promise<Prepared> {
  const prepare = (from: CsfModule) => prepareEntry(entry, from, preview, renderer);
  const original = prepare(mod);
  if (code === undefined) return { prepared: original };
  try {
    const prepared = await writtenStory(code, { entry, mod, original, renderer, prepare });
    return { prepared, written: { code, original } };
  } catch (error) {
    return { prepared: original, error: error instanceof Error ? error.message : String(error) };
  }
}

type Screen = {
  current: () => Current | undefined;
  /** Something about the args changed that needs no drawing. */
  retell: () => void;
  show: (next: Current) => Promise<void>;
};

/**
 * Takes the reader's code for the story on screen, or its own again (without `code`). Code with an error
 * changes nothing on screen.
 */
export function createEditing(
  o: ControllerOptions,
  { current, retell, show }: Screen,
): (id: string, code?: string) => Promise<void> {
  let turn = 0;
  return async (id, code) => {
    const entry = current()?.entry;
    if (entry?.id !== id) return;
    turn += 1;
    const mine = turn;
    const made = await prepareWritten(entry, await o.load(entry.importPath), o, code);
    const before = current();
    // Written on, or gone to another story, meanwhile
    if (mine !== turn || before?.entry.id !== id) return;
    const { prepared, written, error } = made;
    o.post({ type: 'codeChecked', id, error });
    if (error !== undefined) return;
    const { args } = editsOf(before);
    await show({ entry, prepared, args: overriddenArgs(prepared, { args }, retell), written });
  };
}
