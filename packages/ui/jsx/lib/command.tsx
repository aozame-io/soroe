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
import { optionId } from './optionId';
import { Options } from './options';

import s from './command.module.css';

export type Command = ListItem & {
  onRun: () => void;
  /** Its shortcut, written for the platform. */
  keys?: string;
};

export type CommandPaletteProps = {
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
}: CommandPaletteProps) {
  const words = useWords();
  const countOf = countText ?? words.found;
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
        items={shown}
        active={at}
        selected={[]}
        onChoose={run}
        after={shortcut}
      />
      {shown.length === 0 ? (
        <div className={s['none']} aria-hidden="true">
          {countOf(0)}
        </div>
      ) : null}
      <VisuallyHidden status>{text === '' ? null : countOf(shown.length)}</VisuallyHidden>
    </Dialog>
  );
}
