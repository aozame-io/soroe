/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useRef, useState } from '#jsx';
import { Button, Dialog, DialogActions, FormField, TextArea } from '#soroe-ui';

import { measuring } from './draw/text';
import type { Stage } from './editor/stage';
import { DiagramError } from './file/error';
import { routeFor } from './file/fresh';
import type { DiagramWords } from './words';
import { writtenThings } from './written/written';

import s from './diagram.module.css';

export type FromTextProps = {
  /** What the item of the menu names to open it. */
  id: string;
  stage: Stage;
  words: DiagramWords;
};

/** A window for the text of a diagram, which puts the shapes and lines of it on the page. */
export function FromText({ id, stage, words }: FromTextProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [wrong, setWrong] = useState('');
  const insert = (): void => {
    const field = ref.current?.querySelector('textarea');
    const dialog = ref.current?.closest('dialog');
    if (field === null || field === undefined) return;
    const { editor, commands } = stage;
    try {
      const things = writtenThings(field.value, {
        layer: editor.layer(),
        route: routeFor(editor.diagram()),
        measure: measuring(field.ownerDocument),
      });
      commands.stampBelow(things);
    } catch (error) {
      if (!(error instanceof DiagramError)) throw error;
      setWrong(error.line === undefined ? words.unknownText : words.unreadLine(error.line));
      field.focus();
      return;
    }
    commands.fit();
    setWrong('');
    field.value = '';
    dialog?.close();
  };
  return (
    <Dialog id={id} title={words.fromText} wide>
      <div ref={ref}>
        <FormField label={words.fromTextField} hint={words.fromTextHint} error={wrong}>
          {(control) => <TextArea {...control} className={s['from-text']} code rows={14} />}
        </FormField>
      </div>
      <DialogActions>
        <Button closes={id}>{words.cancel}</Button>
        <Button tone="primary" onClick={insert}>
          {words.insert}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
