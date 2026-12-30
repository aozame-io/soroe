/**
 * {@link mdxImportPlugin} for the dev server, listed in the bunfig `soroe dev` generates
 * (devBunfig.ts). The project's config is loaded here: the compiler comes from its MDX addon.
 */
import { CONFIG_ENV, decodeStories, STORIES_ENV } from '../../compile/bundler/devBunfig';
import { mdxImportPlugin } from '../../compile/indexer/mdxImportPlugin';
import { loadConfig } from '../config/config';

let config: ReturnType<typeof loadConfig> | undefined;

export default mdxImportPlugin(() => {
  const configDir = process.env[CONFIG_ENV];
  config ??= loadConfig(
    decodeStories(process.env[STORIES_ENV]).root,
    configDir === undefined || configDir === '' ? {} : { configDir },
  );
  return config;
});
