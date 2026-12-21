/** `web-catalog/addons/pseudo-states`: register with `addons: ['web-catalog/addons/pseudo-states']`. */
import { defineAddon } from '../../addon';

export default defineAddon({
  id: 'pseudo-states',
  manager: './manager.ts',
  preview: './preview.ts',
});
