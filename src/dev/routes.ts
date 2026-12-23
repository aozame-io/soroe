/**
 * The dev server's routes that act on the user's machine or read the project, and the check every
 * route goes through first (src/request/hosts.ts).
 */
import type { HTMLBundle, Server } from 'bun';

import type { ResolvedConfig } from '../config/config';
import { PACKAGE_DOCGEN_ENDPOINT, packageDocgenHandler } from '../docgen/packageEndpoint';
import { RENDER_ENDPOINT } from '../frameworks/astro/key';
import { astroHandler } from '../frameworks/astro/server';
import { log } from '../log';
import { hostRefusal, isLoopback, type HostRules } from '../request/hosts';
import { SAVE_STORY_ENDPOINT, saveStoryHandler } from '../saveStory/endpoint';
import type { StoryIndex } from '../types';
import { OPEN_IN_EDITOR_ENDPOINT, openInEditorHandler } from './openInEditor';
import type { SocketData } from './serverParts';

type Handler = (req: Request, server: Server<SocketData>) => Response | Promise<Response>;
type Routes = Record<string, Handler | HTMLBundle>;

export const SOCKET_PATH = '/__soroe/ws';

/**
 * The routes with the check in front of each. A page Bun bundles (an `HTMLBundle`) takes no check:
 * it is only served under a path nobody can guess (src/dev/devPages.ts).
 */
export function guardRoutes(hosts: () => HostRules, routes: Routes): Routes {
  return Object.fromEntries(
    Object.entries(routes).map(([path, route]) => [
      path,
      typeof route === 'function'
        ? (req: Request, server: Server<SocketData>) =>
            hostRefusal(req, hosts()) ?? route(req, server)
        : route,
    ]),
  );
}

/** Why a request that no route took is refused, if so. */
export function fallbackRefusal(
  req: Request,
  pathname: string,
  config: ResolvedConfig,
  rules: HostRules,
): Response | undefined {
  // The MCP endpoint has its own, wider rule for who may post (src/request/mcpHttp.ts)
  if (pathname === config.mcpEndpoint) return hostRefusal(req, rules, 'never');
  return hostRefusal(req, rules, pathname === SOCKET_PATH ? 'always' : 'writes');
}

export function actionRoutes(o: {
  config: () => ResolvedConfig;
  hosts: () => HostRules;
  /** The index once a rebuild in progress is done. */
  current: () => Promise<{ root: string; index: StoryIndex }>;
}): Record<string, Handler> {
  const root = (): string => o.config().root;
  return {
    // Astro projects: the preview asks the server for the HTML of `.astro` components
    [RENDER_ENDPOINT]: astroHandler(o.config, o.hosts),
    // "Open in editor" of the manager (Storybook's tool / Alt+Shift+E)
    [OPEN_IN_EDITOR_ENDPOINT]: openInEditorHandler(root, undefined, undefined, o.hosts),
    // "Update story" / "Create new story" of the Controls panel
    [SAVE_STORY_ENDPOINT]: saveStoryHandler(o.current, o.hosts),
    // Docgen of package components, read when a story needs it (src/docgen/packageEndpoint.ts)
    [PACKAGE_DOCGEN_ENDPOINT]: packageDocgenHandler(root),
  };
}

/** Says what listening on a network means: the checks above do not keep other machines out. */
export function warnIfOpen(hostname: string): void {
  if (isLoopback(URL.parse(`http://${hostname}`)?.hostname ?? hostname)) return;
  log.warn(
    `--host ${hostname}: anyone who can reach this address can read the sources, run tests and write story files. Use it on a trusted network only.`,
  );
}
