/**
 * Modules that only a server may load (`db.server.ts`, files in a `.server` folder): in the catalog
 * each export is a spy that throws when called, so that a component which merely imports one still
 * renders, as in Storybook's TanStack framework. A story gives the spy an answer with
 * `mocked(fn).mockResolvedValue(...)`, or mocks the module.
 */
import { ownPath } from '../../shared/ownPaths';
import { exportsOf, parseModule } from '../plugins/ast';

/** As React Router and TanStack Start name them: `x.server.ts`, and anything in a `.server` folder. */
export const SERVER_ONLY = /\.server\.[cm]?[jt]sx?$|[\\/]\.server[\\/]/u;

export async function serverOnlyStub(
  vite: Record<string, unknown>,
  code: string,
  id: string,
): Promise<string> {
  const parsed = await parseModule(vite, code, id);
  const { named, hasDefault } =
    parsed === undefined ? { named: [], hasDefault: false } : exportsOf(parsed.program);
  return [
    `import { fn as __soroe_fn } from ${JSON.stringify(ownPath('#internal/story/testing/spy'))};`,
    'function __soroe_serverOnly(name) {',
    '  return __soroe_fn(() => {',
    `    throw new Error('[soroe] Tried to call the server-only export "' + name + '" of ' + ${JSON.stringify(JSON.stringify(id))} + ' in the browser.');`,
    '  }).mockName(name);',
    '}',
    ...named.map((name) => `export const ${name} = __soroe_serverOnly(${JSON.stringify(name)});`),
    ...(hasDefault ? ["export default __soroe_serverOnly('default');"] : []),
    '',
  ].join('\n');
}
