/** RTL addon (manager): the toolbar button that switches `globals.addonRtl`. */
import { textLtr, textRtl } from '#icons/drawings';
import { drawing } from '#ui';

import { t } from '../../client/i18n';
import { addons, toolButton, types, useGlobals } from '../../manager';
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
  return toolButton(
    ICONS[direction],
    rtl ? t('Switch direction to left-to-right') : t('Switch direction to right-to-left'),
    () => {
      updateGlobals({ [RTL_GLOBAL]: rtl ? 'ltr' : 'rtl' });
    },
    rtl,
    // As in the original: a story that sets the global fixes the direction
    storyGlobals[RTL_GLOBAL] !== undefined,
  );
}

addons.register(ADDON_ID, () => {
  addons.add(`${ADDON_ID}/rtl-tool`, {
    type: types.TOOL,
    title: 'RTL',
    render: () => RtlTool(),
  });
});
