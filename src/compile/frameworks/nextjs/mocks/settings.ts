/**
 * What the mocks need from `next.config`. These are Next.js's defaults; the bundler plugin
 * (../plugin.ts) answers imports of this file with the project's own values.
 */
export type Settings = {
  basePath: string;
  trailingSlash: boolean;
  skipTrailingSlashRedirect: boolean;
  publicRuntimeConfig: Record<string, unknown> | undefined;
};

export const settings: Settings = {
  basePath: '',
  trailingSlash: false,
  skipTrailingSlashRedirect: false,
  publicRuntimeConfig: undefined,
};
