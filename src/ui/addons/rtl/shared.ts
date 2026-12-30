/** RTL addon, shared part: the same global as `storybook-addon-rtl` (`globals.addonRtl`). */
export type RTLDirection = 'rtl' | 'ltr';

export const RTL_GLOBAL = 'addonRtl';

/** The direction in effect: left-to-right unless the global says `rtl`. */
export const directionOf = (globals: Record<string, unknown>): RTLDirection =>
  globals[RTL_GLOBAL] === 'rtl' ? 'rtl' : 'ltr';
