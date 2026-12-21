# Vitest and bun test

Run every story as a test case together with your unit tests. Each story is rendered, its play
function and `.test()`s run, and with `parameters.a11y.test: 'error'` the accessibility check too. The
renderer, preview file and `stories` globs come from `web-catalog.config.ts`, so stories render the same
way as in the catalog. Stories tagged `!test` are left out.

## Vitest

Add the plugin to `vitest.config.ts`:

```ts nocheck
import { defineConfig } from 'vitest/config';
import { webCatalogTest } from 'web-catalog/vitest';

export default defineConfig({
  plugins: [webCatalogTest({ tags: { skip: ['wip'] } })],
  test: { environment: 'happy-dom' },
});
```

Run Vitest with Bun (`bunx --bun vitest`): web-catalog is distributed as TypeScript, which the config
loader needs Bun to read. The plugin sets `test.include` to your stories and registers the tests at
the end of each stories file, without changing the file. Results read like
`src/Button.stories.tsx > Components/Button > Primary`.

## bun test

No Vitest needed: register a DOM with happy-dom before the tests, and call `testAllStories()`.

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
import { testAllStories } from 'web-catalog/bun-test';

await testAllStories({ tags: { exclude: ['experimental'] } });
```

To test a single file, use `testStories(await import('./src/components/Button.stories'))`.

Addons' preview parts and module mocks apply in bun test like in the catalog. For MSW, see
[Mocking network requests](../../writing-stories/mocking-data-and-modules/mocking-network-requests.md#in-bun-test).

## Options

Both take the same options:

| Option         | Meaning                                          |
| -------------- | ------------------------------------------------ |
| `tags.include` | Only stories with at least one of these tags     |
| `tags.exclude` | Leave out stories with any of these tags         |
| `tags.skip`    | Report stories with any of these tags as skipped |
| `a11y`         | `false` turns the accessibility check off        |
