/** Themes addon (manager): a toolbar picker for the `theme` global, shown once a theme decorator announced its themes. */
import { t } from '../../client/i18n';
import { choiceToRestore, keepChoice, updateChoice } from '../../client/manager/componentChoices';
import { modeLabel } from '../../client/manager/modeLabel';
import { addThemeSetting } from '../../client/manager/registry';
import { STORY_CHANGED } from '../../coreEvents';
import { isRecord, stringArray, stringOr } from '../../guards';
import {
  addons,
  icon,
  toolButton,
  toolSelect,
  types,
  useAddonState,
  useGlobals,
  useParameter,
} from '../../manager';
import { lightAndDark, THEME_GLOBAL, THEMES_EVENT, type ThemesConfig } from './shared';

const ADDON_ID = 'storybook/themes';

function toConfig(payload: unknown): ThemesConfig | undefined {
  if (!isRecord(payload)) return undefined;
  const themes = stringArray(payload['themes']);
  return themes === undefined
    ? undefined
    : { themes, defaultTheme: stringOr(payload['defaultTheme']) };
}

function ThemesTool(): HTMLElement | null {
  const [config] = useAddonState<ThemesConfig | undefined>(ADDON_ID);
  const [globals, updateGlobals, storyGlobals] = useGlobals();
  const themesParam = useParameter<unknown>('themes');
  if (config === undefined || config.themes.length <= 1) return null;
  const override =
    (isRecord(themesParam) ? stringOr(themesParam['themeOverride']) : undefined) ??
    (Object.hasOwn(storyGlobals, THEME_GLOBAL) ? stringOr(storyGlobals[THEME_GLOBAL]) : undefined);
  const selected = override ?? stringOr(globals[THEME_GLOBAL]) ?? config.defaultTheme;
  const choose = (v: string): void => {
    updateChoice(THEME_GLOBAL, v);
    updateGlobals({ [THEME_GLOBAL]: v });
  };
  const items = config.themes.map((name) => ({ value: name, title: name }));
  const modes = lightAndDark(items);
  if (modes !== undefined) {
    const dark = selected === modes.dark.value;
    return toolButton({
      icon: dark ? 'sun' : 'moon',
      label: modeLabel(dark, override !== undefined),
      onClick: () => choose((dark ? modes.light : modes.dark).value),
      disabled: override !== undefined,
    });
  }
  return toolSelect({
    label:
      override === undefined
        ? t('Theme')
        : t('Theme (fixed by the story: {name})', { name: override }),
    prefix: icon('palette', 'l'),
    iconOnly: true,
    items,
    value: selected,
    disabled: override !== undefined,
    onChange: choose,
  });
}

/** The themes announced last: the settings page still offers them while another story is loading. */
let known: ThemesConfig | undefined;

addons.register(ADDON_ID, (api) => {
  addThemeSetting(ADDON_ID, () => {
    // A `theme` menu in `globalTypes` is offered by itself
    if (known === undefined || THEME_GLOBAL in api.getGlobalTypes()) return undefined;
    const { themes, defaultTheme = themes[0] } = known;
    const current = stringOr(api.getUserGlobals()[THEME_GLOBAL]);
    return {
      label: t('Theme of the components'),
      description: t('The catalog UI is not affected. Stories that set their own theme keep it.'),
      options: themes.map((name) => ({ value: name, title: name })),
      value: current !== undefined && themes.includes(current) ? current : defaultTheme,
      choose: (name) => {
        keepChoice(THEME_GLOBAL, name === defaultTheme ? undefined : name);
        api.updateGlobals({ [THEME_GLOBAL]: name });
      },
    };
  });
  // The decorator announces its themes after each render; forget them when the story changes.
  api.on(THEMES_EVENT, (payload: never) => {
    const next = toConfig(payload);
    known = next ?? known;
    const kept = choiceToRestore(THEME_GLOBAL, next?.themes ?? []);
    if (THEME_GLOBAL in kept) api.updateGlobals(kept);
    if (JSON.stringify(next) !== JSON.stringify(api.getAddonState(ADDON_ID)))
      void api.setAddonState(ADDON_ID, next);
  });
  api.on(STORY_CHANGED, () => {
    void api.setAddonState(ADDON_ID, undefined);
  });
  addons.add(`${ADDON_ID}/tool`, {
    type: types.TOOL,
    title: 'Themes',
    render: () => ThemesTool(),
  });
});
