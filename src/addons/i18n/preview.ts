/** i18n addon (preview): keeps `<html lang dir>` in step with `globals.locale` before each render. */
import { definePreviewAddon } from '../../addon';
import { isRecord, stringOr } from '../../guards';
import { useEffect, useGlobals } from '../../previewHooks';
import { directionOf, LOCALE_GLOBAL } from './shared';

/** Mirrors `globals.locale` onto `<html lang dir>` so CSS logical properties and `:dir()` follow it. */
function applyLocale(globals: Record<string, unknown>, parameters: Record<string, unknown>): void {
  const i18n = isRecord(parameters['i18n']) ? parameters['i18n'] : {};
  const locale = stringOr(globals[LOCALE_GLOBAL]) ?? stringOr(i18n['defaultLocale']);
  const root = document.documentElement;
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
      applyLocale(context.globals, context.parameters);
      const story: unknown = Story();
      return story;
    },
  ],
});
