/**
 * `@tanstack/react-router` for the catalog (Storybook's `@storybook/tanstack-react/react-router`):
 * the real router, with its hooks as spies that a story can replace or assert on
 * (`mocked(useNavigate).mockReturnValue(...)`), and a `createFileRoute` whose routes know their
 * path without the generated route tree.
 */
// oxlint-disable typescript/no-unsafe-type-assertion, typescript/consistent-type-assertions -- ルートの型は木ごとに決まる。ここは木を知らずにルートを作り、組み替える
import {
  createRoute,
  useBlocker as realUseBlocker,
  useCanGoBack as realUseCanGoBack,
  useLinkProps as realUseLinkProps,
  useLoaderData as realUseLoaderData,
  useLoaderDeps as realUseLoaderDeps,
  useLocation as realUseLocation,
  useNavigate as realUseNavigate,
  useParams as realUseParams,
  useRouteContext as realUseRouteContext,
  useRouter as realUseRouter,
  useRouterState as realUseRouterState,
  useSearch as realUseSearch,
} from '@tanstack/react-router';

import { fn } from '../../../testing/spy';
import { isPathlessFileRouteId, normalizeFileRoutePath } from '../routing/pathUtils';

// oxlint-disable-next-line import/export -- 下の名前つきの export が、同じ名前の再 export より優先される
export * from '@tanstack/react-router';

const named = <T extends (...args: never[]) => unknown>(name: string, real: T) =>
  fn(real).mockName(`@tanstack/react-router::${name}`);

export const useNavigate = named('useNavigate', realUseNavigate);
export const useRouter = named('useRouter', realUseRouter);
// oxlint-disable-next-line typescript/no-deprecated -- 古い形の呼び方も、ルーターと同じく受ける
export const useBlocker = named('useBlocker', realUseBlocker);
export const useSearch = named('useSearch', realUseSearch);
export const useParams = named('useParams', realUseParams);
export const useLocation = named('useLocation', realUseLocation);
export const useRouterState = named('useRouterState', realUseRouterState);
export const useLoaderData = named('useLoaderData', realUseLoaderData);
export const useLoaderDeps = named('useLoaderDeps', realUseLoaderDeps);
export const useRouteContext = named('useRouteContext', realUseRouteContext);
export const useCanGoBack = named('useCanGoBack', realUseCanGoBack);
export const useLinkProps = named('useLinkProps', realUseLinkProps);

/**
 * The router's own `createFileRoute` leaves the path to the generated route tree, which a story
 * that imports one route file does not load: here the route gets its id and path at once.
 */
export function createFileRoute(path: string) {
  return (options?: Record<string, unknown>) => {
    const pathless = isPathlessFileRouteId(path) && options?.['path'] === undefined;
    const given = options?.['path'];
    const routePath = typeof given === 'string' ? given : normalizeFileRoutePath(path);
    return createRoute({
      ...(pathless ? { id: path } : { path: routePath }),
      ...options,
      isRoot: false,
    } as never).update({
      // The generated tree sets these again later
      id: path,
      ...(pathless ? {} : { path: routePath, fullPath: routePath }),
    } as never);
  };
}
