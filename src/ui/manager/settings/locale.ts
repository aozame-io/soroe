/** Which language the manager uses: the user's choice, the project's `setConfig({ locale })`, the browser's. */
import { type Locale, pickLocale } from '../../common/i18n';
import { getConfig } from '../registry';
import { store } from '../store';

/** The language when the user has not chosen one (the "Automatic" entry of the settings). */
export const automaticLocale = (): Locale =>
  pickLocale(undefined, getConfig().locale, navigator.languages);

export const uiLocale = (): Locale =>
  pickLocale(store.get('locale'), getConfig().locale, navigator.languages);
