export type Mode = 'development' | 'production';

/** What the page's code reads as constants, from the mode it is built in. */
export function modeDefines(renderer: string, mode: Mode): Record<string, string> {
  return {
    'process.env.NODE_ENV': JSON.stringify(mode),
    // Angular's CLI and Storybook do the same: without it, a published catalog runs the checks of
    // development, which stop stories that a build for production shows
    ...(renderer === 'angular' && mode === 'production' ? { ngDevMode: 'false' } : {}),
  };
}
