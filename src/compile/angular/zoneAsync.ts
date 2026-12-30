/**
 * `async` functions for an application that runs with zone.js. The browser's own `await` leaves
 * Angular's zone, so what a component sets after it is never shown. Angular's CLI writes them as
 * generators for that reason, which zone.js follows; so does this, with the project's own
 * TypeScript, which every Angular project has.
 */
import { isRecord } from '../../shared/guards';
import { packageDir } from '../bundler/singleCopy';

const ASYNC = /\basync\b/u;

/** The settings of the project's TypeScript that rewrite `async` and leave the modules as they are. */
const compilerOptions = {
  target: 3, // ES2016: the last one without `async`, and the one Angular's projects are made with
  module: 99, // ESNext
  verbatimModuleSyntax: true, // no import goes: the types are gone already
};

/** Rewrites the `async` functions of a script without types. */
export type LowerAsync = (code: string) => string;

/** Without zone.js: `async` functions are the browser's own. */
export const asIs: LowerAsync = (code) => code;

/** Whether `code` has something to rewrite. */
export const hasAsync = (code: string): boolean => ASYNC.test(code);

/** With the TypeScript installed at `root`. Without one, scripts stay as they are. */
export async function lowerAsync(root: string): Promise<LowerAsync> {
  const dir = packageDir('typescript', root);
  if (dir === undefined) return asIs;
  const loaded: unknown = await import(await Bun.resolve('typescript', dir));
  const mod = isRecord(loaded) && isRecord(loaded['default']) ? loaded['default'] : loaded;
  // TypeScript 7 has no such function
  const transpile = isRecord(mod) ? mod['transpileModule'] : undefined;
  if (typeof transpile !== 'function') return asIs;
  return (code) => {
    if (!hasAsync(code)) return code;
    const result: unknown = Reflect.apply(transpile, undefined, [code, { compilerOptions }]);
    return isRecord(result) && typeof result['outputText'] === 'string'
      ? result['outputText']
      : code;
  };
}
