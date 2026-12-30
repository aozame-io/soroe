// Ported from msw-storybook-addon 3.0.4, MIT, Copyright (c) 2026-present Artem Zakharchenko
// (THIRD_PARTY_NOTICES.md). Changed for soroe: soroe's types instead of Storybook's.
/**
 * `@soroe/soroe/addons/msw/csf3`: `mswLoader()`, for plain CSF 3 previews.
 *
 *   export default { loaders: [mswLoader()], parameters: { msw: { handlers: [...] } } };
 */
import { isRecord } from '../../../shared/guards';
import type { LoaderFunction } from '../../../shared/types';
import { defaultSetup } from './annotations';
import type { MswApi, SetupFunction } from './types';

/** msw's `AnyHandler` (older 2.x versions do not export it): `http.*`, `graphql.*`, `ws.*` handlers. */
type AnyHandler = Parameters<MswApi['use']>[number];

/** `parameters.msw`: a list of handlers, or `{ handlers }` with a list or named groups of them. */
export type MswParameter =
  | AnyHandler[]
  | { handlers?: AnyHandler[] | Record<string, AnyHandler | AnyHandler[] | null> };

function resolveHandlers(parameter: unknown): AnyHandler[] {
  const given = isRecord(parameter) ? parameter['handlers'] : parameter;
  const groups: unknown[] = Array.isArray(given)
    ? given
    : isRecord(given)
      ? Object.values(given)
      : [];
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 利用者が書いた msw のハンドラーをそのまま渡す
  return groups.flat().filter(Boolean) as AnyHandler[];
}

let instance: Promise<MswApi> | undefined;

/** A loader that starts MSW once, and before each story puts its `parameters.msw` handlers in place. */
export function mswLoader(setup: SetupFunction = defaultSetup): LoaderFunction {
  return async (context) => {
    instance ??= Promise.resolve(setup());
    const msw = await instance;
    context.msw = msw;
    msw.resetHandlers();
    const handlers = resolveHandlers(context.parameters['msw']);
    if (handlers.length > 0) msw.use(...handlers);
    return {};
  };
}
