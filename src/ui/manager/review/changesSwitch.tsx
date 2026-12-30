/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { CompareIcon } from '#ui/icons';
import { SegmentedControl, ToolButton } from '#ui/jsx';

import { t } from '../../common/i18n';

type ChangesSwitchProps = {
  /** Only the changed stories are listed. */
  only: boolean;
  onChange: (only: boolean) => void;
};

/** Which stories the sidebar lists (./changes.ts). Both choices stay in sight, and one is marked. */
export function ChangesSwitch({ only, onChange }: ChangesSwitchProps) {
  return (
    <SegmentedControl
      // Drawn apart from the other controls, whose radio buttons would otherwise share a name with these
      name="soroe-listed-stories"
      label={t('Stories in the sidebar')}
      items={[
        { id: 'all', title: t('All') },
        { id: 'changed', title: t('Changed only') },
      ]}
      value={only ? 'changed' : 'all'}
      onChange={(id) => onChange(id === 'changed')}
    />
  );
}

type ModeButtonProps = { comparing: boolean; onChange: (comparing: boolean) => void };

/** Between looking at the catalog as usual and comparing it with the one from before (./review.ts). */
export function ModeButton({ comparing, onChange }: ModeButtonProps) {
  return (
    <ToolButton
      icon={<CompareIcon />}
      label={t('Compare mode')}
      pressed={comparing}
      onClick={() => onChange(!comparing)}
    />
  );
}
