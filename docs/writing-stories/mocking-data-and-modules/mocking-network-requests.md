# Mocking network requests

For components that fetch their own data, answer the requests in the story instead of changing the
component. The `msw` addon intercepts `fetch` and `XMLHttpRequest` (so libraries built on either, such
as axios, work too) and replies with the handlers you list in `parameters.msw`. Handlers are written
the same way as with Mock Service Worker, but no service worker and no extra package is involved.

## Enable the addon

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({ addons: ['web-catalog/addons/msw'] });
```

Requests the story makes appear in the **Network** panel.

## Write handlers

```tsx file=src/components/UserProfile.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';
import { delay, http, HttpResponse } from 'web-catalog/msw';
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

## What is supported

- `http.get`, `post`, `put`, `patch`, `delete`, `head`, `options` and `all`, with path parameters
  (`:id`), wildcards (`*`), regular expressions and absolute URLs;
- `graphql.query`, `graphql.mutation` and `graphql.operation`;
- `HttpResponse.json`, `text`, `html`, `xml`, `arrayBuffer`, `formData`, `error`, and
  `new HttpResponse(body, init)`;
- `delay()` (a realistic random delay), `delay(ms)` and `delay('infinite')`;
- `passthrough()` to let a request through, and `{ once: true }` handlers.

`onUnhandledRequest` decides what happens to requests no handler matches: `'bypass'` (default),
`'warn'` or `'error'`:

```ts file=.web-catalog/preview.ts
import type { Preview } from 'web-catalog';
import { graphql, HttpResponse } from 'web-catalog/msw';

const preview: Preview = {
  parameters: {
    msw: {
      handlers: {
        posts: [graphql.query('Posts', () => HttpResponse.json({ data: { posts: [] } }))],
      },
      onUnhandledRequest: 'warn',
    },
  },
};

export default preview;
```

Handlers are installed before [loaders](../loaders.md) run, so loaders can fetch mocked data too.
The same handlers apply in `web-catalog test`, Vitest and bun test.
