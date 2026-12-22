/** Measure addon (manager): a toolbar toggle and the `M` shortcut for the `measureEnabled` global. */
import { t } from '../../client/i18n';
import { onDocsPage, storyOnly } from '../../client/manager/storyOnly';
import { addons, toolButton, types, useGlobals } from '../../manager';
import { MEASURE_GLOBAL } from './shared';

const ADDON_ID = 'storybook/measure-addon';

function MeasureTool(toggle: () => void): HTMLElement {
  const [globals, , storyGlobals] = useGlobals();
  const locked = Object.hasOwn(storyGlobals, MEASURE_GLOBAL);
  return toolButton(
    'ruler',
    storyOnly(`${t('Rulers and measure')} [M]`),
    toggle,
    globals[MEASURE_GLOBAL] === true && !onDocsPage(),
    locked || onDocsPage(),
  );
}

addons.register(ADDON_ID, (api) => {
  const toggle = (): void => {
    if (Object.hasOwn(api.getStoryGlobals(), MEASURE_GLOBAL)) return;
    api.updateGlobals({ [MEASURE_GLOBAL]: api.getGlobals()[MEASURE_GLOBAL] !== true });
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
