/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useId, useState } from '#jsx';

import { Dialog } from '../dialog';
import { TextField } from '../field';
import { Kbd } from '../kbd';
import {
  ARROWS,
  isComposing,
  matching,
  moved,
  takeKey,
  type ListItem,
  type ListKeyEvent,
} from '../listNav';
import { useWords } from './context';
import { inputOf, type FieldEvent } from './input';
import { VisuallyHidden } from './layout';
import { LoadLine } from './loadParts';
import { loadState, type LoadProps } from './loadState';
import { optionId } from './optionId';
import { Options } from './options';

import s from './command.module.css';

export type Command = ListItem & {
  onRun: () => void;
  /** Its shortcut, written for the platform. */
  keys?: string;
};

export type CommandPaletteProps = LoadProps & {
  /** What the `opens` of a `Button` names. For a shortcut of the app, call `showModal()` on it. */
  id: string;
  /** `Commands` */
  title: string;
  /** The name of the field, also shown in it: `Find a command`. */
  searchLabel: string;
  commands: readonly Command[];
  /** What is said, and shown when there is none. */
  countText?: (count: number) => string;
};

const shortcut = ({ keys }: Command) => (keys === undefined ? null : <Kbd>{keys}</Kbd>);

/** Everything the app can do, by name: type some letters, press Enter. */
export function CommandPalette({
  id,
  title,
  searchLabel,
  commands,
  countText,
  ...load
}: CommandPaletteProps) {
  const words = useWords();
  const countOf = countText ?? words.found;
  const state = loadState(words, load);
  const listId = useId();
  const [text, setText] = useState('');
  const [active, setActive] = useState<string | undefined>(undefined);
  const shown = matching(commands, text);
  // The best one is ready for Enter
  const at = active ?? moved(shown, undefined, 'first');
  const run = (command: Command): void => {
    const dialog = document.querySelector(`#${CSS.escape(id)}`);
    if (dialog instanceof HTMLDialogElement) dialog.close();
    command.onRun();
  };
  const onKeyDown = (e: ListKeyEvent): void => {
    if (isComposing(e)) return;
    const move = ARROWS[e.key];
    if (move !== undefined) setActive(moved(shown, at, move));
    else if (e.key === 'Enter') {
      const command = shown.find((item) => item.id === at);
      if (command !== undefined) run(command);
      // Nothing to run and an error showing: the way to try again without a mouse
      else if (state.isFailed) load.onRetry?.();
    } else return;
    takeKey(e);
  };
  return (
    <Dialog
      id={id}
      title={title}
      wide
      className={s['palette']}
      onClose={() => {
        setText('');
        setActive(undefined);
      }}
    >
      <TextField
        className={s['field']}
        role="combobox"
        aria-label={searchLabel}
        placeholder={searchLabel}
        aria-autocomplete="list"
        aria-expanded="true"
        aria-controls={listId}
        aria-activedescendant={optionId(listId, shown, at)}
        autoComplete="off"
        value={text}
        onInput={(e: FieldEvent) => {
          setText(inputOf(e)?.value ?? '');
          setActive(undefined);
        }}
        onKeyDown={onKeyDown}
      />
      <Options
        id={listId}
        className={s['list']}
        aria-label={title}
        aria-busy={state.busy}
        items={shown}
        active={at}
        selected={[]}
        onChoose={run}
        after={shortcut}
      />
      <LoadLine state={state} onRetry={load.onRetry} />
      {shown.length === 0 && state.said === null ? (
        <div className={s['none']} aria-hidden="true">
          {countOf(0)}
        </div>
      ) : null}
      <VisuallyHidden status>
        {state.said ?? (text === '' ? null : countOf(shown.length))}
      </VisuallyHidden>
    </Dialog>
  );
}
