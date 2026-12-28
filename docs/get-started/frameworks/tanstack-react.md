# TanStack Router and TanStack Start

_Added after 0.1.0-alpha.5 ([what's new](../../whats-new.md))._

React components from a TanStack Router or TanStack Start app render inside a TanStack Router of their own, and what
runs on Start's server is mocked. It is a port of Storybook's `@storybook/tanstack-react`, with the same parameters. It
needs a [Vite config](../../configure/vite.md), which these apps have.

```ts nocheck
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { tanstackReact } from '@soroe/soroe/tanstack-react';

export default defineConfig({ ...tanstackReact(), stories: ['src/**/*.stories.tsx'] });
```

`framework: '@storybook/tanstack-react'`, as a Storybook `main.ts` has it, does the same. No `bunfig.toml` is needed.

## The router of a story

Every story gets a new router with a memory history. Hooks and components of `@tanstack/react-router` (`Link`,
`useNavigate`, `useParams`, `useSearch`...) work in any story without setup. `parameters.tanstack.router` describes
the router:

| Parameter          | What it sets                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| `route`            | A route of the app (`Route` of a route file), the whole `routeTree`, or plain options: `{ path, loader, … }` |
| `path`             | The URL path to open. Without it, the path of `route`                                                        |
| `params`           | Values for the path's params: `{ userId: '42' }` for `/users/$userId`                                        |
| `query`            | The search params                                                                                            |
| `routeOverrides`   | Options that replace a route's own, by route id: `{ '/about': { loader: () => … } }`. The root is `__root__` |
| `context`          | The router's context, or a function `({ storyContext }) => context`                                          |
| `useRouterContext` | A hook that returns context for the router. It runs inside the story's decorators, so it can read providers  |

A story for one route file shows that route, in the layout of its parents when it hangs on the app's tree. A story with
a `component` of its own renders in place of the route's component:

```tsx nocheck
// src/routes/about.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { Route } from './about';

const meta = {
  parameters: { tanstack: { router: { route: Route } } },
} satisfies Meta;

export default meta;

export const Page: StoryObj<typeof meta> = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'About' })).toBeVisible();
  },
};
```

A component that only needs a URL takes plain options:

```tsx nocheck
// src/components/UserTabs.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { UserTabs } from './UserTabs';

const meta = {
  component: UserTabs,
  parameters: {
    tanstack: {
      router: {
        route: { path: '/users/$userId', loader: () => ({ name: 'Ada' }) },
        params: { userId: '42' },
        query: { tab: 'posts' },
      },
    },
  },
} satisfies Meta<typeof UserTabs>;

export default meta;

export const Posts: StoryObj<typeof meta> = {};
```

The first `beforeLoad` and `loader` have run before the story renders, so their data is there in the first frame and
in `play`.

A navigation that would leave the story's route does not happen. It is listed in the Actions panel as `navigate`, with
`{ to, from }`. Search params and hashes of the same route change as usual.

`useNavigate`, `useRouter`, `useParams`, `useSearch`, `useLocation`, `useLoaderData` and the other hooks of
`@tanstack/react-router` are spies around the real ones, so a story can assert on them or give them another answer
with `mocked(useParams).mockReturnValue(...)`.

## TanStack Start

Start compiles server code into calls to its server. The catalog has no server, so that code is taken out while
bundling, with the imports that only it used:

| In the app                                                  | In the catalog                                                     |
| ----------------------------------------------------------- | ------------------------------------------------------------------ |
| `createServerFn().handler(fn)`                              | A spy. `fn` is not bundled                                         |
| `createServerOnlyFn(fn)`, `createIsomorphicFn().server(fn)` | A spy                                                              |
| `createClientOnlyFn(fn)`, `createIsomorphicFn().client(fn)` | A spy that runs `fn`                                               |
| `createMiddleware().server(fn)`                             | Dropped                                                            |
| `server: { handlers }` of a route                           | Dropped                                                            |
| `*.server.ts` files and files in a `.server` folder         | Every export is a spy that throws when it is called                |
| `getCookie`, `setCookie`, `getRequestHeader`, `useSession`… | Spies over one request, kept in memory and reset before each story |

A story gives a server function its answer in `beforeEach`:

```tsx nocheck
// src/components/UserCard.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, mocked } from '@soroe/soroe/test';

import { getUser, UserCard } from './UserCard';

const meta = { component: UserCard, args: { id: '1' } } satisfies Meta<typeof UserCard>;

export default meta;

export const Loaded: StoryObj<typeof meta> = {
  beforeEach: () => {
    mocked(getUser).mockResolvedValue({ name: 'Ada' });
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Ada')).toBeVisible();
    await expect(getUser).toHaveBeenCalledWith({ data: '1' });
  },
};
```

The server modules of Start can be imported from `@soroe/soroe/tanstack-react/start`, and the router from
`@soroe/soroe/tanstack-react/react-router`, as from `@storybook/tanstack-react/start` and `/react-router`.

**Not yet supported:**

- `src/routeTree.gen.ts` is made by TanStack's own plugin, which does not run here. Run the app's `dev` or `build` once
  before a story imports `routeTree` or a route file that needs it.
- React Server Components of TanStack Start (`@tanstack/react-start/rsc`).
- Projects without a Vite config (Rspack, Webpack), and the Solid and Vue routers.
- [Vitest on Node](../../writing-tests/integrations/vitest.md): `soroe test` works.
- The root route's `shellComponent` (the `<html>` document) is left out, as in Storybook: the catalog has its own.
