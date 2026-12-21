# eslint-plugin-soroe

Lint rules for [soroe](https://github.com/knowlege-camp/web-catalog) story files: the rules and
configs of `eslint-plugin-storybook`, under `soroe/`, for ESLint, oxlint and `bun lint`. No
dependencies.

```js
// eslint.config.js
import soroe from 'eslint-plugin-soroe';

export default [...soroe.configs['flat/recommended']];
```

Configs: `flat/recommended`, `flat/csf`, `flat/csf-strict`, `flat/addon-interactions` (and the same
names without `flat/` for `.eslintrc`). For oxlint and `bun lint`, list the package in `jsPlugins`.

Rules, options and the oxlint setup: [docs/configure/integration/eslint-plugin.md](https://github.com/knowlege-camp/web-catalog/blob/main/docs/configure/integration/eslint-plugin.md).

MIT
