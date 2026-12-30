/**
 * `next/config` (Next.js 15; removed in 16): `getConfig()` returns the `publicRuntimeConfig` of
 * `next.config`, with an empty `serverRuntimeConfig`, as in Storybook.
 */
import { settings } from './settings';

type RuntimeConfig = {
  serverRuntimeConfig: Record<string, unknown>;
  publicRuntimeConfig: Record<string, unknown> | undefined;
};

const state: { config: RuntimeConfig | undefined } = { config: undefined };

export function setConfig(config: RuntimeConfig): void {
  state.config = config;
}

export default function getConfig(): RuntimeConfig {
  state.config ??= {
    serverRuntimeConfig: {},
    publicRuntimeConfig: settings.publicRuntimeConfig,
  };
  return state.config;
}
