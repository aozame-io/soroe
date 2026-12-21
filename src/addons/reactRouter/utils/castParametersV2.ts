// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import type { ReactRouterAddonStoryParameters } from '../components/ReactRouterDecorator';
import type { LocationParameters, RouteDefinition, RouterRoute } from '../types';
import { castRouterRoute } from './castRouterRoute';

const V2_PROPERTIES = new Set(['location', 'navigationHistory', 'routing', 'future']);

/**
 * Turns the parameters of the addon's first version (`routePath`, `routeParams`, `outlet`...) into
 * the current shape. Parameters that already use a current key are kept as they are.
 */
export function castParametersV2(
  parameters: Record<string, unknown> = {},
): ReactRouterAddonStoryParameters {
  if (Object.keys(parameters).some((prop) => V2_PROPERTIES.has(prop))) {
    // The current shape: the story author typed it with `reactRouterParameters`.
    return parameters;
  }

  // The values are the story author's, typed by the first version of the addon's API.
  // oxlint-disable typescript/no-unsafe-type-assertion
  const routing: RouterRoute = {};
  const location: LocationParameters = {};
  const has = (key: string): boolean => Object.hasOwn(parameters, key);
  // oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- typed by the receiver
  const value = <T>(key: string): T => parameters[key] as T;

  // <!> The order is important <!>
  if (has('routePath')) {
    location.path = value('routePath');
    routing.path = value('routePath');
  }
  if (has('routeParams')) location.pathParams = value('routeParams');
  if (has('routeState')) location.state = value('routeState');
  if (has('routeHandle')) routing.handle = value<unknown>('routeHandle');
  if (has('searchParams')) location.searchParams = value('searchParams');
  if (has('browserPath')) location.path = value('browserPath');
  if (has('loader')) routing.loader = value('loader');
  if (has('action')) routing.action = value('action');
  if (has('errorElement')) routing.errorElement = value('errorElement');
  if (has('shouldRevalidate')) routing.shouldRevalidate = value('shouldRevalidate');
  if (has('routeId')) routing.id = value('routeId');
  if (has('outlet')) {
    const outlet = castRouterRoute(value<RouteDefinition>('outlet'));
    outlet.path ??= '';
    routing.children = [outlet];
  }
  routing.useStoryElement = true;

  const result: ReactRouterAddonStoryParameters = { routing, location };
  if (has('hydrationData')) result.hydrationData = value('hydrationData');
  // oxlint-enable typescript/no-unsafe-type-assertion
  return result;
}
