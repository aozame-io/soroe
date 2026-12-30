/**
 * A story shows one route. A navigation that would leave it does not happen: it goes to the
 * `navigate` spy (Actions panel) instead, as in Storybook's framework. Search params and
 * hashes of the same route change as usual, and the spy hears of those too.
 */
import type { AnyRouter } from '@tanstack/react-router';

import { isRecord, stringOr } from '../../../../shared/guards';
import { action } from '../../shared';

/** Called with `{ to, from }` for each navigation a story's router was asked for: it shows in the Actions panel. */
export const onNavigate = action<[navigation: { to: string; from: string }]>('navigate');

type Place = { href: string; pathname: string };

function isAbsolute(href: string | undefined): href is string {
  if (href === undefined) return false;
  try {
    return new URL(href).href !== '';
  } catch {
    return false;
  }
}

/** The id of the route at `pathname`; undefined when only a catch-all matches. */
function completeRouteId(router: AnyRouter, pathname: string): string | undefined {
  // A list since router 1.169, an object before
  const match: unknown = router.getMatchedRoutes(pathname);
  const found: unknown[] = Array.isArray(match) ? match : [];
  const [params, route]: unknown[] = Array.isArray(match)
    ? [found[1], found[2]]
    : isRecord(match)
      ? [match['routeParams'], match['foundRoute']]
      : [];
  if (isRecord(params) && '**' in params) return undefined;
  return isRecord(route) ? stringOr(route['id']) : undefined;
}

function leavesStoryRoute(router: AnyRouter, current: string, next: string): boolean {
  const nextId = completeRouteId(router, next);
  return nextId === undefined || nextId !== completeRouteId(router, current);
}

export function keepNavigationOnStoryRoute(router: AnyRouter): void {
  const navigate = router.navigate.bind(router);
  const from = (): string => router.latestLocation.href;
  router.navigate = ((options: Parameters<AnyRouter['navigate']>[0]) => {
    const { href } = options;
    if (options.reloadDocument === true || isAbsolute(href)) {
      onNavigate({
        to: isAbsolute(href) ? href : router.buildLocation(options).href,
        from: from(),
      });
      return Promise.resolve();
    }
    if (options.ignoreBlocker === true) return navigate(options);
    const next = router.buildLocation(options);
    if (!leavesStoryRoute(router, router.latestLocation.pathname, next.pathname))
      return navigate(options);
    onNavigate({ to: next.href, from: from() });
    return Promise.resolve();
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- navigate と同じ引数と戻り値
  }) as AnyRouter['navigate'];
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 履歴の型はルーターの版で違う。block は同じ
  const history = router.history as { block: (blocker: object) => unknown };
  history.block({
    enableBeforeUnload: false,
    blockerFn: ({
      currentLocation,
      nextLocation,
    }: Record<'currentLocation' | 'nextLocation', Place>) => {
      onNavigate({ to: nextLocation.href, from: currentLocation.href });
      return leavesStoryRoute(router, currentLocation.pathname, nextLocation.pathname);
    },
  });
}
