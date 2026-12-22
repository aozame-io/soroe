/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { useState } from '#preact';
import { Button, Icon } from '#ui/jsx';

import { t } from '../i18n';
import type { App } from './app';
import { CreateStoryDialog } from './createStoryDialog';
import { openModal } from './modal';
import { updateStory } from './saveStory';

import s from './saveStory.module.css';

/** Under the controls once an arg changed: save the args in the story, or in a new one. */
export function SaveBar({ app }: { app: App }) {
  const [saving, setSaving] = useState(false);
  const update = async (): Promise<void> => {
    setSaving(true);
    await updateStory(app);
    setSaving(false);
  };
  return (
    <div class={s['save-bar']} role="group" aria-label={t('Save changes')}>
      <span>{t('You modified this story. Do you want to save your changes?')}</span>
      <div class={s['save-actions']}>
        <Button title={t('Save changes to story')} disabled={saving} onClick={() => void update()}>
          <Icon name="check" />
          {t('Update story')}
        </Button>
        <Button
          title={t('Create new story with these settings')}
          onClick={() => openModal((close) => <CreateStoryDialog app={app} close={close} />)}
        >
          <Icon name="added" />
          {t('Create new story')}
        </Button>
        <Button title={t('Reset changes')} onClick={() => app.post({ type: 'resetArgs' })}>
          <Icon name="reset" />
          {t('Reset')}
        </Button>
      </div>
    </div>
  );
}
