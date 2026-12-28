# React Router

_Added after 0.1.0-alpha.5 ([what's new](../../whats-new.md))._

A React Router app in framework mode (`reactRouter()` in `vite.config.ts`, routes in `app/`) needs no preset. When Soroe
finds React Router's plugin in the [Vite config](../../configure/vite.md), route modules work in stories:

- **Server code is taken out.** The `loader`, `action`, `middleware` and `headers` exports of a route module are removed
  with the code and the imports that only they used, as React Router does for the browser. `clientLoader`,
  `clientAction`, `meta`, `links` and the rest stay.
- **Server-only modules are stubs.** Every export of a `*.server.ts` file, or of a file in a `.server` folder, is a spy
  that throws when it is called. A component that merely imports one still renders.
- **Components get their props.** The default export, `ErrorBoundary` and `HydrateFallback` receive `loaderData`,
  `actionData`, `params` and `matches` from the router around the story.

The router around a story comes from the bundled [React Router addon](../../addons/bundled/react-router.md):

```ts nocheck
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  stories: ['app/**/*.stories.tsx'],
  addons: ['@soroe/soroe/addons/react-router'],
});
```

```tsx nocheck
// app/routes/user.tsx
import { Form } from 'react-router';

import { findUser, renameUser } from '../lib/db.server';
import type { Route } from './+types/user';

export async function loader({ params }: Route.LoaderArgs) {
  return { user: await findUser(params.id) };
}

export async function action({ params, request }: Route.ActionArgs) {
  const form = await request.formData();
  await renameUser(params.id, String(form.get('name')));
  return { ok: true };
}

export default function User({ loaderData, actionData, params }: Route.ComponentProps) {
  return (
    <Form method="post">
      <h1>
        {loaderData.user.name} ({params.id})
      </h1>
      <input name="name" aria-label="Name" />
      <button>Save</button>
      {actionData?.ok ? <p role="status">Saved</p> : null}
    </Form>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <p role="alert">{error instanceof Error ? error.message : 'Unknown error'}</p>;
}
```

The story gives the route its `loader` and `action`: the ones of the route module run on the server, so they are not
there.

```tsx nocheck
// app/routes/user.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { reactRouterParameters, withRouter } from '@soroe/soroe/addons/react-router';
import { expect } from '@soroe/soroe/test';

import User, { ErrorBoundary } from './user';

const meta = {
  component: User,
  decorators: [withRouter],
  parameters: {
    reactRouter: reactRouterParameters({
      location: { pathParams: { id: '42' } },
      routing: {
        path: '/users/:id',
        loader: () => ({ user: { name: 'Ada' } }),
        action: () => ({ ok: true }),
      },
    }),
  },
} satisfies Meta<typeof User>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText('Ada (42)')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent('Saved');
  },
};

export const NotFound: Story = {
  parameters: {
    reactRouter: reactRouterParameters({
      location: { pathParams: { id: '42' } },
      routing: {
        path: '/users/:id',
        loader: () => {
          throw new Error('No such user');
        },
        ErrorBoundary,
      },
    }),
  },
};
```

Without `withRouter`, a route component gets the story's `args` as its props, so a page that uses no hook or `<Form>`
of the router renders from `args: { loaderData: { user: { name: 'Ada' } }, params: { id: '42' } }` alone.

## Which files are route modules

The files that `app/routes.ts` lists (with `flatRoutes()` of `@react-router/fs-routes` too), and `app/root.tsx`. The
folder is `appDirectory` of `react-router.config.ts`. When `routes.ts` cannot be read, Soroe says so and takes the files
in `app/routes/`.

**Not yet supported:**

- React Server Components (`unstable_reactRouterRSC`) and a route's `ServerComponent` export.
- The generated `./+types/*` files are made by `react-router typegen` (or the app's dev server), not by Soroe.
- [Vitest on Node](../../writing-tests/integrations/vitest.md) with route modules: there Vite does the bundling, and
  React Router's own plugin does not run in a test. `soroe test` works.
- Remix 2 (`@remix-run/dev`).
