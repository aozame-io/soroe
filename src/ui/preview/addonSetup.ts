/** Runs the `setup` of the addons' preview halves. */
import { previewApi, type PreviewAddon } from '../../previewApi';

function setupOf(addon: unknown): PreviewAddon['setup'] {
  if (typeof addon !== 'object' || addon === null) return undefined;
  const setup: unknown = Reflect.get(addon, 'setup');
  return typeof setup === 'function'
    ? (api) => {
        Reflect.apply(setup, addon, [api]);
      }
    : undefined;
}

export function setUpAddons(addons: readonly unknown[]): void {
  addons.forEach((addon) => {
    try {
      setupOf(addon)?.(previewApi);
    } catch (error) {
      console.error('[soroe] addon setup failed', error);
    }
  });
}
