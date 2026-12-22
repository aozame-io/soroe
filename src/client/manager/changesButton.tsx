/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { cx } from '#ui';
import { Icon, Tool } from '#ui/jsx';

import { t } from '../i18n';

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
      <button
        type="button"
        class={cx(s['changes-toggle'], active && s['is-active'])}
        aria-pressed={active ? 'true' : 'false'}
        aria-label={t('{label} since last commit', { label })}
        onClick={active ? onClear : onShow}
      >
        <Icon name="modified" />
        {label}
      </button>
      {active ? (
        <Tool title={t('Clear')} aria-label={t('Clear')} onClick={onClear}>
          <Icon name="reset" />
        </Tool>
      ) : null}
    </>
  );
}
