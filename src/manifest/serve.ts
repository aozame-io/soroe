/**
 * The dev server's `/manifests/*` and the `/services/*` files they point to: made when first asked
 * for, and again after any file changed (a component's props, a story's args).
 */
import type { ResolvedConfig } from '../config';
import type { StoryIndex } from '../types';
import { buildManifests, type ManifestFiles } from './files';

export type ManifestRoutes = {
  /** The response for `pathname`, or undefined when it is not a manifest file. */
  respond: (pathname: string) => Promise<Response | undefined>;
  /** Files changed: the next request makes the manifests again. */
  invalidate: () => void;
};

export function manifestRoutes(
  current: () => {
    config: ResolvedConfig;
    index: StoryIndex;
    ready?: Promise<unknown> | undefined;
  },
): ManifestRoutes {
  let files: Promise<ManifestFiles> | undefined;
  return {
    async respond(pathname) {
      if (!pathname.startsWith('/manifests/') && !pathname.startsWith('/services/'))
        return undefined;
      const { config, ready } = current();
      if (config.features.componentsManifest === false) return undefined;
      // a rebuild of the index in progress: wait for it
      await ready;
      files ??= buildManifests(config, current().index);
      const all = await files;
      const text = all.get(pathname.slice(1));
      if (text === undefined) return undefined;
      return new Response(text, {
        headers: {
          'content-type': pathname.endsWith('.html')
            ? 'text/html; charset=utf-8'
            : 'application/json; charset=utf-8',
          'cache-control': 'no-store',
          // read by agents and by catalogs that compose this one
          'access-control-allow-origin': '*',
        },
      });
    },
    invalidate() {
      files = undefined;
    },
  };
}
