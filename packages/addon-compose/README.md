# @soroe/addon-compose

Compose screens in Soroe. Put the stories you already have into columns, rows and grids, change their props, and
save the result: a `*.screen.json` file that the catalog shows as a story.

```ts
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-compose'],
});
```

It works in catalogs drawn with React, Preact or hono/jsx. Parts sit in a layout and never at free coordinates,
so a screen made here still holds on a phone.

See the
[compose screens docs](https://github.com/aozame-io/soroe/blob/main/docs/writing-stories/compose-screens.md).

## License

MIT
