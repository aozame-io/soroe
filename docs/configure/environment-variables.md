# Environment variables

Code in the canvas runs in the browser, where `process.env` does not exist. As in Storybook, variables
whose names start with `STORYBOOK_` (in the shell or in `.env` files) are available to stories as
`process.env.STORYBOOK_NAME`, and the `env` option adds more:

```ts file=soroe.config.ts project=env
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  env: (env) => ({ ...env, API_URL: process.env['API_URL'] ?? 'https://api.example.com' }),
});
```

`env` can also be an object of names and values. For other expressions, replace them with `define` in `soroe.config.ts`; the values are inserted as code, so strings
must be JSON-encoded:

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  define: {
    'process.env.API_URL': JSON.stringify(process.env['API_URL'] ?? 'https://api.example.com'),
    'import.meta.env.FEATURE_FLAGS': JSON.stringify('search,checkout'),
  },
});
```

The config file runs in Bun, which loads `.env` files, so values from `.env`, `.env.local` and the shell
are available there. `process.env.NODE_ENV` is set for you: `development` on the dev server and
`production` in builds.

The framework presets expose their public variables the same way: `NEXT_PUBLIC_*` for
[Next.js](../get-started/frameworks/nextjs.md), `PUBLIC_*` for [Astro](../get-started/frameworks/astro.md)
and `$env/*/public` for [SvelteKit](../get-started/frameworks/sveltekit.md).

In a project with a Vite config, `import.meta.env` and Vite's `define` have the values Vite gives them, on the dev server too
([Projects that use Vite](./vite.md)).

Only put values in `define` that may be public: they end up in the built JavaScript.

On the dev server, `define` of `soroe.config.ts` is not given to the bundler: `process.env.NAME` and plain names
(`__APP_VERSION__`) are set at run time instead; other expressions, such as `import.meta.env.NAME`,
are replaced in builds only.
