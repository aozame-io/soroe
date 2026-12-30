/**
 * `@soroe/soroe/addons/rtl`: what `storybook-addon-rtl` does. List it in `addons` for a toolbar
 * button that switches stories between left-to-right and right-to-left (`globals.addonRtl`).
 */
import preview from './preview';

export type { RTLDirection } from './shared';

/** Registers the addon in a CSF Next preview (`definePreview({ addons: [addonRtl()] })`). */
export default (): typeof preview => preview;
