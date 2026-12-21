/** i18n addon (preview): keeps `<html lang dir>` in step with `globals.locale` before each render. */
import { definePreviewAddon } from '../../addon';
import { isRecord, stringOr } from '../../guards';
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
      applyLocale(context.globals, context.parameters);
      const story: unknown = Story();
      return story;
    },
  ],
});
