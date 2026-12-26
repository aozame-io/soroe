/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { DotIcon, ResetIcon } from '#ui/icons';
import { ToggleButton, Tool } from '#ui/jsx';

import { t } from '../../i18n';
import { Icon } from '../icon';

import s from './changes.module.css';

function buttonLabel(active: boolean, added: boolean, modified: boolean): string {
  if (added && modified)
    return t(active ? 'Showing new and modified stories' : 'Show new and modified stories');
  if (added) return t(active ? 'Showing new stories' : 'Show new stories');
  return t(active ? 'Showing modified stories' : 'Show modified stories');
}

type ChangesButtonProps = {
  /** Only the new and modified stories are shown. */
  active: boolean;
  /** Whether there are new stories, and modified ones. */
  added: boolean;
  modified: boolean;
  onShow: () => void;
  onClear: () => void;
};

/** "Show new and modified stories" under the search box (./changes.ts). */
export function ChangesButton({ active, added, modified, onShow, onClear }: ChangesButtonProps) {
  const label = buttonLabel(active, added, modified);
  return (
    <>
      <ToggleButton
        quiet
        className={s['changes-toggle']}
        pressed={active}
        aria-label={t('{label} since last commit', { label })}
        onChange={(on) => (on ? onShow() : onClear())}
      >
        <Icon name={DotIcon} />
        {label}
      </ToggleButton>
      {active ? (
        <Tool title={t('Clear')} aria-label={t('Clear')} onClick={onClear}>
          <Icon name={ResetIcon} />
        </Tool>
      ) : null}
    </>
  );
}
