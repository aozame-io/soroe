# @soroe/eslint-plugin

Lint rules for [Soroe](https://github.com/aozame-io/soroe) story files: the rules and
configs of `eslint-plugin-storybook`, under `@soroe/`, for ESLint, oxlint and `bun lint`. No
dependencies.

```sh
bun add -d @soroe/eslint-plugin   # or npm i -D, pnpm add -D, yarn add -D
```

```js
// eslint.config.js
import soroe from '@soroe/eslint-plugin';

export default [...soroe.configs['flat/recommended']];
```

Configs: `flat/recommended`, `flat/csf`, `flat/csf-strict`, `flat/addon-interactions` (and the same
names without `flat/` for `.eslintrc`). For oxlint and `bun lint`, list the package in `jsPlugins`.

Rules, options and the oxlint setup: [docs/configure/integration/eslint-plugin.md](https://github.com/aozame-io/soroe/blob/main/docs/configure/integration/eslint-plugin.md).

## License

MIT
