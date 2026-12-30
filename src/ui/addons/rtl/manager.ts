/** RTL addon (manager): the toolbar button that switches `globals.addonRtl`. */
import { drawing } from '#ui';
import { textLtr, textRtl } from '#ui/drawings';

import { addons, toolButton, types, useGlobals } from '../../../manager';
import { t } from '../../common/i18n';
import { directionOf, RTL_GLOBAL } from './shared';

const ADDON_ID = 'storybook/rtl';

/** A long arrow in the current direction above a short one in the other. */
const ICONS = {
  ltr: drawing(textLtr),
  rtl: drawing(textRtl),
} as const;

function RtlTool(): HTMLElement {
  const [globals, updateGlobals, storyGlobals] = useGlobals();
  const direction = directionOf(globals);
  const rtl = direction === 'rtl';
  return toolButton({
    icon: ICONS[direction],
    label: rtl ? t('Switch direction to left-to-right') : t('Switch direction to right-to-left'),
    onClick: () => {
      updateGlobals({ [RTL_GLOBAL]: rtl ? 'ltr' : 'rtl' });
    },
    pressed: rtl,
    // As in the original: a story that sets the global fixes the direction
    disabled: storyGlobals[RTL_GLOBAL] !== undefined,
  });
}

addons.register(ADDON_ID, () => {
  addons.add(`${ADDON_ID}/rtl-tool`, {
    type: types.TOOL,
    title: 'RTL',
    render: () => RtlTool(),
  });
});
