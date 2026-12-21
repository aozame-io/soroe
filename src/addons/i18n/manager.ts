/** i18n addon (manager): the "Locale" toolbar menu for `globals.locale`. */
import { h, icon } from '../../client/manager/dom';
import { register, type ManagerContext } from '../../client/manager/registry';
import { toolSelect } from '../../client/manager/widgets';
import { stringOr } from '../../guards';
import { i18nConfigOf, LOCALE_GLOBAL } from './shared';

/** Locales come from the merged story parameters (`parameters.i18n`) or the `locales` global. */
const configOf = (ctx: ManagerContext) =>
  i18nConfigOf({ parameters: ctx.parameters, initialGlobals: ctx.globals });

register('i18n', (api) => {
  api.addTool({
    id: 'i18n',
    order: 65,
    // A project that defines its own `locale` global keeps its own menu.
    match: (ctx) => !(LOCALE_GLOBAL in ctx.globalTypes) && configOf(ctx) !== undefined,
    render: (ctx) => {
      const config = configOf(ctx);
      if (config === undefined) return null;
      return toolSelect({
        label: 'Locale',
        prefix: h('span', { class: 'wc-select-icon' }, icon('globe', 14)),
        items: Object.entries(config.locales).map(([value, title]) => ({ value, title })),
        value: stringOr(ctx.globals[LOCALE_GLOBAL]) ?? config.defaultLocale,
        onChange: (value) => {
          api.setGlobals({ [LOCALE_GLOBAL]: value });
        },
      });
    },
  });
});
