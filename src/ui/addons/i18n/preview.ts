/**
 * i18n addon (preview): keeps `<html lang dir>` in step with `globals.locale` before each render. On a
 * docs page, where stories of several locales are shown together, it is the story's own element.
 */
import { isRecord, stringOr } from '../../../shared/guards';
import { definePreviewAddon } from '../../../story/run/addon';
import { useEffect, useGlobals } from '../../../story/run/previewHooks';
import { directionOf, LOCALE_GLOBAL } from './shared';

/** Mirrors `globals.locale` onto `lang` and `dir` so CSS logical properties and `:dir()` follow it. */
function applyLocale(
  root: HTMLElement,
  globals: Record<string, unknown>,
  parameters: Record<string, unknown>,
): void {
  const i18n = isRecord(parameters['i18n']) ? parameters['i18n'] : {};
  const locale = stringOr(globals[LOCALE_GLOBAL]) ?? stringOr(i18n['defaultLocale']);
  if (locale === undefined || locale === '') {
    root.removeAttribute('dir');
    return;
  }
  const dir = i18n['dir'] === 'rtl' || i18n['dir'] === 'ltr' ? i18n['dir'] : directionOf(locale);
  root.lang = locale;
  root.dir = dir;
}

export default definePreviewAddon({
  decorators: [
    (Story, context) => {
      // `parameters.locale` switches the catalog to that locale when the story is shown, as with
      // `storybook-i18n`.
      const [, updateGlobals] = useGlobals();
      const wanted = stringOr(context.parameters['locale']);
      // Once per story, as in storybook-i18n: the user may pick another locale afterwards.
      useEffect(
        () => {
          if (wanted !== undefined && wanted !== '') updateGlobals({ [LOCALE_GLOBAL]: wanted });
        },
        // oxlint-disable-next-line react-hooks/exhaustive-deps
        [],
      );
      const root = context.viewMode === 'docs' ? context.canvasElement : document.documentElement;
      applyLocale(root, context.globals, context.parameters);
      const story: unknown = Story();
      return story;
    },
  ],
});
