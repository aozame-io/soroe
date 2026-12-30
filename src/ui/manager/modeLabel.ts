import { t } from '../common/i18n';

/** For the button that switches the components, not the catalog UI, between light and dark. */
export function modeLabel(dark: boolean, locked: boolean): string {
  if (locked) return dark ? t('Dark mode, set by this story') : t('Light mode, set by this story');
  return dark ? t('Change components to light mode') : t('Change components to dark mode');
}
