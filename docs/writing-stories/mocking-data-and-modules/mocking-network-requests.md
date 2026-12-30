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

The worker stays registered in the browser when the catalog is closed, so that the next page can use it at once. It passes
every request on while no story mocks anything. To remove it, use **Application > Service workers** in Chrome's DevTools.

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

## Without a service worker

_Added after 0.1.0._

In a [sandboxed iframe](../../sharing/embed.md#in-a-sandboxed-iframe) the browser allows no service worker. MSW then
answers `fetch` and `XMLHttpRequest` inside the page, with the same handlers. These still reach the real network, and the
console says so:

- Images, style sheets and other files the browser loads itself
- Requests of code that stored `fetch` in a variable before the first story was shown, such as a client that is created
  when its module is loaded

## In bun test

happy-dom has no service worker, so answer the requests by intercepting `fetch` instead. Replace
`msw/browser` in a test preload, and the addon's default setup works unchanged:

```sh
bun add -d @mswjs/interceptors
```

```ts file=msw-node.ts
import { mock } from 'bun:test';

import { FetchInterceptor } from '@mswjs/interceptors/fetch/web';
import type { AnyHandler } from 'msw';
import { defineNetwork, InterceptorSource } from 'msw/experimental';

await mock.module('msw/browser', () => ({
  setupWorker: (...handlers: AnyHandler[]) => {
    const network = defineNetwork({
      // `as never`: the browser build's types and the Node ones MSW expects are declared separately
      sources: [new InterceptorSource({ interceptors: [new FetchInterceptor() as never] })],
      handlers,
      onUnhandledFrame: 'bypass',
      context: { quiet: true },
    });
    return Object.assign(network, {
      start: () => network.enable(),
      stop: () => network.disable(),
    });
  },
}));
```

```toml
[test]
preload = ["./happydom.ts", "./msw-node.ts"]
```

`setupServer()` from `msw/node` does not work here with MSW 3: it no longer sees Bun's `fetch` (tried
with MSW 3.0.11 and Bun 1.5.0). `defineNetwork` is what MSW 3 offers for this, and MSW still calls it
experimental.

With MSW 2, use `setupServer()` and leave out `@mswjs/interceptors`:

```ts nocheck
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

`soroe test` runs in a real browser, so it uses the service worker like the catalog does.
