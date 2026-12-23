# React Router

The React Router addon renders React stories inside a React Router memory router, and logs what
happens there in a **React Router** panel. It is a port of the community addon
`storybook-addon-remix-react-router`, with the same decorator, parameters and helpers. It needs
`react-router` 7 or 8 in your project.

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/react-router'] });
```

For an app in React Router's framework mode, route modules work in stories too: see
[React Router](../../get-started/frameworks/react-router.md).

`withRouter` is opt-in, as in the original. Add it to the stories, the components or the whole
project that need a router, and describe the router in `parameters.reactRouter`:

```tsx file=src/UserPage.tsx
import { Link, useLoaderData, useParams } from 'react-router';

export function UserPage() {
  const { userId } = useParams();
  const user = useLoaderData<{ name: string }>();
  return (
    <section>
      <h1>
        {user.name} ({userId})
      </h1>
      <Link to="?tab=about">About</Link>
    </section>
  );
}
```

```tsx file=src/UserPage.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { reactRouterParameters, withRouter } from '@soroe/soroe/addons/react-router';

import { UserPage } from './UserPage';

const meta: Meta<typeof UserPage> = {
  component: UserPage,
  decorators: [withRouter],
  parameters: {
    reactRouter: reactRouterParameters({
      location: { pathParams: { userId: '42' }, searchParams: { tab: 'posts' } },
      routing: { path: '/users/:userId', loader: () => ({ name: 'Ada' }) },
    }),
  },
};
export default meta;

export const Default: StoryObj<typeof meta> = {};
```

## Parameters

| `parameters.reactRouter` | What it does                                                                                                                |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `routing`                | The routes: a path string, a route object, or a list of them (`loader`, `action`, `lazy`, `children`... as in React Router) |
| `location`               | The first location: `path` (or a function of the inferred path), `pathParams`, `searchParams`, `hash`, `state`              |
| `navigationHistory`      | Several entries instead of `location`; `isInitialLocation: true` marks the one to start at (default: the last)              |
| `hydrationData`          | Loader data the router starts with, so the first loaders don't run                                                          |
| `future`                 | React Router's `future` flags                                                                                               |
| `fallback`               | What shows while the first loaders run (default: "Performing initial data load")                                            |
| `disable`                | `true` renders the story without the router                                                                                 |

The story is put into the route marked `useStoryElement: true`, or into the only route. When no
`location` is given, the path is inferred from the routes. The first-version parameters
(`routePath`, `routeParams`, `outlet`...) still work.

## Helpers

These build `routing` for common layouts, as in the original:

| Helper                       | Builds                                                                    |
| ---------------------------- | ------------------------------------------------------------------------- |
| `reactRouterOutlet`          | The story's route with one outlet (an element or a route) as its index    |
| `reactRouterOutlets`         | The story's route with several child routes                               |
| `reactRouterNestedOutlets`   | Outlets nested in each other under the story                              |
| `reactRouterNestedAncestors` | Ancestors around the story, which is the deepest index route              |
| `castRouterRoute`            | A route object from an element or a route                                 |
| `reactRouterParameters`      | Returns its argument, typed: use it to get completions for the parameters |

Each of the first four takes the story's own route (a path or a route object without `element`) as
an optional first argument.

## The panel

![The React Router panel with three events of an order page: the loader invoked, the loader settled and the story rendered](../../images/react-router.webp)

The **React Router** panel lists, in order: when the story rendered, each navigation, new deeper
route matches, and each call and result of an action or loader. The tab title counts them. **Clear**
empties the list, and selecting another story starts a new one. Values that cannot be sent to the
manager (functions, class instances) are shown in a plain form.

## Differences from the original

- The panel has no React: entries are shown as text you can expand, not as an object inspector.
- `withRouter` is a plain decorator, so it also works in projects without Storybook's packages.
- After a navigation, the URL in the panel is the real one (`/users/42?tab=about`). The original doubles
  the `?` and the `#`.
