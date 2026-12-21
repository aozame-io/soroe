/**
 * `sb.mock(import('./lib/session'))` in the preview file, as in Storybook. The call does nothing at
 * runtime: web-catalog reads these calls from the preview file's source while bundling
 * (see `mocking/modules.ts`), so the path must be a string literal.
 */
export const sb = {
  mock(_module: unknown, _options?: { spy?: boolean }): void {
    // read statically at build time
  },
};
