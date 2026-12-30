/**
 * Gives a route module's component the props React Router's framework mode gives it (`loaderData`,
 * `actionData`, `params`, `matches`; `error` for an ErrorBoundary), read from the router around the
 * story. Without a router around it (no `withRouter`), the component gets the story's args instead,
 * so a route that needs no router renders from `args: { loaderData }` alone.
 */
import { type ComponentType, createElement, type ReactNode, useContext } from 'react';
// oxlint-disable-next-line import/no-namespace -- 版によって無い export を、名前で読む
import * as router from 'react-router';

type Props = Record<string, unknown>;
type Wrapper = (component: ComponentType<Props>) => ComponentType<Props>;

export type WrapperName =
  | 'UNSAFE_withComponentProps'
  | 'UNSAFE_withHydrateFallbackProps'
  | 'UNSAFE_withErrorBoundaryProps';

// Read by name: React Router added these helpers in 7.5, and older versions leave the component as it is
const exported: Record<string, unknown> = router;

export function routeProps(
  name: WrapperName,
  component: ComponentType<Props>,
): ComponentType<Props> {
  const wrap = exported[name];
  const context = exported['UNSAFE_DataRouterContext'];
  if (typeof wrap !== 'function' || context === undefined) return component;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React Router の HOC と、そのルーターの Context
  const inRouter = (wrap as Wrapper)(component);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React Router が export している Context
  const known = context as React.Context<unknown>;
  function Route(props: Props): ReactNode {
    const hasRouter = useContext(known) !== null;
    return createElement(hasRouter ? inRouter : component, props);
  }
  Route.displayName = component.displayName ?? component.name;
  return Route;
}
