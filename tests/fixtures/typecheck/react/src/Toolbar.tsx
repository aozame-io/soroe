import { CheckIcon } from '@soroe/icons/react';
import { Button } from '@soroe/ui/react';

/** The design system and the icons: built packages, which had declarations before. */
export function Toolbar({ onSave }: { onSave: () => void }) {
  return (
    <Button tone="primary" onClick={onSave}>
      <CheckIcon />
      Save
    </Button>
  );
}
