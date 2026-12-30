/**
 * React Router's framework mode in the catalog. Its Vite plugin (`reactRouter()`) builds the whole
 * app, server included, so it is left out (src/compile/vite/project.ts) and this one does the part of it that
 * a component needs: route modules without their server code, and server-only modules as stubs.
 * The router around a story comes from the React Router addon (`withRouter`).
 */
import { parseModule } from '../../plugins/ast';
import { SERVER_ONLY, serverOnlyStub } from '../serverOnlyStub';
import { clientRouteModule } from './routeModule';
import { routeFiles } from './routes';

/** A plugin in Vite's form, as the container of src/compile/vite takes them. */
type Plugin = Record<string, unknown>;

const SCRIPT = /\.[cm]?[jt]sx?$/u;

export function reactRouterPlugin(root: string, vite: Record<string, unknown>): Plugin {
  const isRoute = routeFiles(root);
  return {
    name: 'soroe:react-router',
    enforce: 'pre',
    async transform(
      code: string,
      id: string,
    ): Promise<{ code: string; moduleType: string } | null> {
      if (!SCRIPT.test(id) || id.includes('node_modules')) return null;
      if (SERVER_ONLY.test(id))
        return { code: await serverOnlyStub(vite, code, id), moduleType: 'js' };
      if (!(await isRoute(id))) return null;
      const parsed = await parseModule(vite, code, id);
      if (parsed === undefined) return null;
      const made = clientRouteModule(parsed.code, parsed.program);
      if (made === undefined && parsed.code === code) return null;
      return { code: made ?? parsed.code, moduleType: parsed.moduleType };
    },
  };
}
