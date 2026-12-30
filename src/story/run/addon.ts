/**
 * Helper for the preview half of an addon, like Storybook's `definePreviewAddon`. A preview entry
 * can also just use named exports (`export const decorators = [...]`), as in Storybook.
 * Browser-safe: no Node APIs.
 */
import type { PreviewAddon } from '../../previewApi';

/** Identity helper for typing the preview half of an addon (`export default definePreviewAddon({...})`). */
export function definePreviewAddon(addon: PreviewAddon): PreviewAddon {
  return addon;
}
