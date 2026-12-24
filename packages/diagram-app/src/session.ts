/** The drawing that is open, and the file it belongs to. The window around the editor (app.tsx) shows its state. */
import { DiagramError, newDiagram, readDiagram, type Diagram } from '@soroe/diagram/preact';

import {
  changedElsewhere,
  download,
  pickFile,
  pickPlace,
  readHandle,
  writeHandle,
  type OpenedFile,
  type Place,
} from './disk';
import { formOf, savedName, textFor } from './format';
import type { FileHandle } from './platform';
import type { Words } from './words';

/** What the reader is asked before something is lost. */
type Question = { kind: 'discard' | 'overwrite'; yes: () => void };
type Failure = 'notOpened' | 'newer' | 'notSaved';

type State = {
  /** The name of the file; missing for a new drawing. */
  readonly name: string | undefined;
  /** The drawing as it was opened. The editor keeps the edits. */
  readonly opened: Diagram;
  readonly edited: boolean;
  readonly question: Question | undefined;
  readonly failed: Failure | undefined;
};

export type Session = {
  state: () => State;
  /** Calls this with every new state from now on. */
  watch: (listener: (state: State) => void) => void;
  /** The editor has another drawing now. */
  edit: (diagram: Diagram) => void;
  create: () => void;
  open: () => void;
  /** Opens the file the app was started with. */
  launch: (handle: FileHandle) => void;
  save: () => Promise<void>;
  saveAs: () => Promise<void>;
  answer: (yes: boolean) => void;
  /** Takes the message about a file away. */
  dismiss: () => void;
};

export function createSession(words: Words): Session {
  let onState: ((next: State) => void) | undefined;
  let now = newDiagram(words.page);
  /** The drawing as it is in the file. An undo that comes back to it brings the same one. */
  let saved = now;
  let place: Place | undefined;
  let saving = false;
  let state: State = {
    name: undefined,
    opened: now,
    edited: false,
    question: undefined,
    failed: undefined,
  };

  const set = (next: Partial<State>): void => {
    state = { ...state, ...next, edited: now !== saved };
    onState?.(state);
  };
  const show = (diagram: Diagram, name: string | undefined, from: Place | undefined): void => {
    now = diagram;
    saved = diagram;
    place = from;
    set({ opened: diagram, name, question: undefined, failed: undefined });
  };
  /** Does it at once, or after a yes when there is something to lose. */
  const unlessEdited = (go: () => void): void => {
    if (state.edited) set({ question: { kind: 'discard', yes: go } });
    else go();
  };
  const openFrom = async (choose: () => Promise<OpenedFile | undefined>): Promise<void> => {
    try {
      const file = await choose();
      if (file === undefined) return;
      const diagram = await readDiagram(file.file);
      show(diagram, file.name, formOf(file.name) === undefined ? undefined : file.place);
    } catch (error) {
      const isNewer = error instanceof DiagramError && error.isNewer;
      set({ failed: isNewer ? 'newer' : 'notOpened' });
    }
  };

  /** One at a time: a second Ctrl+S waits for nothing, and the drawing stays marked as edited. */
  const writing = async (work: () => Promise<void>): Promise<void> => {
    if (saving) return;
    saving = true;
    try {
      await work();
    } catch {
      set({ failed: 'notSaved' });
    } finally {
      saving = false;
    }
  };
  const writeTo = async (handle: FileHandle): Promise<void> => {
    const diagram = now;
    place = await writeHandle(handle, textFor(handle.name, diagram));
    saved = diagram;
    set({ name: handle.name, failed: undefined });
  };
  const saveAs = (): Promise<void> =>
    writing(async () => {
      const name = savedName(state.name ?? words.untitled, now);
      const handle = await pickPlace(name, words.files);
      if (handle === undefined) return;
      if (handle !== 'none') {
        await writeTo(handle);
        return;
      }
      download(name, textFor(name, now));
      saved = now;
      set({ name, failed: undefined });
    });

  return {
    state: () => state,
    watch(listener) {
      onState = listener;
    },
    edit(diagram) {
      now = diagram;
      if (state.edited !== (now !== saved)) set({});
    },
    create: () => unlessEdited(() => show(newDiagram(words.page), undefined, undefined)),
    open: () => unlessEdited(() => void openFrom(() => pickFile(words.files))),
    launch: (handle) => unlessEdited(() => void openFrom(() => readHandle(handle))),
    saveAs,
    save() {
      const at = place;
      if (at === undefined) return saveAs();
      return writing(async () => {
        if (await changedElsewhere(at)) {
          const yes = (): void => void writing(() => writeTo(at.handle));
          set({ question: { kind: 'overwrite', yes } });
        } else await writeTo(at.handle);
      });
    },
    answer(yes) {
      const { question } = state;
      if (question === undefined) return;
      set({ question: undefined });
      if (yes) question.yes();
    },
    dismiss: () => set({ failed: undefined }),
  };
}
