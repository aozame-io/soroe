/** `web-catalog/addons/design`: register with `addons: ['web-catalog/addons/design']`. */
import { defineAddon } from '../../addon';

export type { DesignSpec } from './spec';

export default defineAddon({ id: 'design', manager: './manager.ts' });
