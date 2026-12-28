# @soroe/addon-baseline

[Baseline](https://web.dev/baseline) checks for Soroe: a panel that lists the HTML and CSS features
of a story that browsers do not support widely yet, and `parameters.baseline` to fail
`soroe test` on them.

```sh
bun add -d @soroe/soroe @soroe/addon-baseline   # or npm i -D, pnpm add -D, yarn add -D
```

```ts
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-baseline'],
});
```

The data is read only while the panel is open, or for stories with `test: 'error'`. Settings and limits
are in the [Baseline docs](https://github.com/aozame-io/soroe/blob/8c2b5452377debd57382e57698995cf79d3c0e20f67462650128148d7366c1f6/docs/writing-tests/baseline.md).

## License

MIT. The Baseline data comes from [web-features](https://github.com/web-platform-dx/web-features)
(Apache-2.0); a catalog build carries the part it needs in `manifests/baseline.json`.
