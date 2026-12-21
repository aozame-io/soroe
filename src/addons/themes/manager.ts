/** Themes addon (manager): a toolbar picker for the `theme` global, shown once a theme decorator announced its themes. */
import { h, icon } from '../../client/manager/dom';
import { register } from '../../client/manager/registry';
import { toolSelect } from '../../client/manager/widgets';
import { isRecord, stringArray, stringOr } from '../../guards';
import { THEME_GLOBAL, THEMES_EVENT, type ThemesConfig } from './shared';

function toConfig(payload: unknown): ThemesConfig | undefined {
  if (!isRecord(payload)) return undefined;
  const themes = stringArray(payload['themes']);
  return themes === undefined
    ? undefined
    : { themes, defaultTheme: stringOr(payload['defaultTheme']) };
}

register('themes', (api) => {
  let config: ThemesConfig | undefined;
  api.on(THEMES_EVENT, (payload) => {
    const next = toConfig(payload);
    if (JSON.stringify(next) === JSON.stringify(config)) return;
    config = next;
    api.refresh();
  });
  api.onStoryChange(() => {
    config = undefined;
  });
  api.addTool({
    id: 'themes',
    order: 60,
    match: () => config !== undefined && config.themes.length > 1,
    render: (ctx) => {
      if (config === undefined) return null;
      const themes: unknown = ctx.parameters['themes'];
      const override =
        (isRecord(themes) ? stringOr(themes['themeOverride']) : undefined) ??
        (Object.hasOwn(ctx.storyGlobals, THEME_GLOBAL)
          ? stringOr(ctx.storyGlobals[THEME_GLOBAL])
          : undefined);
      const selected = override ?? stringOr(ctx.globals[THEME_GLOBAL]) ?? config.defaultTheme;
      return toolSelect({
        label: override === undefined ? 'Theme' : `Theme (fixed by the story: ${override})`,
        prefix: h('span', { class: 'wc-select-icon' }, icon('palette', 14)),
        items: config.themes.map((t) => ({ value: t, title: t })),
        value: selected,
        disabled: override !== undefined,
        onChange: (v) => {
          api.setGlobals({ [THEME_GLOBAL]: v });
        },
      });
    },
  });
});
