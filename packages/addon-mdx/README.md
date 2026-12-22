# @soroe/addon-mdx

MDX docs pages for Soroe, like Storybook's docs addon. Pages are compiled with
[satteri](https://github.com/bruits/satteri), an MDX compiler written in Rust.

```sh
bun add -d @soroe/soroe @soroe/addon-mdx   # or npm i -D, pnpm add -D, yarn add -D
```

```ts
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-mdx'],
});
```

`.mdx` files in `src/` and `docs/` then become pages of the catalog:

```mdx
import { ArgTypes, Canvas, Meta } from '@soroe/soroe/blocks';
import * as ButtonStories from './Button.stories';

<Meta of={ButtonStories} />

# Button

<Canvas of={ButtonStories.Primary} />
<ArgTypes of={ButtonStories} />
```

The [MDX](https://github.com/aozame-io/soroe/blob/main/docs/writing-docs/mdx.md) and
[doc blocks](https://github.com/aozame-io/soroe/blob/main/docs/writing-docs/doc-blocks.md) pages have the
details.

remark / rehype plugins use Storybook's option names. They need `@mdx-js/mdx`
(`bun add -d @mdx-js/mdx remark-gfm`), which then compiles the pages instead of satteri:

```ts
import { defineConfig } from '@soroe/soroe';
import remarkGfm from 'remark-gfm';

export default defineConfig({
  addons: [
    {
      name: '@soroe/addon-mdx',
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
  ],
});
```

## License

MIT
