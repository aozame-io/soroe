# Baseline checks

_Added after 0.1.0-alpha.4 ([what's new](../whats-new.md))._

[Baseline](https://web.dev/baseline) says how widely browsers support a feature of the web platform.
The Baseline addon looks at the HTML and CSS of the story on screen, and at the JavaScript behind it,
and lists the features that your users' browsers may not have.

| Status           | Meaning                                               |
| ---------------- | ----------------------------------------------------- |
| Limited          | At least one of the main browsers does not support it |
| Newly available  | All of them support it, for less than 30 months       |
| Widely available | All of them have supported it for 30 months or more   |

![The Baseline panel lists text-wrap: pretty as limited, and corner-shape as covered by @supports](../images/baseline.png)

```sh
bun add -d @soroe/addon-baseline
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-baseline'],
});
```

## The Baseline panel

The panel checks a story when you open it, so a closed panel costs nothing. It has up to three lists:

- **HTML and CSS below the target**: what you may want to change. **Show on the canvas** outlines the
  elements that use the feature, and the id links to its page on [webstatus.dev](https://webstatus.dev/).
- **Below the target, but covered**: features you already handle, because they are inside `@supports`, or
  an older value of the same property comes before them.
- **JavaScript in the files this story imports**: for information only.

A rule counts when an element of the story matches its selector, whatever state the element is in:
`.button:hover` counts for a button nobody points at.

## Choosing the target

`parameters.baseline` can be set for the project, a component or a story:

| Key       | Meaning                                                                                                         |
| --------- | --------------------------------------------------------------------------------------------------------------- |
| `target`  | `'widely'` (default), `'newly'`, or a year: `2024` accepts what was in Baseline by the end of 2024              |
| `test`    | `'todo'` (default) reports in the panel, `'error'` also fails the story in `soroe test`, `'off'` checks nothing |
| `ignore`  | Ids of features to accept anyway, as the panel shows them                                                       |
| `disable` | `true` turns the check off, like `test: 'off'`                                                                  |

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    baseline: { target: 2024, test: 'error', ignore: ['accent-color'] },
  },
};

export default preview;
```

Many features are safe to use where they are missing: without `text-wrap: pretty`, text only wraps a
little less nicely. Look at what the panel finds before you turn on `test: 'error'`, and put the features
you accept in `ignore`.

Vitest and bun test do not run this check: there is no built catalog to read the data from.

## What it can't see

- **JavaScript** is read from the source files that the story file imports, directly or not. Packages are
  left out, and so are methods of values whose type the source does not say: `new CloseWatcher()` and
  `document.startViewTransition()` are found, `element.showPopover()` is not. A feature the file tests
  for (`if ('startViewTransition' in document)`) is not listed. Because of these limits, JavaScript never
  fails a test.
- **Syntax** such as `??=` is not reported. The build target of your app decides what becomes of it.
- **CSS added with `insertRule`**, as some CSS-in-JS libraries do in production builds: the browser has
  already dropped the declarations that it does not know.
- **Vendor-prefixed properties**, custom properties and values of `cursor` are skipped on purpose.

For JavaScript and for code that has no story, a linter sees more:
[`@eslint/css`](https://github.com/eslint/css) and
[`stylelint-plugin-use-baseline`](https://github.com/ryo-manba/stylelint-plugin-use-baseline) have rules
for Baseline too.

**Differs from Storybook:** Storybook has no such check of its own.
