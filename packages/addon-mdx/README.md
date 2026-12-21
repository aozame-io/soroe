# @soroe/addon-mdx

MDX docs pages for Soroe, like Storybook's docs addon. Pages are compiled with
[satteri](https://github.com/bruits/satteri), an MDX compiler written in Rust.

```sh
bun add -d @soroe/addon-mdx
```

```ts
// soroe.config.ts
export default defineConfig({
  addons: ['@soroe/addon-mdx'],
});
```

remark / rehype plugins use Storybook's option names. They need `@mdx-js/mdx`
(`bun add -d @mdx-js/mdx remark-gfm`), which then compiles the pages instead of satteri:

```ts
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
