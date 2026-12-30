/**
 * `addonA11y()` and `addonDocs()` in the `addons` of a preview made with `definePreview`: they add
 * nothing, as Soroe has its own parts for these two (`addons` in the config turns them on).
 */
import { definePreviewAddon } from '../../story/run/addon';

export default () => definePreviewAddon({});
