/** Measure addon (manager): a toolbar toggle and the `M` shortcut for the `measureEnabled` global. */
import { t } from '../../client/i18n';
import { storyOnly, withoutStory } from '../../client/manager/storyOnly';
import { addons, toolButton, types, useGlobals } from '../../manager';
import { INSPECT_GLOBAL } from '../devtools/shared';
import { MEASURE_GLOBAL } from './shared';

const ADDON_ID = 'storybook/measure-addon';

function MeasureTool(toggle: () => void): HTMLElement {
  const [globals, , storyGlobals] = useGlobals();
  const locked = Object.hasOwn(storyGlobals, MEASURE_GLOBAL);
  return toolButton({
    icon: 'ruler',
    label: storyOnly(`${t('Rulers and measure')} [M]`),
    onClick: toggle,
    pressed: globals[MEASURE_GLOBAL] === true && !withoutStory(),
    disabled: locked || withoutStory(),
  });
}

addons.register(ADDON_ID, (api) => {
  const toggle = (): void => {
    if (Object.hasOwn(api.getStoryGlobals(), MEASURE_GLOBAL)) return;
    const globals = api.getGlobals();
    // Inspect (devtools addon) draws on the hovered element too: one at a time
    const other = globals[INSPECT_GLOBAL] === true ? { [INSPECT_GLOBAL]: false } : {};
    api.updateGlobals({ [MEASURE_GLOBAL]: globals[MEASURE_GLOBAL] !== true, ...other });
  };
  void api.setAddonShortcut('measure', {
    label: `${t('Toggle Measure')} [M]`,
    defaultShortcut: ['M'],
    actionName: 'measure',
    showInMenu: false,
    action: toggle,
  });
  addons.add(`${ADDON_ID}/tool`, {
    type: types.TOOL,
    title: 'Measure',
    render: () => MeasureTool(toggle),
  });
});
