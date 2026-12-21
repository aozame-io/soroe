# Stories in unit tests

Portable stories let any test reuse a story: `composeStories` merges each story with its meta and your
project annotations, and returns functions that render it. Use them with your usual testing tools.

```tsx file=src/components/Button.test.tsx
import { afterEach, expect, test } from 'bun:test';

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { composeStories, setProjectAnnotations } from 'web-catalog';
import { defaultRender } from 'web-catalog/react';

import preview from '../../.web-catalog/preview';
import * as stories from './Button.stories';

// Tell React that this is a test environment, so act() works without warnings
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

setProjectAnnotations(preview);
const { Primary, Disabled } = composeStories(stories, { defaultRender });

let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  document.body.replaceChildren();
});

function mount(element: unknown): HTMLElement {
  const container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  act(() => root?.render(element as React.ReactNode));
  return container;
}

test('primary button shows its label', () => {
  const el = mount(Primary());
  expect(el.textContent).toBe('Save');
  expect(Primary.args['primary']).toBe(true);
});

test('args can be overridden', () => {
  const el = mount(Disabled({ label: 'Not now' }));
  expect(el.querySelector('button')?.disabled).toBe(true);
  expect(el.textContent).toBe('Not now');
});
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Save' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };
export const Disabled: Story = { args: { disabled: true } };
```

```ts file=.web-catalog/preview.ts
import type { Preview } from 'web-catalog';

const preview: Preview = { parameters: { layout: 'centered' } };

export default preview;
```

Each composed story is a function that takes extra args and returns what the renderer would render
(here a React element), with properties `args`, `argTypes`, `parameters`, `tags`, `id`, `storyName`
and `play`. `composeStory(story, meta)` composes a single one.

- `defaultRender` is needed for stories without a `render` function. Each renderer exports one
  (`web-catalog/react`, `web-catalog/vue`...).
- Pass addon preview modules too, if stories depend on them:
  `setProjectAnnotations([addonPreview, preview])`.
- `Primary.play({ canvasElement })` runs the play function against the element you mounted into.

**Not yet supported:** `Story.run()` and the full play context (`canvas`, `userEvent`, `mount`) in
portable stories. To run play functions with everything they expect, use
[Vitest or bun test](./vitest.md), which render through the same pipeline as the catalog.
