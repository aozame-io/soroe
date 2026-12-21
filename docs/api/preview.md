# Preview

The preview file (`.web-catalog/preview.ts` or `.tsx`) runs in the canvas before any story. Its
default export holds annotations applied to every story; its imports (global CSS, polyfills) are part
of the canvas bundle.

```tsx file=.web-catalog/preview.tsx
import type { Preview } from 'web-catalog';

import '../src/global.css';

const preview: Preview = {
  parameters: { layout: 'centered' },
  args: {},
  argTypes: {},
  globalTypes: {
    locale: { description: 'Language', toolbar: { title: 'Locale', items: ['en', 'fr'] } },
  },
  initialGlobals: { locale: 'en' },
  decorators: [(Story) => <Story />],
  loaders: [async () => ({})],
  beforeAll: () => undefined,
  beforeEach: () => undefined,
  afterEach: () => undefined,
  tags: ['autodocs'],
};

export default preview;
```

```css file=src/global.css
body {
  margin: 0;
}
```

```ts file=src/css.d.ts
declare module '*.css';
```

| Export                    | Meaning                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------ |
| `parameters`              | [Parameters](../writing-stories/parameters.md) for every story                                         |
| `args`, `argTypes`        | Args and arg types for every story                                                                     |
| `decorators`              | Outermost [decorators](../writing-stories/decorators.md)                                               |
| `loaders`                 | [Loaders](../writing-stories/loaders.md) for every story                                               |
| `globalTypes`             | [Globals](../essentials/toolbars-and-globals.md) and toolbar menus                                     |
| `initialGlobals`          | Global values when the catalog opens                                                                   |
| `beforeAll`               | Runs once before the first story; may return a cleanup                                                 |
| `beforeEach`, `afterEach` | Run around each story ([Interaction tests](../writing-tests/interaction-testing.md#setup-and-cleanup)) |
| `tags`                    | [Tags](../writing-stories/tags.md) for every story                                                     |
| `render`                  | A default render function                                                                              |

The same annotations can be exported as named exports instead of a default object. For the factory
style, export `definePreview({ … })` (see [CSF Factories](../writing-stories/csf-factories.md)).

`sb.mock(import('…'))` calls in this file register [module mocks](../writing-stories/mocking-data-and-modules/mocking-modules.md).
