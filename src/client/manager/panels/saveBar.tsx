/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { useLayoutEffect, useRef, useState } from '#preact';
import { CheckIcon, PlusIcon, ResetIcon } from '#ui/icons';
import { Button } from '#ui/jsx';

import { t } from '../../i18n';
import type { App } from '../app';
import { Icon } from '../icon';
import { openModal } from '../modal';
import { CreateStoryDialog } from '../sidebar/createStoryDialog';
import { focusPanelTab, updateStory } from './saveStory';

import s from './saveStory.module.css';

/** Under the controls once an arg changed: save the args in the story, or in a new one. */
export function SaveBar({ app }: { app: App }) {
  const [saving, setSaving] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = bar.current;
    // Every button here makes the bar go away: the focus must not go with it
    return () => {
      if (el?.contains(document.activeElement) === true) focusPanelTab();
    };
  }, []);
  const update = async (): Promise<void> => {
    setSaving(true);
    await updateStory(app);
    setSaving(false);
  };
  return (
    <div ref={bar} class={s['save-bar']} role="group" aria-label={t('Save changes')}>
      <span>{t('You modified this story. Do you want to save your changes?')}</span>
      <div class={s['save-actions']}>
        <Button title={t('Save changes to story')} busy={saving} onClick={() => void update()}>
          <Icon name={CheckIcon} />
          {t('Update story')}
        </Button>
        <Button
          title={t('Create new story with these settings')}
          onClick={() => openModal((close) => <CreateStoryDialog app={app} close={close} />)}
        >
          <Icon name={PlusIcon} />
          {t('Create new story')}
        </Button>
        <Button title={t('Reset changes')} onClick={() => app.post({ type: 'resetArgs' })}>
          <Icon name={ResetIcon} />
          {t('Reset')}
        </Button>
      </div>
    </div>
  );
}
