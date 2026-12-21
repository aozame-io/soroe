# Mocking network requests

For components that fetch their own data, answer the requests in the story instead of changing the
component. web-catalog uses the real [Mock Service Worker](https://mswjs.io/) (MSW) and
[msw-storybook-addon](https://github.com/mswjs/msw-storybook-addon), the same packages a Storybook
project uses, so an existing MSW setup moves over unchanged.

## Set up MSW

Install both packages and put MSW's service worker script into your static folder:

```sh
bun add -d msw msw-storybook-addon
bunx msw init public
```

Serve that folder and register the addon:

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({
  // mockServiceWorker.js must be served from the site root
  staticDirs: ['public'],
  addons: ['msw-storybook-addon'],
});
```

Then start the worker from the preview file with the addon's loader:

```ts file=.web-catalog/preview.ts
import { mswLoader } from 'msw-storybook-addon/csf3';

export default { loaders: [mswLoader()] };
```

Leave this object unannotated for now: the addon's loader is typed against Storybook's story context,
and `Preview` from `web-catalog` does not accept it yet.

With [CSF Factories](../csf-factories.md), use the addon's default export (`addonMsw()`) in
`definePreview({ addons: [...] })` instead. It imports `storybook/internal/csf`, so also add the
compatibility plugin to your `bunfig.toml`:

```toml
[serve.static]
plugins = ["web-catalog/storybook-compat"]
```

## Write handlers

Handlers go in `parameters.msw` and use MSW's own `http`, `graphql`, `HttpResponse` and `delay`:

```tsx file=src/components/UserProfile.stories.tsx
import { delay, http, HttpResponse } from 'msw';
import type { Meta, StoryObj } from 'web-catalog';
import { expect } from 'web-catalog/test';

import { UserProfile } from './UserProfile';

const meta = {
  component: UserProfile,
  args: { userId: '42' },
  parameters: {
    msw: {
      handlers: {
        // A named group: stories can replace or drop just this one
        user: [
          http.get('/api/users/:id', ({ params }) =>
            HttpResponse.json({ id: params['id'], name: 'Ada Lovelace' }),
          ),
        ],
      },
    },
  },
} satisfies Meta<typeof UserProfile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loaded: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('heading')).toHaveTextContent('Ada Lovelace');
  },
};

export const Loading: Story = {
  parameters: {
    msw: {
      handlers: {
        user: [
          http.get('/api/users/:id', async () => {
            await delay('infinite');
            return HttpResponse.json({});
          }),
        ],
      },
    },
  },
};

export const ServerError: Story = {
  parameters: {
    msw: {
      handlers: {
        user: [http.get('/api/users/:id', () => new HttpResponse(null, { status: 500 }))],
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Could not load the user');
  },
};
```

`handlers` can be an array or an object of named arrays. With named groups, a story that sets
`user` replaces only that group and keeps the meta's others; setting a group to `null` removes it.
Everything else (GraphQL, `passthrough()`, `{ once: true }`, WebSocket handlers) is plain MSW; see
its documentation.

The loader starts the worker before the story's own [loaders](../loaders.md) run, so loaders can
fetch mocked data too, and handlers are reset after each story.

## In bun test

happy-dom has no service worker. As with Storybook's Vitest integration, answer the requests with
MSW's Node interceptors instead: either pass a setup function to `mswLoader(setup)` that returns
`setupServer()` from `msw/node`, or replace `msw/browser` in a test preload so the default setup
works unchanged:

```ts file=msw-node.ts
import { mock } from 'bun:test';

await mock.module('msw/browser', async () => {
  const { setupServer } = await import('msw/node');
  return {
    setupWorker: (...handlers: Parameters<typeof setupServer>) => {
      const server = setupServer(...handlers);
      return Object.assign(server, {
        start: () => {
          server.listen({ onUnhandledRequest: 'bypass' });
          return Promise.resolve(undefined);
        },
        stop: () => {
          server.close();
        },
      });
    },
  };
});
```

```toml
[test]
preload = ["./happydom.ts", "./msw-node.ts"]
```

`web-catalog test` runs in a real browser, so it uses the service worker like the catalog does.
