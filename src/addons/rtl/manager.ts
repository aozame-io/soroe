/** RTL addon (manager): the toolbar button that switches `globals.addonRtl`. */
import { t } from '../../client/i18n';
import { addons, toolButton, types, useGlobals } from '../../manager';
import { directionOf, RTL_GLOBAL } from './shared';

const ADDON_ID = 'storybook/rtl';

/** A long arrow in the current direction above a short one in the other. */
const ICONS = {
  ltr: '<path d="M2 5.5h12M10.5 2 14 5.5 10.5 9M10 12.5H5M6.5 11 5 12.5 6.5 14"/>',
  rtl: '<path d="M14 5.5H2M5.5 2 2 5.5 5.5 9M6 12.5h5M9.5 11l1.5 1.5L9.5 14"/>',
} as const;

function RtlTool(): HTMLElement {
  const [globals, updateGlobals, storyGlobals] = useGlobals();
  const direction = directionOf(globals);
  const rtl = direction === 'rtl';
  return toolButton(
    { svg: ICONS[direction] },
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
