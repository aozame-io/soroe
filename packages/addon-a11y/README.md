# @soroe/addon-a11y

Accessibility checks for Soroe with [axe-core](https://github.com/dequelabs/axe-core), like
Storybook's a11y addon: the Accessibility panel, the vision simulator, and `parameters.a11y` in
`soroe test`, Vitest and bun test.

![The Accessibility panel reports that a text field has no label](https://raw.githubusercontent.com/aozame-io/soroe/main/docs/images/accessibility.png)

```sh
bun add -d @soroe/soroe @soroe/addon-a11y   # or npm i -D, pnpm add -D, yarn add -D
```

```ts
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-a11y'],
});
```

`addons: ['@storybook/addon-a11y']` from a Storybook main.ts loads this addon too. axe-core is
loaded only when a check runs. Parameters (`a11y.test`, `config`, `options`, `context`, `rules`)
are those of Storybook's a11y addon; see the
[accessibility testing docs](https://github.com/aozame-io/soroe/blob/main/docs/writing-tests/accessibility-testing.md).

## License

This addon is MIT. It depends on axe-core, which is
[MPL-2.0](https://github.com/dequelabs/axe-core/blob/develop/LICENSE) and is installed from npm as
it is (not bundled or modified here). A catalog build that bundles axe-core carries its license
header.
