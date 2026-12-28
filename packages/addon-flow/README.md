# @soroe/addon-flow

Screen flow diagrams for Soroe. A `*.flow.json` file lists the screens of a feature and the moves
between them; the catalog draws it as a page whose boxes are the real stories.

```ts
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-flow'],
});
```

The docs page of a component whose stories have play functions ends with a diagram, too: the screens before
and after each interaction. There is nothing to write for it.

The file format is the one of
[`@zigbang/storybook-addon-story-flow`](https://github.com/zigbang/storybook-addon-story-flow), so the same
file works in Storybook. See the
[screen flow docs](https://github.com/aozame-io/soroe/blob/8c2b5452377debd57382e57698995cf79d3c0e20f67462650128148d7366c1f6/docs/writing-docs/screen-flows.md).

## License

MIT
