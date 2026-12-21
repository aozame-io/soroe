# Environment variables

Code in the canvas runs in the browser, where `process.env` does not exist. Replace the expressions you
need at build time with `define` in `web-catalog.config.ts`; the values are inserted as code, so strings
must be JSON-encoded:

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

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

Only put values in `define` that may be public: they end up in the built JavaScript.

**Not yet supported:** Storybook's `env` option and the automatic `STORYBOOK_*` variables.
