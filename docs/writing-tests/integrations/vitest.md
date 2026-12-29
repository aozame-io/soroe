# Vitest and bun test

Run every story as a test case together with your unit tests. Each story is rendered, its play
function and `.test()`s run, and with `parameters.a11y.test: 'error'` the accessibility check too. The
renderer, preview file and `stories` globs come from `soroe.config.ts`, so stories render the same
way as in the catalog. Stories tagged `!test` are left out.

## Vitest

Install Vitest and a DOM for it (`bun add -d vitest happy-dom`), then add the plugin to `vitest.config.ts`:

```ts nocheck
import { soroeTest } from '@soroe/soroe/vitest';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [soroeTest({ tags: { skip: ['wip'] } })],
  test: { environment: 'happy-dom' },
});
```

Run it as you run Vitest already, on Bun (`bunx --bun vitest`) or on Node (`npx vitest`). On Node the plugin asks Bun
for the catalog's config, and finds or downloads Bun as the `soroe` command does. In an app that uses Vite, keep the
plugins and aliases of your `vite.config.ts` in the Vitest config (one file for both, or `mergeConfig`).

Vitest leaves CSS out by default: set `test.css: true` if play functions check computed styles. The plugin sets `test.include` to your stories and registers the tests at
the end of each stories file, without changing the file. Results read like
`src/Button.stories.tsx > Components/Button > Primary`.

### Once per theme, locale or viewport

`initialGlobals` sets [globals](../../essentials/toolbars-and-globals.md) for every story of the run,
over the ones in your preview file. Define one Vitest project per value to test every story in each:

```ts nocheck
import { soroeTest } from '@soroe/soroe/vitest';
import { defineConfig } from 'vitest/config';

const project = (name: string, initialGlobals: Record<string, unknown>) => ({
  plugins: [soroeTest({ initialGlobals })],
  test: { name, environment: 'happy-dom' },
});

export default defineConfig({
  test: {
    projects: [
      project('light', { theme: 'light' }),
      project('dark', { theme: 'dark' }),
      project('arabic', { locale: 'ar' }),
    ],
  },
});
```

`bunx --bun vitest --project dark` runs one of them. A story's own `globals` still win. The values end
up in the test files as JSON, so keep them plain.

### Browser mode

In Vitest's browser mode (Vitest 4 or later), the page is resized to the `viewport` global before each
story, for example `initialGlobals: { viewport: { value: 'mobile1' } }`, and to 1200 × 900 without one.
happy-dom has no layout, so there the viewport changes nothing.

## bun test

No Vitest needed: install happy-dom's registrator (`bun add -d @happy-dom/global-registrator`), register a DOM with it
before the tests, and call `testAllStories()`.

```toml file=bunfig.toml
[test]
preload = ["./happydom.ts"]
```

```ts file=happydom.ts
import { GlobalRegistrator } from '@happy-dom/global-registrator';

// The URL makes relative fetch() calls work with request mocks
GlobalRegistrator.register({ url: 'http://localhost:6006/' });
```

```ts file=stories.test.ts
import { testAllStories } from '@soroe/soroe/bun-test';

await testAllStories({ tags: { exclude: ['experimental'] } });
```

To test a single file, use `testStories(await import('./src/components/Button.stories'))`.

Addons' preview parts apply in both, like in the catalog; module mocks apply in bun test. For MSW, see
[Mocking network requests](../../writing-stories/mocking-data-and-modules/mocking-network-requests.md#in-bun-test).

## Options

Both take the same options:

| Option           | Meaning                                                |
| ---------------- | ------------------------------------------------------ |
| `tags.include`   | Only stories with at least one of these tags           |
| `tags.exclude`   | Leave out stories with any of these tags               |
| `tags.skip`      | Report stories with any of these tags as skipped       |
| `a11y`           | `false` turns the accessibility check off              |
| `initialGlobals` | Globals for every story of the run, over the preview's |
