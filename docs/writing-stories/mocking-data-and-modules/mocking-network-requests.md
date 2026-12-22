# Mocking network requests

_The bundled addon was added after 0.0.2 ([what's new](../../whats-new.md)). With 0.0.2, follow
[its own page](https://github.com/aozame-io/soroe/blob/v0.0.2/docs/writing-stories/mocking-data-and-modules/mocking-network-requests.md)._

For components that fetch their own data, answer the requests in the story instead of changing the
component. Soroe uses the real [Mock Service Worker](https://mswjs.io/) (MSW, 2.8 or later, or 3), through
a bundled addon with the same API as
[msw-storybook-addon](https://github.com/mswjs/msw-storybook-addon).

## Set up MSW

Install MSW and put MSW's service worker script into your static folder:

```sh
bun add -d msw
bunx msw init public
```

Serve that folder and register the addon:

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  // mockServiceWorker.js must end up at the root of the catalog, next to iframe.html
  staticDirs: ['public'],
  addons: ['@soroe/soroe/addons/msw'],
});
```

Then start the worker from the preview file with the addon's loader:

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';
import { mswLoader } from '@soroe/soroe/addons/msw/csf3';

const preview: Preview = { loaders: [mswLoader()] };
export default preview;
```

With [CSF Factories](../csf-factories.md), use the addon's default export (`addonMsw()`) in
`definePreview({ addons: [...] })` instead:

```ts nocheck
import { definePreview } from '@soroe/soroe';
import addonMsw from '@soroe/soroe/addons/msw';

export default definePreview({ addons: [addonMsw()] });
```

Stories then add handlers in `beforeEach({ msw }) { msw.use(...) }`, which works next to `mswLoader()`
too.

### Coming from msw-storybook-addon

Replace `msw-storybook-addon` with `@soroe/soroe/addons/msw` in your imports (`/csf3`, `/preview` and
`/types` exist here too) and remove the package. It lists `storybook` as a required peer dependency,
so package managers install all of Storybook with it. The name in the `addons` list can stay.

- To keep the imports as they are, add the [compatibility plugin](../../migration.md#6-run-both-side-by-side)
  to `bunfig.toml`: it points them at the bundled addon. TypeScript does not read `bunfig.toml`, so
  type checks of those files still need the package or a `paths` entry in tsconfig.json.
- The package needs MSW 2, the bundled addon also takes MSW 3.
- While the package is installed, for example because Storybook runs side by side, Soroe uses it as
  it is. Its `addonMsw()` needs the compatibility plugin, because it imports `storybook/internal/csf`.

## Write handlers

Handlers go in `parameters.msw` and use MSW's own `http`, `graphql`, `HttpResponse` and `delay`:

```tsx file=src/components/UserProfile.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { delay, http, HttpResponse } from 'msw';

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

This needs MSW 2 (`bun add -d msw@2`): the Node interceptors of MSW 3 do not see Bun's `fetch` yet
(tried with MSW 3.0.13 and Bun 1.5.0). In the catalog both versions work.

`soroe test` runs in a real browser, so it uses the service worker like the catalog does.
