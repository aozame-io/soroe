/** `web-catalog/addons/i18n`: register with `addons: ['web-catalog/addons/i18n']`. */
import { defineAddon } from '../../addon';

export type { I18nParameters } from './shared';

export default defineAddon({ id: 'i18n', manager: './manager.ts', preview: './preview.ts' });
