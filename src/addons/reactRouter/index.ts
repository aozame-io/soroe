// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
/**
 * `web-catalog/addons/react-router`: React Router in stories, the same API as
 * `storybook-addon-remix-react-router` (ported from it). Needs `react-router` 7 or 8.
 */
import type { ReactRouterAddonStoryParameters } from './components/ReactRouterDecorator';
import preview from './preview';

export { withRouter } from './withRouter';
export { reactRouterParameters } from './utils/routesHelpers/reactRouterParameters';
export { reactRouterOutlet } from './utils/routesHelpers/reactRouterOutlet';
export { reactRouterOutlets } from './utils/routesHelpers/reactRouterOutlets';
export { reactRouterNestedOutlets } from './utils/routesHelpers/reactRouterNestedOutlets';
export { reactRouterNestedAncestors } from './utils/routesHelpers/reactRouterNestedAncestors';
export { castRouterRoute } from './utils/castRouterRoute';
export type { ReactRouterAddonStoryParameters } from './components/ReactRouterDecorator';
export type {
  RouteDefinition,
  NonIndexRouteDefinition,
  NonIndexRouteDefinitionObject,
  RouteDefinitionObject,
  RouterRoute,
  RoutingHelper,
} from './types';

/** The types the addon adds to the stories of a project that registers it with `definePreview`. */
export type ReactRouterAddonTypes = {
  parameters: {
    reactRouter?: ReactRouterAddonStoryParameters;
  };
};

/**
 * Registers the addon in a CSF Next preview (`definePreview({ addons: [addonReactRouter()] })`).
 * It adds nothing to the stories; `withRouter` stays opt-in.
 */
export default (): typeof preview => preview;
