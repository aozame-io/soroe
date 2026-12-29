# @soroe/addon-semantic-search

Finds components, stories and docs pages of a Soroe catalog by meaning: "a form to sign in" finds
`LoginCard`, also when none of the words are in it, and in another language. The model runs in the reader's browser;
nothing that is typed leaves it.

```sh
bun add -d @soroe/soroe @soroe/addon-semantic-search   # or npm i -D, pnpm add -D, yarn add -D
```

```ts
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-semantic-search'],
});
```

Open the search (`⌘ K` / `Ctrl K`) and type what you are looking for. What is near in meaning stands above the
results by words; for a single short word, or words that stand in a title, it stays below them.

## What it costs

- **Before a search, nothing is downloaded.** The first search downloads about 16 MB, which the browser keeps for the
  next visits. The results by words are there meanwhile.
- With the browser's data saver on, or on a 2G line, the addon does nothing: only words are searched.
- `soroe build` writes those 16 MB to `soroe-search/`. In a catalog of about 20 components the first build took 2.5 seconds
  instead of 0.25; later ones took 0.3 to 0.4, because what has not changed is kept in `node_modules/.cache`.
- They are also in the ZIP that the export addon makes of the catalog.
- `onnxruntime-web` takes 145 MB in `node_modules`. The catalog gets one part of it (3.8 MB).

## Limits

- It always shows the nearest it has, also when nothing in the catalog fits.
- Results are as good as the descriptions: a component without any is found by its name and props only.
- Questions in Japanese find the right component less often than those in English.
- Components of composed catalogs are not searched by meaning.

## License

MIT. `model/` holds [bekko-embedding-v1-a8m](https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m)
(MIT License), made smaller: fewer words, in 4 bits each. It runs with
[ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT License, Copyright (c) Microsoft Corporation).
