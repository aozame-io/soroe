// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import { isValidElement, type ReactNode } from 'react';

/** Whether a route definition is a React node (the route's element) rather than a route object. */
export function isValidReactNode(e: unknown): e is ReactNode {
  return (
    isValidElement(e) ||
    typeof e === 'string' ||
    typeof e === 'number' ||
    typeof e === 'boolean' ||
    e === null ||
    e === undefined ||
    (e instanceof Object && Object.hasOwn(e, Symbol.iterator))
  );
}
