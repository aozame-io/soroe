/**
 * `@tanstack/start-storage-context` for the catalog: Start keeps the request's context in Node's
 * AsyncLocalStorage, which a browser does not have. One context at a time is enough here.
 */
const CONTEXT = Symbol.for('soroe.tanstack.start-storage-context');

type Globals = Record<string | symbol, unknown>;
const globals: Globals = globalThis;

function fallbackContext(): unknown {
  if (globals['__TSR_ROUTER__'] === undefined && globals['__TSS_START_OPTIONS__'] === undefined)
    return undefined;
  return {
    getRouter: () => globals['__TSR_ROUTER__'],
    request: new Request('http://localhost/'),
    startOptions: globals['__TSS_START_OPTIONS__'],
    contextAfterGlobalMiddlewares: undefined,
    executedRequestMiddlewares: new Set(),
  };
}

export async function runWithStartContext<T>(
  context: unknown,
  run: () => T | Promise<T>,
): Promise<T> {
  const previous = globals[CONTEXT];
  globals[CONTEXT] = context;
  try {
    return await run();
  } finally {
    if (previous === undefined) Reflect.deleteProperty(globals, CONTEXT);
    else globals[CONTEXT] = previous;
  }
}

export function getStartContext(options?: { throwIfNotFound?: boolean }): unknown {
  const context = globals[CONTEXT] ?? fallbackContext();
  if (context === undefined && options?.throwIfNotFound !== false)
    throw new Error('No Start context found in the catalog.');
  return context;
}
