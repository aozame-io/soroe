/**
 * The dev server's routes that act on the user's machine or read the project, and the check every
 * route goes through first (src/shared/request/hosts.ts).
 */
import type { HTMLBundle, Server } from 'bun';

import {
  PACKAGE_DOCGEN_ENDPOINT,
  packageDocgenHandler,
} from '../../compile/docgen/packageEndpoint';
import { RENDER_ENDPOINT } from '../../compile/frameworks/astro/key';
import { astroHandler } from '../../compile/frameworks/astro/server';
import { log } from '../../shared/log';
import { hostRefusal, isLoopback, type HostRules } from '../../shared/request/hosts';
import type { ResolvedConfig } from '../config/resolvedConfig';
import { OPEN_IN_EDITOR_ENDPOINT, openInEditorHandler } from './openInEditor';
import type { SocketData } from './serverParts';

type Handler = (req: Request, server: Server<SocketData>) => Response | Promise<Response>;
type Routes = Record<string, Handler | HTMLBundle>;

export const SOCKET_PATH = '/__soroe/ws';

/**
 * The routes with the check in front of each. A page Bun bundles (an `HTMLBundle`) takes no check:
 * it is only served under a path nobody can guess (src/server/dev/devPages.ts).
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
  // The MCP endpoint has its own, wider rule for who may post (src/server/request/mcpHttp.ts)
  if (pathname === config.mcpEndpoint) return hostRefusal(req, rules, 'never');
  return hostRefusal(req, rules, pathname === SOCKET_PATH ? 'always' : 'writes');
}

export function actionRoutes(o: {
  config: () => ResolvedConfig;
  hosts: () => HostRules;
}): Record<string, Handler> {
  const root = (): string => o.config().root;
  return {
    // Astro projects: the preview asks the server for the HTML of `.astro` components
    [RENDER_ENDPOINT]: astroHandler(o.config, o.hosts),
    // "Open in editor" of the manager (Storybook's tool / Alt+Shift+E)
    [OPEN_IN_EDITOR_ENDPOINT]: openInEditorHandler(root, undefined, undefined, o.hosts),
    // Docgen of package components, read when a story needs it (src/compile/docgen/packageEndpoint.ts)
    [PACKAGE_DOCGEN_ENDPOINT]: packageDocgenHandler(root),
  };
}

/** Says what listening on a network means: the checks above do not keep other machines out. */
export function warnIfOpen(hostname: string): void {
  if (isLoopback(URL.parse(`http://${hostname}`)?.hostname ?? hostname)) return;
  log.warn(
    `--host ${hostname}: anyone who can reach this address can read the sources and run tests. Use it on a trusted network only.`,
  );
}
