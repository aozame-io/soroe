/** i18n addon (manager): the "Locale" toolbar menu for `globals.locale`. */
import { t } from '../../client/i18n';
import { updateChoice } from '../../client/manager/componentChoices';
import { state } from '../../client/manager/state';
import { stringOr } from '../../guards';
import {
  addons,
  icon,
  toolSelect,
  types,
  useGlobals,
  useGlobalTypes,
  useStorybookApi,
} from '../../manager';
import { i18nConfigOf, LOCALE_CHANGED, LOCALE_GLOBAL } from './shared';

const ADDON_ID = 'soroe/i18n';

function LocaleTool(): HTMLElement | null {
  const [globals, updateGlobals, storyGlobals] = useGlobals();
  const globalTypes = useGlobalTypes();
  const api = useStorybookApi();
  // A project that defines its own `locale` global keeps its own menu.
  if (LOCALE_GLOBAL in globalTypes) return null;
  // Locales come from the merged story parameters (`parameters.i18n`) or the `locales` global.
  const parameters = { i18n: api.getCurrentParameter('i18n') };
  // On a docs page there is no story to have the global: that of the project.
  const config =
    i18nConfigOf({ parameters, initialGlobals: globals }) ??
    i18nConfigOf({ initialGlobals: { locales: state.locales } });
  if (config === undefined) return null;
  const locked = Object.hasOwn(storyGlobals, LOCALE_GLOBAL);
  return toolSelect({
    label: t(locked ? 'Locale (fixed by the story)' : 'Locale'),
    prefix: icon('language', 'l'),
    iconOnly: true,
    items: Object.entries(config.locales).map(([value, title]) => ({ value, title })),
    value: stringOr(globals[LOCALE_GLOBAL]) ?? config.defaultLocale,
    disabled: locked,
    onChange: (value) => {
      updateChoice(LOCALE_GLOBAL, value);
      updateGlobals({ [LOCALE_GLOBAL]: value });
      // storybook-i18n tells the canvas too.
      api.emit(LOCALE_CHANGED, value);
    },
  });
}

addons.register(ADDON_ID, () => {
  addons.add(`${ADDON_ID}/tool`, {
    type: types.TOOL,
    title: 'Locale',
    render: () => LocaleTool(),
  });
});
