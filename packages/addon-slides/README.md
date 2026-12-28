# @soroe/addon-slides

Slides for Soroe. An MDX page named `*.slides.mdx` is shown one slide at a time; a line (`---`) starts the
next slide. The components on a slide are the real stories, so they can be pressed during the talk.

```ts
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-mdx', '@soroe/addon-slides'],
});
```

The arrow keys move, <kbd>F</kbd> fills the screen, <kbd>N</kbd> opens the speaker notes, and the same file
reads as an ordinary docs page. Lists can come one item at a time, and slides take themes. See the
[slides docs](https://github.com/aozame-io/soroe/blob/8c2b5452377debd57382e57698995cf79d3c0e20f67462650128148d7366c1f6/docs/writing-docs/slides.md).

## License

MIT
