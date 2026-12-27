/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { useState } from '#preact';
import { Button, Dialog, DialogActions, ErrorBox, TextField } from '#ui/jsx';

import { t } from '../../i18n';
import type { App } from '../app';
import { createStory, messageOf, toExportName } from '../panels/saveStory';

/** Asks for the name of a new story that has the args of the Controls panel. */
export function CreateStoryDialog({ app, close }: { app: App; close: () => void }) {
  const [name, setName] = useState('');
  const [problem, setProblem] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const submit = async (): Promise<void> => {
    const exportName = name.replaceAll(/[^a-z0-9]/giu, '');
    if (exportName === '' || busy) return;
    setBusy(true);
    setProblem(undefined);
    try {
      await createStory(app, exportName, close);
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      id="soroe-create-story"
      title={t('Create new story')}
      description={t('This will add a new story to your existing stories file.')}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <TextField
          placeholder={t('Story export name')}
          aria-label={t('Story export name')}
          value={name}
          onInput={(e) => {
            const field = e.currentTarget;
            const typed = toExportName(field.value);
            // A letter that is left out changes the field only: the name, and so the view, stays
            if (typed !== field.value) field.value = typed;
            setName(typed);
          }}
        />
        {problem === undefined ? null : <ErrorBox alert>{problem}</ErrorBox>}
        <DialogActions>
          <Button onClick={close}>{t('Cancel')}</Button>
          <Button type="submit" disabled={name === ''} busy={busy}>
            {t('Create')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
