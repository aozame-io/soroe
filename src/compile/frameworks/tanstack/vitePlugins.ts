/**
 * The bundling half of the TanStack framework, as plugins among the project's Vite plugins (after
 * the three of Storybook's `@storybook/tanstack-react`): TanStack Start's own plugins are left
 * out (src/compile/vite/project.ts), since they build the app's server.
 */
import { dirname } from 'node:path';

import { ownPath } from '../../../shared/ownPaths';
import { parseModule } from '../../plugins/ast';
import { SERVER_ONLY, serverOnlyStub } from '../serverOnlyStub';
import { MAY_HAVE_SERVER_CODE, withoutServerCode } from './serverCode';

/** A plugin in Vite's form, as the container of src/compile/vite takes them. */
type Plugin = Record<string, unknown>;

/** Where the mocks and the story's router are. */
const OWN = dirname(ownPath('#internal/compile/frameworks/tanstack/preset'));

const mock = (name: string): string =>
  ownPath(`#internal/compile/frameworks/tanstack/mocks/${name}`);

/** Modules of Start that only run on a server; in the catalog they are the mock. */
const START = new Set([
  '@tanstack/react-start',
  '@tanstack/react-start/server',
  '@tanstack/react-start-server',
  '@tanstack/start-server-core',
]);
/** Entry modules of a server or a worker, which a component can only reach by mistake. */
const SERVER_ENTRIES = ['virtual:cloudflare', 'server-entry', 'worker-entry'];
const SCRIPT = /\.[cm]?[jt]sx?$/u;

/** The module that stands for `id` in the catalog; undefined for the others. */
export function mockOf(id: string): string | undefined {
  if (id === '@tanstack/react-router' || id.startsWith('@tanstack/react-router/'))
    return mock('reactRouter');
  if (START.has(id) || SERVER_ENTRIES.some((part) => id.includes(part))) return mock('start');
  return id === '@tanstack/start-storage-context' ? mock('startStorageContext') : undefined;
}

type Transformed = { code: string; moduleType: string } | null;

export function tanstackPlugins(vite: Record<string, unknown>): Plugin[] {
  return [
    {
      name: 'soroe:tanstack:server-code',
      enforce: 'pre',
      async transform(code: string, id: string): Promise<Transformed> {
        if (!SCRIPT.test(id) || id.includes('node_modules')) return null;
        if (SERVER_ONLY.test(id))
          return { code: await serverOnlyStub(vite, code, id), moduleType: 'js' };
        if (!MAY_HAVE_SERVER_CODE.test(code)) return null;
        const parsed = await parseModule(vite, code, id);
        const made =
          parsed === undefined ? undefined : withoutServerCode(parsed.code, parsed.program);
        return parsed === undefined || made === undefined
          ? null
          : { code: made, moduleType: parsed.moduleType };
      },
    },
    {
      name: 'soroe:tanstack:modules',
      enforce: 'pre',
      // Also for the packages that import them (src/compile/vite/plugin.ts): Start's client reaches for the server's
      everywhere:
        /^@tanstack\/(?:react-router|react-start|react-start-server|start-server-core|start-storage-context)(?:\/|$)/u,
      // The mocks themselves get the real modules
      resolveId: (id: string, importer?: string): string | null =>
        importer?.startsWith(OWN) === true ? null : (mockOf(id) ?? null),
    },
  ];
}
