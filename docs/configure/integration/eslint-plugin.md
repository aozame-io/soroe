# ESLint plugin

`eslint-plugin-web-catalog` checks story files for the mistakes that break a catalog: a missing default
export, a `play` function that forgets to `await`, a `title` the indexer cannot read. It has the same
rules and configs as Storybook's `eslint-plugin-storybook`, under the prefix `web-catalog/` instead of
`storybook/`, and works in [ESLint](https://eslint.org/), [oxlint](https://oxc.rs/docs/guide/usage/linter)
and `bun lint`. It has no dependencies.

```sh
bun add -d eslint-plugin-web-catalog
```

## ESLint

Add a config to `eslint.config.js`. Each config applies to `*.stories.*` and `*.story.*` files, plus
`web-catalog.config.*` for `no-uninstalled-addons`:

```js nocheck
import webCatalog from 'eslint-plugin-web-catalog';

export default [
  // your other configs
  ...webCatalog.configs['flat/recommended'],
];
```

To change a rule, add a block for your story files after it:

```js nocheck
export default [
  ...webCatalog.configs['flat/recommended'],
  {
    files: ['**/*.stories.@(ts|tsx|js|jsx|mjs|cjs)'],
    rules: {
      'web-catalog/hierarchy-separator': 'error',
      'web-catalog/default-exports': 'off',
    },
  },
];
```

| Config                                                   | Rules                                                           |
| -------------------------------------------------------- | --------------------------------------------------------------- |
| `flat/recommended`                                       | Everything marked ✅ below                                      |
| `flat/csf`                                               | The CSF rules                                                   |
| `flat/csf-strict`                                        | `flat/csf` plus `no-stories-of` and `no-title-property-in-meta` |
| `flat/addon-interactions`                                | The play function rules                                         |
| `recommended`, `csf`, `csf-strict`, `addon-interactions` | The same, for `.eslintrc` (ESLint 8 and 9)                      |

The configs also turn off `react-hooks/rules-of-hooks` and `import-x/no-anonymous-default-export` for
story files, as Storybook's do: a `render` function is not a component.

## oxlint and bun lint

Both load the plugin through `jsPlugins` in `.oxlintrc.json`. Their `files` patterns use braces, not
ESLint's `@(…)`:

```jsonc
{
  "jsPlugins": ["eslint-plugin-web-catalog"],
  "overrides": [
    {
      "files": ["**/*.stories.{ts,tsx,js,jsx,mjs,cjs}", "**/*.story.{ts,tsx,js,jsx,mjs,cjs}"],
      "rules": {
        "web-catalog/await-interactions": "error",
        "web-catalog/context-in-play-function": "error",
        "web-catalog/default-exports": "error",
        "web-catalog/hierarchy-separator": "warn",
        "web-catalog/no-redundant-story-name": "warn",
        "web-catalog/no-renderer-packages": "error",
        "web-catalog/prefer-pascal-case": "warn",
        "web-catalog/static-csf-properties": "error",
        "web-catalog/story-exports": "error",
        "web-catalog/use-storybook-expect": "error",
        "web-catalog/use-storybook-testing-library": "error",
      },
    },
    {
      "files": ["web-catalog.config.{js,cjs,mjs,ts}"],
      "rules": { "web-catalog/no-uninstalled-addons": "error" },
    },
  ],
}
```

This is `flat/recommended` written out. Run `oxlint` or `bun lint` as usual.

## Rules

✅ = in `recommended`. 🔧 = `--fix` can fix it. 💡 = the editor offers a suggestion.

| Rule                                                              | What it reports                                                  | ✅  | 🔧 💡 |
| ----------------------------------------------------------------- | ---------------------------------------------------------------- | --- | ----- |
| [`await-interactions`](#await-interactions)                       | A `userEvent`, `expect`, `waitFor` or `findBy*` call not awaited | ✅  | 🔧 💡 |
| [`context-in-play-function`](#context-in-play-function)           | `Other.play()` called without the context                        | ✅  |       |
| [`csf-component`](#csf-component)                                 | A meta without `component`                                       |     |       |
| [`default-exports`](#default-exports)                             | A story file without a default export (meta)                     | ✅  | 🔧 💡 |
| [`hierarchy-separator`](#hierarchy-separator)                     | `\|` in `title` instead of `/`                                   | ✅  | 🔧 💡 |
| [`meta-satisfies-type`](#meta-satisfies-type)                     | `as Meta` or `const meta: Meta` instead of `satisfies Meta`      |     | 🔧    |
| [`no-redundant-story-name`](#no-redundant-story-name)             | A `name` equal to the one made from the export name              | ✅  | 💡    |
| [`no-renderer-packages`](#no-renderer-packages)                   | An import from `@storybook/react` and other renderer packages    | ✅  |       |
| [`no-stories-of`](#no-stories-of)                                 | `storiesOf`                                                      |     |       |
| [`no-title-property-in-meta`](#no-title-property-in-meta)         | Any `title` in the meta (for auto titles only)                   |     | 💡    |
| [`no-uninstalled-addons`](#no-uninstalled-addons)                 | An addon in `web-catalog.config.*` that is not in `package.json` | ✅  |       |
| [`prefer-pascal-case`](#prefer-pascal-case)                       | A story export that is not PascalCase                            | ✅  | 💡    |
| [`static-csf-properties`](#static-csf-properties)                 | `title`, `id`, `tags`, `includeStories` the indexer cannot read  | ✅  | 💡    |
| [`story-exports`](#story-exports)                                 | A story file with no story                                       | ✅  |       |
| [`use-storybook-expect`](#use-storybook-expect)                   | `expect` not imported from `web-catalog/test`                    | ✅  |       |
| [`use-storybook-testing-library`](#use-storybook-testing-library) | An import from `@testing-library/*`                              | ✅  | 🔧 💡 |

`web-catalog/test`, `storybook/test` and `@storybook/test` all count as the test library, so stories
written for Storybook pass unchanged.

### await-interactions

`userEvent.*`, `expect(…).toX()`, `waitFor`, `waitForElementToBeRemoved`, `canvas.findBy*` and
`Other.play()` return promises. Without `await`, the play function ends before they do, and a failing
assertion is lost. The fix adds `await` and makes the function `async`. Calls whose promise is returned
are left alone, and so is a `userEvent` that is not the one from the test library.

### context-in-play-function

`await Primary.play(context)` or `await Primary.play({ ...context, extra })`: the other story's play
function needs the canvas, args and `userEvent` of this one.

### csf-component

Autodocs and Controls read the component from `component`. Only in `csf` and `csf-strict`.

### default-exports

The meta is the default export. CSF Factories files (`preview.meta()`) need none. The fix adds
`export default { component: Button }` when the file imports `Button` from `./Button`.

### hierarchy-separator

Titles are split on `/`. The fix replaces `|`.

### meta-satisfies-type

Not in any config. `satisfies Meta<typeof Button>` keeps the literal types of `args`, so stories are
checked against them; `as` and a type annotation widen them.

### no-redundant-story-name

`export const PrimaryButton = { name: 'Primary Button' }` shows the same name without `name`. Works with
`meta.story({ name })` and `Primary.storyName = '…'`.

### no-renderer-packages

In web-catalog, `Meta`, `StoryObj` and `Preview` come from `web-catalog`
([Migrate from Storybook](../../migration.md)).

### no-stories-of

`storiesOf` was removed in Storybook 8 and web-catalog never had it.

### no-title-property-in-meta

For projects that use only [automatic titles](../sidebar-and-urls.md).

### no-uninstalled-addons

Reads `addons` in `web-catalog.config.*` (`defineConfig({ addons })`, a plain object, or
`export const addons`) and checks each package against `dependencies` and `devDependencies` of
`./package.json`. Local paths are skipped. Options:

```jsonc
{
  "web-catalog/no-uninstalled-addons": [
    "error",
    { "packageJsonLocation": "../../package.json", "ignore": ["my-addon"] },
  ],
}
```

### prefer-pascal-case

Story exports in PascalCase, like components. Exports left out by `excludeStories` or starting with `_`
are not stories.

### static-csf-properties

web-catalog indexes story files without running them, so these must be written out:

- `title` and `id`: a string literal
- `tags` (meta and story): an array of string literals
- `includeStories` / `excludeStories`: an array of string literals or a regular expression literal

It also reports these properties when a later spread (`...base`) could override them, a `.meta()` given
something other than an object, a `preview` not imported from the preview file, and story tags set by
assignment (`Primary.tags = […]`).

**Differs from Storybook:** Storybook's indexer also follows a top-level `const` (`title: TITLE`), a
single string in `includeStories`, and `Primary.tags = [...]`. web-catalog's indexer does not yet, so
the rule reports them.

### story-exports

A story file needs at least one story. If `includeStories` / `excludeStories` filter them all out, the
message says so.

### use-storybook-expect

The `expect` from `web-catalog/test` is the one the Interactions panel records.

### use-storybook-testing-library

`web-catalog/test` has the Testing Library queries, `userEvent` and `waitFor`, instrumented for the
Interactions panel. The fix rewrites the import, and turns a default import into a named one.

## Differences from eslint-plugin-storybook

- The prefix is `web-catalog/`; the rule names, configs, options and messages are the same, with
  `web-catalog/test` where Storybook says `storybook/test`.
- `no-uninstalled-addons` checks `web-catalog.config.*` instead of `.storybook/main.*`, and compares the
  package name, so `web-catalog/addons/themes` counts as installed with `web-catalog`.
- `await-interactions` reports in every story file. Storybook's rule only runs when the file's last
  import brings `userEvent` or `expect` from its test library.
- `static-csf-properties` follows web-catalog's indexer (above).
- MDX files are not linted, as in Storybook.
